import { describe, expect, it } from "vitest";
import type { Seance } from "@/domaines/entrainements/seance";
import { joursFaits, tempsParSport, totaux, volumeParSemaine } from "@/domaines/entrainements/semaine";
import { ecartHabitude, lirePoids } from "@/domaines/sante/serie";

const seance = (date: string, sport: Seance["sport"], dureeS: number): Seance => ({
  id: `${date}-${sport}`, date, sport, titre: sport, source: "coros", dureeS,
  distanceM: 1000, deniveleM: 10, fcMoyenne: null, profil: [], tours: [],
});

describe("semaine faite", () => {
  it("ne compte que la semaine et garde le sport principal du jour", () => {
    const jours = joursFaits(
      [seance("2026-12-20", "velo", 900), seance("2026-12-21", "muscu", 600), seance("2026-12-21", "trail", 3600)],
      "2026-12-21",
    );
    expect(jours).toHaveLength(7);
    expect(jours[0]).toMatchObject({ sport: "trail", dureeS: 4200 });
    expect(jours[1].sport).toBeNull();
    expect(totaux(jours)).toEqual({ nombre: 2, dureeS: 4200, distanceM: 2000, deniveleM: 20 });
  });
});

describe("historique d'entraînement", () => {
  const seances = [seance("2026-12-24", "trail", 3600), seance("2026-12-15", "velo", 5400), seance("2026-10-01", "muscu", 600)];
  it("additionne par semaine, la semaine en cours à la fin", () => {
    expect(volumeParSemaine(seances, "2026-12-25", 3)).toEqual([
      { lundi: "2026-12-07", dureeS: 0 },
      { lundi: "2026-12-14", dureeS: 5400 },
      { lundi: "2026-12-21", dureeS: 3600 },
    ]);
  });
  it("classe les sports récents par temps", () => {
    expect(tempsParSport(seances, "2026-12-25", 28).map((s) => s.sport)).toEqual(["velo", "trail"]);
  });
});

describe("poids", () => {
  it("accepte la virgule et refuse l'invraisemblable", () => {
    expect(lirePoids("72,5")).toBe(72.5);
    expect(lirePoids("725")).toBeNull();
    expect(lirePoids("abc")).toBeNull();
    expect(lirePoids(null)).toBeNull();
  });
});

describe("écart à l'habitude", () => {
  const serie = (...v: number[]) => v.map((valeur, i) => ({ date: `2026-12-2${i}`, valeur }));
  it("compare aux jours précédents, s'il y en a assez", () => {
    expect(ecartHabitude(serie(50, 52, 57))).toBe(6);
    expect(ecartHabitude(serie(50, 52))).toBeNull();
  });
});
