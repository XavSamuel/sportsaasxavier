import { describe, expect, it } from "vitest";
import { trouverDoublons, type Creneau } from "@/domaines/entrainements/doublons";
import {
  clesExercices,
  grouper, lireProgramme, nouvelExercice, preparerExercice, progressions, resumerSeries, suggestions,
  tonnage, validerMuscu, type SeanceMuscu,
} from "@/domaines/entrainements/muscu";
import {
  position, seriesFaites, suivant, tic, valider, versEnvoi, type MuscuEnCours,
} from "@/domaines/entrainements/muscu-en-cours";
import { decrireSeance } from "@/domaines/plans/gabarits";

const series = (n: number, chargeKg: number, quantite: number) =>
  Array.from({ length: n }, () => ({ chargeKg, quantite }));
const passe = (id: string, date: string, charge: number): SeanceMuscu => ({
  id, date, titre: "Jambes", exercices: [{ nom: "Squat arrière", mesure: "reps", series: series(4, charge, 6) }],
});

describe("programme de muscu", () => {
  it("lit les séances écrites par le plan", () => {
    const { details } = decrireSeance({ role: "facile", sport: "muscu", phase: "base", minutes: 45, tour: 0, enCotes: false });
    expect(lireProgramme(details).map((e) => `${e.nom} ${resumerSeries(e)}`)).toEqual([
      "Squat 4 × 6", "Fentes 3 × 10", "Mollets 3 × 12", "Gainage 3 × 40 s",
    ]);
  });
  it.each([
    ["squat 4x6 à 82,5 kg, fentes 3 x 10", ["Squat 4 × 6 à 82,5 kg", "Fentes 3 × 10"]],
    ["- Planche : 3 × 1 min\n- Rowing 1 bras 3*8 @ 22 kg", ["Planche 3 × 60 s", "Rowing 1 bras 3 × 8 à 22 kg"]],
    ["15 min de mobilité, doucement", []],
    ["", []],
  ])("lit « %s »", (texte, attendu) => {
    expect(lireProgramme(texte).map((e) => `${e.nom} ${resumerSeries(e)}`)).toEqual(attendu);
  });
  it("reprend la charge de la dernière fois, malgré les accents", () => {
    const [prevu] = lireProgramme("SQUAT ARRIERE 4 × 8");
    const pret = preparerExercice(prevu, [passe("2", "2026-12-20", 80), passe("1", "2026-12-13", 75)]);
    expect(pret).toMatchObject({ nom: "Squat arrière", note: "Dernière fois : 4 × 6 à 80 kg" });
    expect(pret.series[3]).toEqual({ chargeKg: 80, quantite: 8, faite: false });
    expect(nouvelExercice("squat arrière", "reps", [passe("2", "2026-12-20", 80)]).series).toHaveLength(4);
    expect(nouvelExercice("Gainage", "duree", []).series[0].quantite).toBe(30);
  });
  it("ne propose pas un exercice déjà là", () => {
    const noms = suggestions([passe("1", "2026-12-13", 75)], ["squat"]).map((s) => s.nom);
    expect(noms[0]).toBe("Squat arrière");
    expect(noms).not.toContain("Squat");
  });
  it("suit la meilleure série, du plus ancien au plus récent", () => {
    expect(progressions([passe("2", "2026-12-20", 80), passe("1", "2026-12-13", 75)])).toEqual([
      { nom: "Squat arrière", unite: "kg", points: [{ date: "2026-12-13", valeur: 75 }, { date: "2026-12-20", valeur: 80 }] },
    ]);
  });
  it("regroupe les lignes de la base et compte les kilos sans les secondes", () => {
    const exercices = grouper([
      { ordre: 2, exercice: "Gainage", repetitions: null, charge_kg: 10, duree_s: 40 },
      { ordre: 0, exercice: "Squat", repetitions: 6, charge_kg: 80, duree_s: null },
      { ordre: 1, exercice: "Squat", repetitions: 5, charge_kg: 80, duree_s: null },
    ]);
    expect(exercices.map(resumerSeries)).toEqual(["6, 5 à 80 kg", "1 × 40 s à 10 kg"]);
    expect(tonnage(exercices)).toBe(880);
  });
});

