import { describe, expect, it } from "vitest";
import { avecProgramme } from "@/app/(app)/plan/seance/depart";
import { INTERVALLES_DEPART } from "@/domaines/entrainements/intervalles";
import type { SeanceMuscu } from "@/domaines/entrainements/muscu";
import { validerPrevue, versSaisie, type SaisiePrevue, type SeancePrevue } from "@/domaines/plans/prevue";
import {
  dureeProgramme, preparerDepart, programmeDe, resumerProgramme, validerProgramme, type Programme,
} from "@/domaines/plans/programme";

const muscu: Programme = {
  genre: "muscu", reposS: 120,
  exercices: [{ nom: "Squat", mesure: "reps", series: Array.from({ length: 4 }, () => ({ chargeKg: 80, quantite: 6 })) }],
};
const intervalles: Programme = { genre: "intervalles", reglages: INTERVALLES_DEPART };
const prevue = (plus: Partial<SeancePrevue>): SeancePrevue => ({
  id: "7", date: "2026-12-29", sport: "muscu", titre: "Jambes", dureeS: 0, distanceM: 0, deniveleM: 0,
  details: "", faite: false, ...plus,
});
const historique: SeanceMuscu[] = [
  { id: "1", date: "2026-12-20", titre: "Jambes", exercices: [{ nom: "Squat", mesure: "reps", series: [{ chargeKg: 75, quantite: 6 }] }] },
];
const saisie: SaisiePrevue = {
  sport: "muscu", titre: "", date: "2026-12-29", heures: "", minutes: "", distance: "", denivele: "", details: "",
};

describe("programme bâti d'avance", () => {
  it("résume et estime la durée", () => {
    expect([resumerProgramme(muscu), dureeProgramme(muscu)]).toEqual(["Squat 4 × 6 à 80 kg", 660]);
    expect(resumerProgramme(intervalles)).toBe("10:00 facile · 6 × 1:00 · récup 1:00 · 5:00 facile");
    expect(dureeProgramme(intervalles)).toBe(600 + 6 * 60 + 5 * 60 + 300);
  });
  it("refuse l'illisible", () => {
    expect(validerProgramme(JSON.parse(JSON.stringify(muscu)))).toEqual(muscu);
    expect(validerProgramme({ ...muscu, exercices: [] })).toBeNull();
    expect(validerProgramme({ genre: "intervalles", reglages: { ...INTERVALLES_DEPART, effortS: 0 } })).toBeNull();
    expect(validerProgramme(undefined)).toBeNull();
  });
  it("passe par le formulaire sans rien perdre", () => {
    const r = validerPrevue({ ...saisie, programme: muscu });
    if ("erreurs" in r) throw new Error("saisie refusée");
    expect(r.contenu).toMatchObject({ dureeS: 660, programme: muscu });
    expect(versSaisie(r.contenu).programme).toEqual(muscu);
    expect(validerPrevue({ ...saisie, sport: "course", minutes: "90", programme: intervalles })).toMatchObject({ contenu: { dureeS: 1560 } });
    expect(validerPrevue({ ...saisie, sport: "course", programme: muscu })).not.toHaveProperty("contenu.programme");
  });
  it("part avec ce qui est bâti, sinon avec le texte du plan", () => {
    expect(preparerDepart(prevue({ programme: muscu }), historique)?.programme).toMatchObject({
      reposS: 120, exercices: [{ nom: "Squat", series: [{ chargeKg: 80, faite: false }, {}, {}, {}] }],
    });
    expect(preparerDepart(prevue({ details: "Squat 3 × 5" }), historique)?.programme).toMatchObject({
      exercices: [{ series: [{ chargeKg: 75, quantite: 5 }, {}, {}] }],
    });
    expect(preparerDepart(prevue({}), [])?.programme).toMatchObject({ exercices: [] });
    expect(preparerDepart(prevue({ sport: "trail", details: "6 × 3 min" }), [])?.programme).toMatchObject({ sport: "trail" });
    expect(preparerDepart(prevue({ sport: "trail", details: "Facile" }), [])).toBeNull();
    expect(programmeDe(prevue({ sport: "randonnee", details: "6 × 3 min" }))).toBeNull();
  });
  it("transforme le texte en champs, sans perdre les consignes", () => {
    const p = avecProgramme(prevue({ details: "10 min mobilité · squat 3 × 5 · respire" }), historique);
    expect(p.details).toBe("10 min mobilité · respire");
    expect(p.programme && resumerProgramme(p.programme)).toBe("Squat 3 × 5 à 75 kg");
    const texte = "6 × 1 min en côte, retour en marchant";
    expect(avecProgramme(prevue({ sport: "trail", details: texte }), []).details).toBe(texte);
    expect(avecProgramme(prevue({ sport: "trail", details: texte, duPlan: true }), []).details).toBe("");
  });
});
