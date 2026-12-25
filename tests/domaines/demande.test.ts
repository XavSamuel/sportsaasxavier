import { describe, expect, it } from "vitest";
import { calendrier } from "@/domaines/plans/calendrier";
import { joursOccupes, preparerDemande, type Contexte } from "@/domaines/plans/demande";
import { mesurerNiveau } from "@/domaines/plans/niveau";
import type { Objectif } from "@/domaines/plans/objectif";
import type { SeancePrevue } from "@/domaines/plans/prevue";
import { REGLAGES_DEPART, normaliser } from "@/domaines/plans/reglages";

const MERCREDI = "2026-12-30";
const FORME: Objectif = { type: "forme", nom: "", distanceKm: null, deniveleM: null, date: null };
const prevue = (date: string, c: Partial<SeancePrevue> = {}): SeancePrevue => ({
  id: date, date, sport: "trail", titre: "", dureeS: 3600, distanceM: 8000, deniveleM: 0, details: "", faite: false, ...c,
});
const contexte: Contexte = { aujourdhui: MERCREDI, niveau: mesurerNiveau([], MERCREDI), occupes: [] };

describe("jours occupés", () => {
  it("garde ce qui est fait et ce que Xavier a ajouté, pas le reste", () => {
    const faite = { id: "9", date: "2026-12-29", sport: "trail" as const, titre: "", dureeS: 3000, distanceM: 7000, deniveleM: 50 };
    const jours = calendrier(
      [
        prevue("2026-12-28"), // manquée
        prevue("2026-12-29"), // faite avec la montre : comptée une seule fois
        prevue("2026-12-31", { duPlan: true }), // le plan peut la remplacer
        prevue("2027-01-01", { sport: "muscu" }),
        prevue("2027-01-02", { duPlan: true, faite: true }),
      ],
      [faite], "2026-12-28", 7, MERCREDI,
    );
    const occupes = joursOccupes(jours);
    expect(occupes.map((o) => o.date)).toEqual(["2026-12-29", "2027-01-01", "2027-01-02"]);
    expect(occupes[0].distanceM).toBe(7000);
  });
});

describe("début du plan", () => {
  it("commence lundi, ou aujourd'hui quand on ajuste", () => {
    expect(preparerDemande(contexte, FORME, REGLAGES_DEPART, null).aPartirDe).toBe("2027-01-04");
    expect(preparerDemande(contexte, FORME, REGLAGES_DEPART, "2026-12-14")).toMatchObject({
      aPartirDe: MERCREDI, origine: "2026-12-14",
    });
    expect(preparerDemande(contexte, FORME, REGLAGES_DEPART, "2027-01-04").aPartirDe).toBe("2027-01-04");
  });

  it("commence tout de suite pour une course très proche", () => {
    const course: Objectif = { type: "route", nom: "", distanceKm: 10, deniveleM: null, date: "2027-01-08" };
    expect(preparerDemande(contexte, course, REGLAGES_DEPART, null).aPartirDe).toBe(MERCREDI);
  });
});

describe("réglages", () => {
  it("ramène des valeurs folles à des valeurs possibles", () => {
    const r = normaliser(
      {
        ...REGLAGES_DEPART,
        joursParSemaine: 40, joursExclus: [5, 5, 9, -1], jourLongue: 5, natation: 0, intensite: NaN,
        joursFixes: [{ sport: "natation", rang: 1 }, { sport: "muscu", rang: 1 }, { sport: "velo", rang: 5 }],
        pauses: [
          { debut: "2027-02-10", fin: "2027-02-01", type: "arret", motif: "" },
          { debut: "2027-02-30", fin: "2027-03-01", type: "arret", motif: "" },
        ],
      },
      FORME,
    );
    expect(r).toMatchObject({
      joursParSemaine: 6, joursExclus: [5], jourLongue: 6, natation: 1, intensite: 0,
      joursFixes: [{ sport: "natation", rang: 1 }], pauses: [],
    });
  });
});
