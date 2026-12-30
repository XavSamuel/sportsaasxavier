import { afterEach, describe, expect, it, vi } from "vitest";
import type { SeancePrevue } from "@/domaines/plans/prevue";
import { envoyerSeances, lireNumero, type AEnvoyer, type DepotEnvoi } from "@/integrations/coros/envoi";
import { ErreurOutil } from "@/integrations/coros/mcp";
import { AutorisationRefusee } from "@/integrations/coros/oauth";
import { ecrireEnvoi, empreinte, etatEnvoi, lireEnvoi, versCoros, type Envoi } from "@/integrations/coros/seance-coros";

const AUJOURDHUI = "2027-01-04";
const prevue = (p: Partial<SeancePrevue> = {}): SeancePrevue => ({
  id: "1", date: "2027-01-05", sport: "course", titre: "Course facile", dureeS: 2700, distanceM: 0,
  deniveleM: 0, details: "", programme: null, faite: false, ...p,
});
const recu = (p: SeancePrevue, plus: Partial<Envoi> = {}): Envoi => ({
  date: p.date, numero: "7", empreinte: empreinte(versCoros(p)!), confirme: true, ...plus,
});

afterEach(() => vi.restoreAllMocks());

describe("traduction pour COROS", () => {
  it("donne une étape en distance, sinon en durée, sinon libre", () => {
    const cible = (p: Partial<SeancePrevue>) => versCoros(prevue(p))!.sections;
    expect(cible({ distanceM: 12500 })).toEqual([{ sectionType: 2, targetType: 1, targetValue: 12500 }]);
    expect(cible({})).toEqual([{ sectionType: 2, targetType: 2, targetValue: 2700 }]);
    expect(cible({ dureeS: 0 })).toEqual([{ sectionType: 2, targetType: 4 }]);
  });

  it("répète les intervalles écrits en texte par le plan", () => {
    const s = versCoros(prevue({ details: "15 min facile · 6 × 3 min en côte, 2 min facile · 10 min facile" }))!;
    expect(s.sections).toEqual([
      { sectionType: 1, targetType: 2, targetValue: 900 },
      {
        intervalGroup: true, repeats: 6,
        sets: [
          { sectionType: 2, targetType: 2, targetValue: 180 },
          { sectionType: 3, targetType: 2, targetValue: 120 },
        ],
      },
      { sectionType: 4, targetType: 2, targetValue: 600 },
    ]);
  });

  it("n'envoie jamais de durée en trail, mais l'écrit dans la description", () => {
    const s = versCoros(prevue({ sport: "trail", deniveleM: 650, details: "10 min facile · 8 × 1 min, 1 min · 5 min facile" }))!;
    expect(JSON.stringify(s.sections)).not.toMatch(/"targetType":2|"sectionType":[14]/);
    expect(s.sportType).toBe(5);
    expect(s.courseDescription).toContain("650 m D+");
    expect(s.courseDescription).toContain("8 × 1:00");
  });

  it("coupe plus de 20 répétitions et lit une distance", () => {
    const reglages = {
      echauffementS: 0, fois: 25, effortS: 0, effortDistance: "0,4 km", recupS: 0, retourS: 0, nomEffort: "Vite",
    };
    const s = versCoros(prevue({ programme: { genre: "intervalles", reglages } }))!;
    expect(s.sections.map((b) => "repeats" in b && b.repeats)).toEqual([20, 5]);
    expect(s.sections[0]).toMatchObject({ sets: [{ targetType: 1, targetValue: 400 }] });
  });

  it("refuse les sports que COROS ne prend pas", () => {
    expect(versCoros(prevue({ sport: "natation" }))).toBeNull();
    expect(versCoros(prevue({ sport: "muscu" }))).toBeNull();
  });
});

describe("état de l'envoi", () => {
  const p = prevue();
  it.each([
    ["a_envoyer", p, null],
    ["envoyee", p, recu(p)],
    ["changee", prevue({ dureeS: 3600 }), recu(p)],
    ["a_corriger", prevue({ dureeS: 3600 }), recu(p, { numero: "" })],
    ["deplacee", prevue({ date: "2027-01-06" }), recu(p)],
    ["a_verifier", p, recu(p, { confirme: false })],
    ["impossible", prevue({ date: "2027-01-03" }), null],
    ["impossible", prevue({ date: "2027-04-05" }), null],
  ] as const)("%s", (etat, seance, envoi) => {
    expect(etatEnvoi(seance, envoi, AUJOURDHUI)).toBe(etat);
  });

  it("se garde en texte dans la base", () => {
    expect(lireEnvoi(ecrireEnvoi(recu(p)))).toEqual(recu(p));
    expect(lireEnvoi(null)).toBeNull();
    expect(lireEnvoi("ancien format")).toBeNull();
  });
});

