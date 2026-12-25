import { describe, expect, it } from "vitest";
import { completer } from "@/app/(app)/plan/parcours";

describe("mémoire du parcours d'objectif", () => {
  it("garde les réponses et ajoute les champs absents d'une ancienne version", () => {
    const parcours = completer({
      reglages: { joursParSemaine: 4 },
    } as unknown as Parameters<typeof completer>[0]);
    expect(parcours.reglages.joursParSemaine).toBe(4);
    expect(parcours.reglages.joursExclus).toEqual([]);
    expect(parcours.reglages.pauses).toEqual([]);
  });

  it("repart à neuf si rien n'est enregistré", () => {
    expect(completer(null).brouillon).toBeNull();
  });
});
