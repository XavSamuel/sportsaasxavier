import { describe, expect, it } from "vitest";
import {
  lireNombre,
  semainesDePreparation,
  validerObjectif,
  type SaisieObjectif,
} from "@/domaines/plans/objectif";

const AUJOURDHUI = "2026-12-24";
const saisie = (c: Partial<SaisieObjectif> = {}): SaisieObjectif => ({
  type: "trail_long",
  nom: " Trail test ",
  distance: "42,2",
  denivele: "1 800",
  date: "2027-09-12",
  ...c,
});

describe("objectif", () => {
  it("lit les nombres écrits à la française", () => {
    expect(lireNombre("42,2")).toBe(42.2);
    expect(lireNombre("1\u202f800")).toBe(1800);
    expect(lireNombre("abc")).toBeNull();
    expect(lireNombre("-5")).toBeNull();
  });

  it("accepte une saisie complète", () => {
    expect(validerObjectif(saisie(), AUJOURDHUI)).toEqual({
      objectif: {
        type: "trail_long",
        nom: "Trail test",
        distanceKm: 42.2,
        deniveleM: 1800,
        date: "2027-09-12",
      },
    });
  });

  it("laisse le dénivelé facultatif", () => {
    expect(validerObjectif(saisie({ denivele: "" }), AUJOURDHUI)).toMatchObject({
      objectif: { deniveleM: null },
    });
  });

  it("signale chaque champ à corriger", () => {
    const resultat = validerObjectif(
      saisie({ distance: "0", denivele: "haut", date: AUJOURDHUI }),
      AUJOURDHUI,
    );
    expect(Object.keys("erreurs" in resultat ? resultat.erreurs : {})).toEqual([
      "distance",
      "denivele",
      "date",
    ]);
  });

  it("compte les semaines seulement pour une date à venir", () => {
    expect(semainesDePreparation(AUJOURDHUI, "2027-01-07")).toBe(2);
    expect(semainesDePreparation(AUJOURDHUI, "2026-01-01")).toBeNull();
    expect(semainesDePreparation(AUJOURDHUI, "")).toBeNull();
  });
});
