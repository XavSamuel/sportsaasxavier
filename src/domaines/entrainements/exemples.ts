/**
 * DONNÉES D'EXEMPLE, reprises des maquettes. À remplacer par la lecture des
 * tables `seances`, `fichiers_fit` et `series_muscu`, avec les mêmes types.
 */
import { ajouterJours, lundiDe } from "@/lib/dates";
import type { CodeSport } from "./sports";

export type Tour = { distanceM: number; dureeS: number; fc: number };

export type Seance = {
  id: string;
  date: string;
  sport: CodeSport;
  titre: string;
  source: "coros" | "manuel";
  dureeS: number;
  distanceM: number;
  deniveleM: number;
  fcMoyenne: number | null;
  charge: number;
  /** Altitudes relatives, à pas régulier. */
  profil: number[];
  /** Secondes passées en Z1 à Z5. */
  zonesS: number[];
  tours: Tour[];
};

type Modele = Omit<Seance, "date"> & { rang: number };

const MODELES: Modele[] = [
  {
    id: "force", rang: 0, sport: "muscu", titre: "Force bas du corps", source: "manuel",
    dureeS: 2700, distanceM: 0, deniveleM: 0, fcMoyenne: 112, charge: 38,
    profil: [], zonesS: [], tours: [],
  },
  {
    id: "natation", rang: 1, sport: "natation", titre: "Technique + aérobie", source: "coros",
    dureeS: 2700, distanceM: 1800, deniveleM: 0, fcMoyenne: 128, charge: 45,
    profil: [], zonesS: [600, 1500, 480, 120, 0], tours: [],
  },
  {
    id: "cotes", rang: 2, sport: "trail", titre: "Fractionné en côte", source: "coros",
    dureeS: 3720, distanceM: 9800, deniveleM: 410, fcMoyenne: 152, charge: 84,
    profil: [10, 18, 34, 30, 60, 78, 70, 100, 108, 90, 66, 72, 46, 30, 38, 20, 12, 10],
    zonesS: [300, 840, 1140, 1260, 180],
    tours: [
      { distanceM: 1000, dureeS: 342, fc: 138 },
      { distanceM: 600, dureeS: 285, fc: 164 },
      { distanceM: 600, dureeS: 289, fc: 168 },
      { distanceM: 600, dureeS: 294, fc: 171 },
      { distanceM: 600, dureeS: 291, fc: 172 },
      { distanceM: 1200, dureeS: 396, fc: 145 },
    ],
  },
  {
    id: "longue", rang: 3, sport: "trail", titre: "Sortie longue en sentier", source: "coros",
    dureeS: 8100, distanceM: 18000, deniveleM: 650, fcMoyenne: 139, charge: 132,
    profil: [12, 20, 44, 62, 58, 80, 102, 96, 74, 60, 82, 94, 70, 48, 30, 22, 14, 12],
    zonesS: [1200, 5100, 1500, 300, 0], tours: [],
  },
];

const placer = ({ rang, ...seance }: Modele, lundi: string): Seance => ({
  ...seance,
  date: ajouterJours(lundi, rang),
});

/** Séances déjà faites, de la plus récente à la plus ancienne. */
export async function lireSeances(aujourdhui: string): Promise<Seance[]> {
  const lundi = lundiDe(aujourdhui);
  const semaines = [lundi, ajouterJours(lundi, -7)];
  return semaines
    .flatMap((debut, i) =>
      MODELES.map((m) => {
        const seance = placer(m, debut);
        return i === 0 ? seance : { ...seance, id: `${seance.id}-prec` };
      }),
    )
    .filter((s) => s.date < aujourdhui)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export async function lireSeance(
  id: string,
  aujourdhui: string,
): Promise<Seance | undefined> {
  return (await lireSeances(aujourdhui)).find((s) => s.id === id);
}

export type Serie = { chargeKg: number; repetitions: number; faite: boolean };
export type Exercice = { nom: string; note: string; series: Serie[] };

const series = (n: number, chargeKg: number, repetitions: number): Serie[] =>
  Array.from({ length: n }, () => ({ chargeKg, repetitions, faite: false }));

export const SEANCE_MUSCU: { titre: string; reposS: number; exercices: Exercice[] } = {
  titre: "Force bas du corps",
  reposS: 90,
  exercices: [
    { nom: "Squat arrière", note: "Dernière fois : 4 × 6 à 80 kg", series: series(4, 82.5, 6) },
    { nom: "Fentes bulgares", note: "3 × 10 par jambe · haltères", series: series(3, 16, 10) },
    { nom: "Soulevé de terre roumain", note: "3 × 8", series: series(3, 60, 8) },
  ],
};
