import { describe, expect, it } from "vitest";
import { additionner, correspond, lireTypeRepas, macrosPourPortion } from "@/domaines/nutrition/macros";

const YOGOURT = { kcal: 97, proteinesG: 10.3, glucidesG: 4, lipidesG: 4 };

describe("macros", () => {
  it("ramène les valeurs pour 100 g à la portion", () => {
    expect(macrosPourPortion(YOGOURT, 175)).toEqual({
      kcal: 170,
      proteinesG: 18,
      glucidesG: 7,
      lipidesG: 7,
    });
  });

  it("additionne, même une liste vide", () => {
    expect(additionner([]).kcal).toBe(0);
    expect(additionner([YOGOURT, YOGOURT]).kcal).toBe(194);
  });

  it("cherche sans accents, dans n'importe quel ordre", () => {
    expect(correspond("Pâté de campagne", "campagne pate")).toBe(true);
    expect(correspond("Yogourt grec", "yogourt vanille")).toBe(false);
  });

  it("ignore un type de repas inconnu", () => {
    expect(lireTypeRepas("diner")).toBe("diner");
    expect(lireTypeRepas("toString")).toBe("collation");
    expect(lireTypeRepas(undefined)).toBe("collation");
  });
});
