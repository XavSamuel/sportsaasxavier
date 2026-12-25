import { afterEach, describe, expect, it, vi } from "vitest";
import type { ActiviteFit } from "@/integrations/fit/lire";
import { ErreurOutil, clientMcp, lireReponseRpc } from "@/integrations/coros/mcp";
import { emetteurValide, renouveler, AutorisationRefusee } from "@/integrations/coros/oauth";
import { lireActivites, lireAdresseFichier } from "@/integrations/coros/reponses";
import { relireFichiers, synchroniserSeances, type DepotSeances } from "@/integrations/coros/synchro";
import { fitDeTrail } from "./_fit";

// Forme reconstituée d'après la documentation et les retours d'autres projets,
// pas copiée d'une vraie réponse.
const LISTE = `Sport Records (2026-09-26 to 2026-12-25): 2 records
1. Trail Run
   LabelId: 480123456789012345
   SportType: 102
   Location: Mont Royal
   Distance: 10.0 km
2. Pool Swim
   LabelId: 480123456789012346
   SportType: 300
   Distance: 1.8 km`;

afterEach(() => vi.unstubAllGlobals());

describe("réponses de COROS", () => {
  const attendu = [
    { id: "480123456789012345", codeSport: 102, nom: "Mont Royal" },
    { id: "480123456789012346", codeSport: 300, nom: null },
  ];

  it("lit la liste, brute ou encodée en JSON", () => {
    expect(lireActivites(LISTE)).toEqual(attendu);
    expect(lireActivites(JSON.stringify(LISTE))).toEqual(attendu);
  });

  it("garde les 18 chiffres dans une réponse en JSON", () => {
    const json = '[{"labelId":480123456789012345,"sportType":102},{"labelId":"480123456789012346","sportType":300}]';
    expect(lireActivites(json).map((a) => [a.id, a.codeSport])).toEqual([
      ["480123456789012345", 102],
      ["480123456789012346", 300],
    ]);
  });

  it("associe le bon sport quand il précède l'identifiant", () => {
    const texte = "1. SportType: 102, LabelId: 480123456789012345\n2. SportType: 300, LabelId: 480123456789012346";
    expect(lireActivites(texte).map((a) => a.codeSport)).toEqual([102, 300]);
  });

  it("accepte une liste vide, mais signale un format inconnu", () => {
    expect(lireActivites("No sport records found")).toEqual([]);
    expect(lireActivites("[]")).toEqual([]);
    expect(() => lireActivites("2 records\n1. Trail\n2. Swim")).toThrow(/format/);
    expect(() => lireActivites("LabelId: 480123456789012345")).toThrow(/format/);
  });

  it("trouve l'adresse du fichier FIT", () => {
    expect(lireAdresseFichier("Files:\n- a.fit: https://x.coros.com/a.fit?s=1&t=2")).toBe(
      "https://x.coros.com/a.fit?s=1&t=2",
    );
    expect(lireAdresseFichier('{"url":"https:\\/\\/x.coros.com\\/a.fit"}')).toBe(
      "https://x.coros.com/a.fit",
    );
    expect(lireAdresseFichier("Aucun fichier")).toBeNull();
  });
});

describe("échanges avec COROS", () => {
  it("lit une réponse simple ou en flux", () => {
    const message = { id: 2, result: { content: [] } };
    expect(lireReponseRpc(JSON.stringify(message), "application/json", 2)).toEqual(message);
    const flux = `event: message\ndata: {"method":"notifications/progress"}\n\ndata: ${JSON.stringify(message)}\n\n`;
    expect(lireReponseRpc(flux, "text/event-stream", 2)).toEqual(message);
  });

  it("ne parle qu'aux serveurs de COROS", () => {
    expect(emetteurValide("https://mcpus.coros.com")).toBe(true);
    expect(emetteurValide("http://mcpus.coros.com")).toBe(false);
    expect(emetteurValide("https://coros.com.exemple.net")).toBe(false);
  });

  it("distingue l'erreur d'un outil et la fin de l'autorisation", async () => {
    const repondre = vi.fn(async (_: string, init: RequestInit) => {
      const { id, method } = JSON.parse(String(init.body));
      const result =
        method === "initialize" ? {} : { isError: true, content: [{ type: "text", text: "Non" }] };
      return Response.json({ jsonrpc: "2.0", id, result });
    });
    vi.stubGlobal("fetch", repondre);
    await expect(clientMcp("https://mcpus.coros.com", "j").appeler("x", {})).rejects.toThrow(ErreurOutil);

    vi.stubGlobal("fetch", async () => new Response("", { status: 401 }));
    await expect(clientMcp("https://mcpus.coros.com", "j").appeler("x", {})).rejects.toThrow(
      AutorisationRefusee,
    );
  });

  it("garde le nouveau jeton de renouvellement", async () => {
    vi.stubGlobal("fetch", async () =>
      Response.json({ access_token: "a2", refresh_token: "r2", expires_in: 60 }),
    );
    const jetons = await renouveler({
      emetteur: "https://mcpus.coros.com",
      clientId: "c",
      acces: "a1",
      renouvellement: "r1",
      expireLe: new Date(0),
    });
    expect(jetons).toMatchObject({ acces: "a2", renouvellement: "r2", clientId: "c" });
    expect(jetons.expireLe.getTime()).toBeGreaterThan(Date.now());
  });
});