describe("envoi", () => {
  function monter(lignes: AEnvoyer[]) {
    const notes: (Envoi | null)[] = [];
    const depot: DepotEnvoi = {
      lire: async () => lignes,
      noter: async (_, envoi) => void notes.push(envoi),
    };
    return { notes, depot };
  }

  it("crée la séance et garde son numéro", async () => {
    const { notes, depot } = monter([{ prevue: prevue(), envoi: null }]);
    const appeler = vi.fn(async () => '"Workout scheduled.\\nidInPlan: 12"');
    expect(await envoyerSeances(appeler, depot, ["1"], AUJOURDHUI)).toMatchObject({ envoyees: 1, problemes: [] });
    expect(appeler).toHaveBeenCalledWith("createScheduledWorkout", { date: "20270105", course: versCoros(prevue()) });
    expect(notes.map((n) => [n?.numero, n?.confirme])).toEqual([["", false], ["12", true]]);
  });

  it("met à jour une séance changée et recrée une séance déplacée", async () => {
    const { depot } = monter([
      { prevue: prevue({ dureeS: 3600 }), envoi: recu(prevue()) },
      { prevue: prevue({ id: "2", date: "2027-01-07" }), envoi: recu(prevue()) },
    ]);
    const appeler = vi.fn(async (_nom: string, _parametres: object) => "ok");
    const bilan = await envoyerSeances(appeler, depot, ["1", "2"], AUJOURDHUI);
    expect(appeler.mock.calls.map((c) => c[0])).toEqual(["updateScheduledWorkout", "createScheduledWorkout"]);
    expect(appeler.mock.calls[0][1]).toMatchObject({ date: "20270105", idInPlan: "7" });
    expect(bilan.aEnlever).toEqual([{ titre: "Course facile", date: "2027-01-05" }]);
  });

  it("n'envoie pas deux fois la même séance", async () => {
    const { depot } = monter([{ prevue: prevue(), envoi: recu(prevue()) }]);
    const appeler = vi.fn();
    await envoyerSeances(appeler, depot, ["1"], AUJOURDHUI, true);
    expect(appeler).not.toHaveBeenCalled();
  });

  it("sans réponse, reste à vérifier et n'est renvoyée que sur demande", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { notes, depot } = monter([{ prevue: prevue(), envoi: null }]);
    const bilan = await envoyerSeances(async () => { throw new Error("délai"); }, depot, ["1"], AUJOURDHUI);
    expect(bilan.problemes[0].message).toMatch(/pas confirmé/);
    expect(notes).toHaveLength(1);
    const suite = monter([{ prevue: prevue(), envoi: notes[0] }]);
    const appeler = vi.fn(async () => "idInPlan: 3");
    await envoyerSeances(appeler, suite.depot, ["1"], AUJOURDHUI);
    expect(appeler).not.toHaveBeenCalled();
    await envoyerSeances(appeler, suite.depot, ["1"], AUJOURDHUI, true);
    expect(appeler).toHaveBeenCalledOnce();
  });

  it("un refus remet l'état d'avant ; une connexion finie arrête tout", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { notes, depot } = monter([{ prevue: prevue(), envoi: null }]);
    const refus = await envoyerSeances(async () => { throw new ErreurOutil("bad target"); }, depot, ["1"], AUJOURDHUI);
    expect(refus.problemes[0].message).toBe("COROS a refusé : bad target");
    expect(notes.at(-1)).toBeNull();
    const fini = envoyerSeances(async () => { throw new AutorisationRefusee("reconnecte"); }, depot, ["1"], AUJOURDHUI);
    await expect(fini).rejects.toThrow("reconnecte");
  });

  it("lit le numéro en texte ou en JSON", () => {
    expect(lireNumero('{"idInPlan":"42"}')).toBe("42");
    expect(lireNumero("ID in plan: 5")).toBe("5");
    expect(lireNumero("Scheduled")).toBe("");
  });
});
