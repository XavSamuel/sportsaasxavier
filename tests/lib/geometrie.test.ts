import { describe, expect, it } from "vitest";
import { placerPoints, proportion } from "@/lib/geometrie";

const CADRE = { gauche: 0, droite: 100, haut: 0, bas: 50 };

describe("géométrie des graphiques", () => {
  it("donne 0 quand le maximum est nul (semaine de repos complet)", () => {
    expect(proportion(0, 0)).toBe(0);
    expect(proportion(30, 60)).toBe(0.5);
  });

  it("place les points du bas vers le haut", () => {
    expect(placerPoints([1, 2, 3], CADRE)).toEqual([[0, 50], [50, 25], [100, 0]]);
  });

  it("reste valide sans donnée, avec un seul point ou des valeurs égales", () => {
    expect(placerPoints([], CADRE)).toEqual([]);
    expect(placerPoints([62], CADRE)).toEqual([[50, 25]]);
    expect(placerPoints([62, 62], CADRE)).toEqual([[0, 25], [100, 25]]);
    expect(placerPoints([0, 0], CADRE, { min: 0 })).toEqual([[0, 50], [100, 50]]);
    expect(placerPoints([100, 100], CADRE, { min: 0 })).toEqual([[0, 0], [100, 0]]);
  });
});