describe("séance de muscu en cours", () => {
  const T = 1_800_000_000_000;
  const depart: MuscuEnCours = {
    cle: "3f2f8e0a-9d0c-4d5e-8a43-0f3d7f0f7b11", titre: "", debut: T, derniereSerie: T, reposS: 90,
    reposFin: null, effortFin: null, pleinEcran: true,
    exercices: [
      { nom: "Squat", mesure: "reps", note: "", series: series(2, 80, 6).map((s) => ({ ...s, faite: false })) },
      { nom: "Gainage", mesure: "duree", note: "", series: series(2, 0, 40).map((s) => ({ ...s, faite: false })) },
    ],
  };
  it("va d'une série à l'autre, puis enchaîne l'exercice au temps", () => {
    let s = suivant(depart, T);
    expect([position(s.exercices), s.reposFin]).toEqual([{ exercice: 0, serie: 1 }, T + 90_000]);
    s = suivant(s, T + 10_000); // passe le repos
    expect(s.reposFin).toBeNull();
    s = suivant(s, T + 40_000);
    expect(position(s.exercices)).toEqual({ exercice: 1, serie: 0 });
    s = tic(s, T + 130_000);
    expect(s.effortFin).toBe(T + 170_000);
    s = tic(s, T + 170_100);
    expect(position(s.exercices)).toEqual({ exercice: 1, serie: 1 });
    s = suivant(suivant(s, T + 171_000), T + 201_000); // lâche après 30 s
    expect(position(s.exercices)).toBeNull();
    expect(s.exercices[1].series.map((x) => x.quantite)).toEqual([40, 30]);
    expect(s.reposFin).toBeNull();
  });
  it("ne lance pas d'effort après un long verrouillage, ni en liste", () => {
    const repos = { ...depart, exercices: depart.exercices.slice(1), reposFin: T };
    expect(tic(repos, T + 60_000)).toMatchObject({ reposFin: null, effortFin: null });
    expect(tic({ ...repos, pleinEcran: false }, T + 100).effortFin).toBeNull();
    expect(tic(depart, T + 60_000)).toBe(depart);
  });
  it("garde les paliers d'une pyramide", () => {
    const [squat] = depart.exercices;
    const pyramide = { ...depart, exercices: [{ ...squat, series: [80, 80, 90].map((chargeKg) => ({ chargeKg, quantite: 6, faite: false })) }] };
    const s = valider(pyramide, { exercice: 0, serie: 0 }, T, { chargeKg: 85 });
    expect(s.exercices[0].series.map((x) => x.chargeKg)).toEqual([85, 85, 90]);
  });
  it("envoie seulement les séries faites, sans le temps oublié", () => {
    const s = valider(depart, { exercice: 0, serie: 0 }, T + 600_000);
    expect(seriesFaites(s.exercices)).toEqual([{ nom: "Squat", mesure: "reps", series: series(1, 80, 6) }]);
    const envoi = versEnvoi(s, T + 5 * 3_600_000);
    expect(envoi.dureeS).toBe(600);
    expect(validerMuscu(envoi, new Date(T + 5 * 3_600_000))).toEqual(envoi);
    expect(validerMuscu(envoi, new Date(T - 3_600_000))).toBeNull();
    expect(validerMuscu({ ...envoi, exercices: [] }, new Date(T + 1))).toBeNull();
    expect(validerMuscu(null, new Date(T))).toBeNull();
  });
});

describe("doublons avec la montre", () => {
  const c = (id: number, sport: Creneau["sport"], heure: string, minutes: number, n = 0): Creneau => ({
    id, sport, debut: `2026-12-20T${heure}:00Z`, dureeS: minutes * 60, series: n,
  });
  it("réunit la même muscu, même démarrée en décalé", () => {
    expect(trouverDoublons([c(1, "muscu", "15:00", 45, 12)], [c(2, "muscu", "15:10", 40), c(3, "muscu", "20:00", 40)]))
      .toEqual([{ manuelle: 1, montre: 2 }]);
  });
  it("laisse deux séances différentes et les séries déjà notées", () => {
    expect(trouverDoublons([c(1, "muscu", "10:00", 45, 12)], [c(2, "muscu", "18:00", 40)])).toEqual([]);
    expect(trouverDoublons([c(1, "muscu", "15:00", 45, 12)], [c(2, "muscu", "15:00", 45, 9)])).toEqual([]);
    expect(trouverDoublons([c(1, "muscu", "15:00", 45, 12)], [c(2, "course", "15:00", 45)])).toEqual([]);
  });
  it("à pied, demande un vrai chevauchement", () => {
    expect(trouverDoublons([c(1, "course", "15:00", 45)], [c(2, "trail", "15:05", 50)])).toHaveLength(1);
    expect(trouverDoublons([c(1, "course", "15:00", 45)], [c(2, "trail", "15:50", 20)])).toEqual([]);
  });
});

describe("clesExercices", () => {
  it("garde la clé d'un exercice quand un autre s'en va, et sépare les doublons", () => {
    expect(clesExercices(["Squat", "Gainage", "Squat"])).toEqual(["Squat-0", "Gainage-0", "Squat-1"]);
    expect(clesExercices(["Gainage"])).toEqual(["Gainage-0"]);
  });
});
