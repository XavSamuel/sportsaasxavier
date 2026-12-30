import { describe, expect, it } from "vitest";
import { genererPlan, monteeVisee, resumerPlan, type Demande, type Occupe } from "@/domaines/plans/generer";
import { mesurerNiveau } from "@/domaines/plans/niveau";
import { programmeDe } from "@/domaines/plans/programme";
import type { Objectif } from "@/domaines/plans/objectif";
import { REGLAGES_DEPART, normaliser, type Reglages } from "@/domaines/plans/reglages";
import { verifierPlan } from "@/domaines/plans/verifier";
import { ajouterJours, lundiDe, rangDuJour } from "@/lib/dates";

const AUJOURDHUI = "2026-12-25"; // un vendredi
const LUNDI = "2026-12-28";
const course = (c: Partial<Objectif> = {}): Objectif => ({
  type: "trail_long", nom: "Trail test", distanceKm: 42, deniveleM: 1800, date: "2027-06-12", ...c,
});
const FORME: Objectif = { type: "forme", nom: "", distanceKm: null, deniveleM: null, date: null };

const sortie = (jours: number, km: number, deniveleM = 100) => ({
  date: ajouterJours(AUJOURDHUI, -jours), sport: "trail" as const,
  dureeS: Math.round(km * 400), distanceM: km * 1000, deniveleM,
});
/** Quatre semaines à trois sorties : 6, 8 et 12 km. */
const HISTORIQUE = [0, 1, 2, 3, 4].flatMap((s) => [
  sortie(s * 7 + 2, 6), sortie(s * 7 + 4, 8), sortie(s * 7 + 6, 12, 250),
]);
const niveau = mesurerNiveau(HISTORIQUE, AUJOURDHUI);

function demande(o: Objectif, r: Partial<Reglages> = {}, reste: Partial<Demande> = {}): Demande {
  return {
    objectif: o, reglages: normaliser({ ...REGLAGES_DEPART, ...r }, o), niveau,
    occupes: [], origine: LUNDI, aPartirDe: LUNDI, ...reste,
  };
}
const toutes = (d: Demande) => genererPlan(d).semaines.flatMap((s) => s.seances);