describe("synchro des séances", () => {
  function preparer(ignorees: string[] = []) {
    const enregistrees: { id: string; fit: ActiviteFit }[] = [];
    const echecs: string[] = [];
    const depot: DepotSeances = {
      idsAIgnorer: async () => new Set(ignorees),
      enregistrer: async (a, fit) => void enregistrees.push({ id: a.id, fit }),
      noterEchec: async (id) => void echecs.push(id),
    };
    return { depot, enregistrees, echecs };
  }
  const outil = (fichier: (id: string) => string) =>
    vi.fn(async (nom: string, p: object) =>
      nom === "querySportRecords" ? LISTE : fichier((p as { labelId: string }).labelId),
    );
  const lien = (id: string) => `https://x.coros.com/${id}.fit`;

  it("importe seulement les nouvelles séances", async () => {
    vi.stubGlobal("fetch", async () => new Response(fitDeTrail() as BodyInit));
    const { depot, enregistrees } = preparer(["480123456789012346"]);
    const bilan = await synchroniserSeances(outil(lien), depot);
    expect(bilan).toEqual({ ajoutees: 1, restantes: 0, echecs: 0 });
    expect(enregistrees[0]).toMatchObject({ id: "480123456789012345", fit: { sport: "trail" } });
  });

  it("note un fichier illisible et continue", async () => {
    vi.stubGlobal("fetch", async (url: string) =>
      url.includes("2345.fit") ? new Response("oups") : new Response(fitDeTrail() as BodyInit),
    );
    const { depot, echecs } = preparer();
    expect(await synchroniserSeances(outil(lien), depot)).toEqual({
      ajoutees: 1,
      restantes: 0,
      echecs: 1,
    });
    expect(echecs).toEqual(["480123456789012345"]);
  });

  it("ne prend pas un fichier trop gros pour un quota", async () => {
    const { depot, echecs } = preparer();
    const refuser = outil(() => {
      throw new ErreurOutil("File size exceeds the maximum length, limit 4096");
    });
    expect(await synchroniserSeances(refuser, depot)).toMatchObject({ restantes: 0, echecs: 2 });
    expect(echecs).toHaveLength(2);
  });

  it("s'arrête au quota sans blâmer les séances", async () => {
    const { depot, echecs } = preparer();
    const quota = outil(() => {
      throw new ErreurOutil("Daily file quota reached");
    });
    expect(await synchroniserSeances(quota, depot)).toEqual({
      ajoutees: 0,
      restantes: 2,
      echecs: 0,
    });
    expect(echecs).toEqual([]);
  });
});

describe("relecture des fichiers gardés", () => {
  const preparer = () => {
    const completes: number[] = [];
    return {
      completes,
      depot: {
        aRelire: async () => [{ id: 1, chemin: "abime" }, { id: 2, chemin: "bon" }, { id: 3, chemin: "bon" }],
        lireFichier: async (chemin: string) => (chemin === "bon" ? fitDeTrail() : new Uint8Array([1])),
        completer: async (id: number) => void completes.push(id),
      },
    };
  };
  it("passe un fichier abîmé et complète les autres", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { depot, completes } = preparer();
    await relireFichiers(depot, 10, () => 0);
    expect(completes).toEqual([2, 3]);
  });
  it("s'arrête quand le temps est écoulé", async () => {
    const { depot, completes } = preparer();
    await relireFichiers(depot, 10, () => 11);
    expect(completes).toEqual([]);
  });
});
