import { describe, expect, it } from "vitest";
import { placer, trouverPareille, versModele, type ContenuModele, type SeanceModele } from "@/domaines/plans/modele";
import { validerPrevue, versSaisie } from "@/domaines/plans/prevue";

const jambes: ContenuModele = {
  sport: "muscu", titre: "Jambes", dureeS: 405, distanceM: 0, deniveleM: 0, details: "",
  programme: {
    genre: "muscu", reposS: 90,
    exercices: [{ nom: "Squat", mesure: "reps", series: [{ chargeKg: 80, quantite: 6 }, { chargeKg: 85, quantite: 4 }] }],
  },
};
const gardee: SeanceModele = { ...jambes, id: "3" };

describe("bibliothèque de séances", () => {
  it("ne garde que le contenu, sans jour ni statut", () => {
    const prevue = { ...jambes, id: "9", date: "2026-12-30", faite: true, duPlan: true };
    expect(versModele(prevue)).toEqual(jambes);
  });
  it("se place un jour, pas encore faite, sans l'identifiant de la bibliothèque", () => {
    expect(placer(gardee, "2027-01-04")).toEqual({ ...jambes, id: "", date: "2027-01-04", faite: false });
  });
  it("reconnaît la même séance, même après la base et le formulaire", () => {
    const { programme, ...reste } = jambes;
    // Postgres range les clés du JSON à sa façon.
    const relue = {
      ...reste,
      programme: { exercices: programme!.genre === "muscu" ? programme!.exercices.map(({ nom, mesure, series }) => ({
        series: series.map(({ chargeKg, quantite }) => ({ quantite, chargeKg })), nom, mesure,
      })) : [], reposS: 90, genre: "muscu" as const },
    };
    expect(trouverPareille([gardee], relue)?.id).toBe("3");
    const r = validerPrevue(versSaisie(placer(gardee, "2027-01-04")));
    if ("erreurs" in r) throw new Error("saisie refusée");
    expect(trouverPareille([gardee], versModele(r.contenu))?.id).toBe("3");
  });
  it("garde deux variantes du même nom", () => {
    expect(trouverPareille([gardee], { ...jambes, details: "léger" })).toBeNull();
    expect(trouverPareille([gardee], { ...jambes, programme: null })).toBeNull();
  });
});
