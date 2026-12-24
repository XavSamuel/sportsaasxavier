import { describe, expect, it } from "vitest";
import { completer } from "@/app/(app)/plan/parcours";

describe("mémoire du parcours d'objectif", () => {
  it("garde les réponses et ajoute les champs absents d'une ancienne version", () => {
    const parcours = completer({
      preferences: { joursParSemaine: "4" },
    } as unknown as Parameters<typeof completer>[0]);
    expect(parcours.preferences.joursParSemaine).toBe("4");
    expect(parcours.preferences.joursExclus).toEqual([]);
    expect(parcours.ajustements.contraintes).toEqual([]);
  });

  it("repart à neuf si rien n'est enregistré", () => {
    expect(completer(null).brouillon).toBeNull();
  });
});
