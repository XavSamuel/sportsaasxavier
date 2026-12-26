import { describe, expect, it } from "vitest";
import {
  INTERVALLES_DEPART, avancer, basculerPause, etapes, lienDepart, lireIntervalles, passer, resumerIntervalles,
  secondesAffichees, type Avancement,
} from "@/domaines/entrainements/intervalles";
import { zonesCardio } from "@/domaines/entrainements/zones";
import { decrireSeance } from "@/domaines/plans/gabarits";

const court = (texte: string) => {
  const r = lireIntervalles(texte);
  return r && [r.echauffementS, r.fois, r.effortS || r.effortDistance, r.recupS, r.retourS];
};

describe("lecture des intervalles", () => {
  it.each([
    ["15 min facile, 6 × 3 min en côte, 10 min facile", [900, 6, 180, 180, 600]],
    ["15 min facile · 8 × 1 min en côte, descente facile · 9 min facile", [900, 8, 60, 120, 540]],
    ["10 x 1:30 vite, récup 45 s", [0, 10, 90, 45, 0]],
    ["6 × 400 m, récup 1 min 30, 10 min facile", [0, 6, "400 m", 90, 600]],
    ["5 min + 5 min, 4 × 8 min soutenu, 2 min facile, 5 min", [600, 4, 480, 120, 300]],
    ["Squat 4 × 6 · fentes 3 × 10", null],
    ["À l’aise du début à la fin", null],
    ["", null],
  ])("« %s »", (texte, attendu) => expect(court(texte)).toEqual(attendu));

  it("relit toutes les séances dures écrites par le plan, à la bonne durée", () => {
    for (const phase of ["base", "developpement", "affutage"] as const) {
      for (const enCotes of [true, false]) {
        for (let minutes = 30; minutes <= 90; minutes += 5) {
          const { details } = decrireSeance({ role: "qualite", sport: "trail", phase, minutes, tour: 0, enCotes });
          const r = lireIntervalles(details)!;
          const total = etapes(r).reduce((t, e) => t + e.dureeS!, 0) + r.recupS;
          expect(Math.abs(total / 60 - minutes), details).toBeLessThanOrEqual(10);
          expect(r.retourS, details).toBeGreaterThanOrEqual(300);
        }
      }
    }
  });
  it("sait quelles séances prévues peuvent être guidées", () => {
    expect(lienDepart("muscu", "")).toBe("/seances/muscu");
    expect(lienDepart("trail", "6 × 1 min")).toBe("/seances/intervalles");
    expect(lienDepart("course", "Facile")).toBeNull();
  });
});

describe("déroulé des intervalles", () => {
  const liste = etapes({ ...INTERVALLES_DEPART, echauffementS: 10, fois: 2, effortS: 5, recupS: 5, retourS: 10 });
  const depart: Avancement = { etape: 0, depuis: 0, pauseA: null, ecouleMs: 0 };
  it("enchaîne sans récup après le dernier effort", () => {
    expect(liste.map((e) => e.genre)).toEqual(["echauffement", "effort", "recup", "effort", "retour"]);
    expect(resumerIntervalles(INTERVALLES_DEPART)).toBe("6 × 1:00 · récup 1:00");
  });
  it("retombe sur la bonne étape après un écran verrouillé", () => {
    const a = avancer(depart, liste, 22_000);
    expect(a).toMatchObject({ etape: 3, depuis: 20_000, ecouleMs: 20_000 });
    expect(secondesAffichees(a, liste[3], 22_000)).toBe(3);
    expect(avancer(a, liste, 22_100)).toBe(a);
    expect(avancer(depart, liste, 999_000)).toMatchObject({ etape: 5, ecouleMs: 35_000 });
  });
  it("la pause arrête le temps, et « Passer » ne compte que le temps fait", () => {
    const pause = basculerPause(depart, 4000);
    expect(avancer(pause, liste, 60_000)).toBe(pause);
    const reprise = basculerPause(pause, 60_000);
    expect(secondesAffichees(reprise, liste[0], 60_000)).toBe(6);
    expect(passer(reprise, 61_000)).toMatchObject({ etape: 1, ecouleMs: 5000 });
    expect(passer(pause, 60_000).ecouleMs).toBe(4000);
  });
  it("attend un geste quand l'effort est en distance", () => {
    const pistes = etapes({ ...INTERVALLES_DEPART, echauffementS: 0, effortS: 0, effortDistance: "400 m" });
    expect(avancer(depart, pistes, 500_000)).toBe(depart);
    expect(secondesAffichees(depart, pistes[0], 95_000)).toBe(95);
  });
});

describe("zones cardio", () => {
  it("répartit le temps selon la FC max", () => {
    const zones = zonesCardio({ "100": 60, "120": 60, "151": 60, "152": 120, "171": 60, "195": 40 }, 190);
    expect(zones.map((z) => z.secondes)).toEqual([60, 60, 60, 120, 100]);
    expect(zones.map((z) => z.bornes)).toEqual(["sous 114", "114 à 132", "133 à 151", "152 à 170", "171 et plus"]);
    expect(zonesCardio({}, 190)).toEqual([]);
  });
});
