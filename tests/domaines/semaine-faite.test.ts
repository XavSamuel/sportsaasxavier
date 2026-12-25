import { describe, expect, it } from "vitest";
import type { Seance } from "@/domaines/entrainements/seance";
import { joursFaits, totaux } from "@/domaines/entrainements/semaine";
import { ecartHabitude } from "@/domaines/sante/serie";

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

describe("écart à l'habitude", () => {
  const serie = (...v: number[]) => v.map((valeur, i) => ({ date: `2026-12-2${i}`, valeur }));
  it("compare aux jours précédents, s'il y en a assez", () => {
    expect(ecartHabitude(serie(50, 52, 57))).toBe(6);
    expect(ecartHabitude(serie(50, 52))).toBeNull();
  });
});