describe("plan généré", () => {
  it("part du niveau mesuré, sans compter la randonnée comme course", () => {
    const n = mesurerNiveau([...HISTORIQUE, { ...sortie(3, 25), sport: "randonnee" }], AUJOURDHUI);
    expect(Math.max(...n.sorties.map((s) => s.km))).toBe(12);
    expect(n.semaines).toHaveLength(4);
    expect(n.sport).toBe("trail");
  });

  it("va jusqu'à la course, avec un affûtage et la veille libre", () => {
    const d = demande(course());
    const plan = genererPlan(d);
    expect(verifierPlan(plan, d)).toEqual([]);
    expect(plan.semaines).toHaveLength(24);
    const derniere = plan.semaines.at(-1)!;
    expect(derniere.seances.at(-1)).toMatchObject({ role: "course", date: "2027-06-12", distanceM: 42_000 });
    expect(derniere.seances.some((s) => s.date === "2027-06-11")).toBe(false);
    expect(plan.semaines.map((s) => s.phase)).toEqual(
      [...plan.semaines].map((_, i) => (i >= 21 ? "affutage" : i >= 13 ? "developpement" : "base")),
    );
    const { minutes, longueKm } = resumerPlan(plan);
    expect(minutes[3]).toBeLessThan(minutes[2]);
    expect(longueKm).toBeGreaterThan(24);
  });

  it("garde la forme sur 8 semaines sans date", () => {
    const d = demande(FORME);
    const plan = genererPlan(d);
    expect(plan.semaines).toHaveLength(8);
    expect(verifierPlan(plan, d)).toEqual([]);
  });

  it("contourne les séances ajoutées par Xavier", () => {
    const occupes: Occupe[] = [
      { date: ajouterJours(LUNDI, 5), sport: "trail", dureeS: 5400, distanceM: 13_000, deniveleM: 200 },
      { date: ajouterJours(LUNDI, 1), sport: "natation", dureeS: 2400, distanceM: 1000, deniveleM: 0 },
    ];
    const d = demande(course(), {}, { occupes });
    const premiere = genererPlan(d).semaines[0].seances;
    expect(premiere.map((s) => s.date)).not.toContain(ajouterJours(LUNDI, 5));
    expect(premiere.some((s) => s.role === "longue" || s.sport === "natation")).toBe(false);
    expect(premiere.length).toBeLessThanOrEqual(3);
  });

  it("place la natation le mardi et la sortie longue le dimanche", () => {
    const seances = toutes(demande(FORME, { jourLongue: 6, joursFixes: [{ sport: "natation", rang: 1 }] }));
    expect(seances.filter((s) => s.sport === "natation").every((s) => rangDuJour(s.date) === 1)).toBe(true);
    expect(seances.filter((s) => s.role === "longue").every((s) => rangDuJour(s.date) === 6)).toBe(true);
  });

  it("arrête la course pendant une blessure, puis repart plus bas", () => {
    const pause = { debut: LUNDI, fin: ajouterJours(LUNDI, 13), type: "sans_course" as const, motif: "Genou" };
    const d = demande(course(), { pauses: [pause] });
    const plan = genererPlan(d);
    expect(verifierPlan(plan, d)).toEqual([]);
    const pendant = plan.semaines.slice(0, 2).flatMap((s) => s.seances);
    expect(pendant.length).toBeGreaterThan(0);
    expect(pendant.every((s) => s.sport !== "trail")).toBe(true);
    const sans = resumerPlan(genererPlan(demande(course())));
    expect(resumerPlan(plan).minutes[2]).toBeLessThan(sans.minutes[2]);
  });

  it("ne fait pas travailler les jambes pendant une blessure", () => {
    const fin = ajouterJours(LUNDI, 13);
    const pause = { debut: LUNDI, fin, type: "sans_course" as const, motif: "Genou" };
    const muscu = toutes(demande(course(), { muscu: 2, pauses: [pause] })).filter((s) => s.sport === "muscu");
    const pendant = muscu.filter((s) => s.date <= fin);
    expect(pendant.length).toBeGreaterThanOrEqual(2);
    for (const s of pendant) {
      expect(s.titre).toBe("Haut du corps");
      expect(s.dureeS).toBeLessThanOrEqual(1800);
      expect(s.details).not.toMatch(/squat|fente|terre|banc|mollet/i);
      // L'app doit pouvoir guider cette séance comme les autres.
      const programme = programmeDe(s);
      expect(programme?.genre === "muscu" && programme.exercices.length).toBe(4);
    }
    expect(muscu.find((s) => s.date > fin)?.details).toMatch(/squat|terre/i);
  });

  it("sait quand la montée du plan est loin de celle de la course", () => {
    expect(monteeVisee(course())).toBe(1260);
    expect(monteeVisee(course({ deniveleM: null }))).toBeNull();
    expect(monteeVisee(course({ deniveleM: 150 }))).toBeNull();
    expect(monteeVisee(course({ type: "route" }))).toBeNull();
    expect(monteeVisee(FORME)).toBeNull();
    const pic = (m: number, date: string) => {
      const historique = HISTORIQUE.map((s) => ({ ...s, deniveleM: m }));
      return resumerPlan(genererPlan(demande(course({ date }), {}, { niveau: mesurerNiveau(historique, AUJOURDHUI) }))).denivelePic;
    };
    // Un hiver plat, puis des sorties déjà en montagne.
    expect(pic(5, "2027-04-24")).toBeLessThan(1260 * 0.6);
    expect(pic(350, "2027-04-24")).toBeGreaterThan(1260 * 0.6);
  });

  it("garde du dénivelé même sans séance rapide", () => {
    const { semaines } = genererPlan(demande(course(), { sansIntensite: true }));
    const monte = (i: number) => semaines[i].seances.reduce((t, s) => t + s.deniveleM, 0);
    expect(semaines.flatMap((s) => s.seances).some((s) => s.role === "qualite")).toBe(false);
    expect(monte(18)).toBeGreaterThan(monte(0) * 1.5);
  });

  it("ajuste en milieu de semaine sans rattraper les jours passés", () => {
    const d = demande(course(), {}, { origine: LUNDI, aPartirDe: ajouterJours(LUNDI, 3) });
    const plan = genererPlan(d);
    expect(plan.semaines[0].seances.every((s) => s.date >= d.aPartirDe)).toBe(true);
    expect(plan.semaines[0].seances.length).toBeLessThan(5);
  });

  it("raccourcit les jours chargés", () => {
    const seances = toutes(demande(course(), { dureesMax: [0, 1, 2, 3, 4].map((rang) => ({ rang, minutes: 40 })) }));
    const semaine = seances.filter((s) => rangDuJour(s.date) < 5);
    expect(Math.max(...semaine.map((s) => s.dureeS))).toBeLessThanOrEqual(2400);
  });

  it("respecte les garde-fous quels que soient les réglages", () => {
    let graine = 7;
    const hasard = (n: number) => {
      graine = (graine * 1103515245 + 12345) % 2147483648;
      return Math.floor((graine / 2147483648) * n);
    };
    const objectifs = [
      course(), FORME, course({ type: "ultra", distanceKm: 100, deniveleM: 5000, date: "2027-10-02" }),
      course({ type: "route", distanceKm: 10, deniveleM: null, date: "2027-02-14" }),
      course({ type: "trail_court", distanceKm: 20, deniveleM: 900, date: "2027-01-11" }),
      course({ date: "2027-01-02" }),
    ];
    const niveaux = [
      niveau, mesurerNiveau([], AUJOURDHUI), mesurerNiveau([sortie(20, 5)], AUJOURDHUI),
      mesurerNiveau(HISTORIQUE.map((s) => ({ ...s, distanceM: s.distanceM * 2, dureeS: s.dureeS * 2, deniveleM: 900 })), AUJOURDHUI),
    ];
    for (let n = 0; n < 400; n++) {
      const o = objectifs[hasard(objectifs.length)];
      const debut = ajouterJours(LUNDI, hasard(90));
      const aPartirDe = [LUNDI, ajouterJours(AUJOURDHUI, 1)][hasard(2)];
      const d = demande(o, {
        joursParSemaine: hasard(9), joursExclus: [hasard(8), hasard(9)].slice(hasard(3)), jourLongue: hasard(7),
        joursFixes: hasard(2) ? [{ sport: "natation", rang: hasard(7) }] : [],
        natation: hasard(4), muscu: hasard(4), velo: hasard(4),
        dureesMax: hasard(2) ? [{ rang: hasard(7), minutes: hasard(90) }] : [],
        pauses: hasard(2)
          ? [{ debut, fin: ajouterJours(debut, hasard(50)), type: hasard(2) ? "arret" : "sans_course", motif: "" }]
          : [],
        semaineAllegee: hasard(2) === 0, sansIntensite: hasard(4) === 0,
        intensite: hasard(101), volume: hasard(101),
        picLongueKm: hasard(2) ? hasard(60) : null, plusLongueKm: hasard(2) ? hasard(40) : null,
      }, {
        niveau: niveaux[hasard(niveaux.length)], aPartirDe, origine: aPartirDe,
        occupes: Array.from({ length: hasard(5) }, () => ({
          date: ajouterJours(lundiDe(aPartirDe), hasard(40)), sport: (["trail", "muscu", "velo", "autre"] as const)[hasard(4)],
          dureeS: hasard(9000), distanceM: hasard(15_000), deniveleM: hasard(400),
        })),
      });
      const plan = genererPlan(d);
      expect({ n, erreurs: verifierPlan(plan, d) }).toEqual({ n, erreurs: [] });
      for (const s of plan.semaines.flatMap((x) => x.seances)) {
        expect(s.dureeS).toBeGreaterThan(0);
        expect(Number.isInteger(s.distanceM) && Number.isInteger(s.dureeS) && s.deniveleM >= 0).toBe(true);
        expect(s.details).not.toMatch(/NaN|undefined|-\d/);
      }
    }
  }, 20_000);
});
