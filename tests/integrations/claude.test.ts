import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it, vi } from "vitest";
import { REGLAGES_DEPART } from "@/domaines/plans/reglages";
import { comprendre, type DemandeLibre } from "@/integrations/claude/comprendre";

vi.mock("server-only", () => ({}));
vi.spyOn(console, "error").mockImplementation(() => {});

const demande: DemandeLibre = {
  texte: "je veux nager le mardi", echanges: [], reglages: REGLAGES_DEPART, aujourdhui: "2026-12-25",
  objectif: { type: "forme", nom: "", distanceKm: null, deniveleM: null, date: null },
  niveau: { minutesParSemaine: 180, longueKm: 12 },
};

function fauxClient(corps: object, status = 200) {
  const recues: Record<string, unknown>[] = [];
  const client = new Anthropic({
    apiKey: "test", maxRetries: 0,
    fetch: async (_url, init) => {
      recues.push(JSON.parse(String(init?.body)));
      return new Response(JSON.stringify(corps), { status, headers: { "content-type": "application/json" } });
    },
  });
  return { client, recues };
}
const message = (contenu: unknown, stop_reason = "end_turn") => ({
  id: "m", type: "message", role: "assistant", model: "claude-opus-5-6", stop_reason,
  content: [{ type: "text", text: JSON.stringify(contenu) }], usage: { input_tokens: 1, output_tokens: 1 },
});

describe("demande en mots libres", () => {
  it("rend des réglages ramenés aux bornes", async () => {
    const { client, recues } = fauxClient(
      message({
        reglages: { ...REGLAGES_DEPART, joursParSemaine: 12, joursFixes: [{ sport: "natation", rang: 1 }] },
        reponse: "Natation le mardi.", question: { texte: "Ok ?", choix: ["Oui"] },
      }),
    );
    const r = await comprendre(demande, client);
    expect(r.reglages).toMatchObject({ joursParSemaine: 6, joursFixes: [{ sport: "natation", rang: 1 }] });
    expect(r.question).toBeNull(); // une question sans vrai choix n'est pas posée
    expect(recues[0]).toMatchObject({ model: "claude-opus-5-6", fallbacks: "default" });
    expect(JSON.stringify(recues[0].messages)).toContain("vendredi 2026-12-25");
  });

  it("refuse une réponse incomplète", async () => {
    const { client } = fauxClient({ ...message({}, "refusal"), content: [] });
    await expect(comprendre(demande, client)).rejects.toThrow("Je n’ai pas compris");
  });

  it.each([
    [401, "clé"], [400, "crédits"], [429, "minute"], [529, "ne répond pas"],
  ])("explique une erreur %i", async (status, mot) => {
    const { client } = fauxClient({ type: "error", error: { type: "x", message: "x" } }, status);
    await expect(comprendre(demande, client)).rejects.toThrow(mot);
  });
});
