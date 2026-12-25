/** Lecture d'un fichier FIT d'activité avec le SDK officiel. */
import { createHash } from "node:crypto";
import { Decoder, Stream } from "@garmin/fitsdk";
import type { CodeSport } from "@/domaines/entrainements/sports";
import type { DetailsSeance, TempsFc, Tour } from "@/domaines/entrainements/seance";

export type ActiviteFit = {
  sha256: string;
  debut: Date;
  sport: CodeSport;
  dureeS: number;
  distanceM: number | null;
  denivelePositifM: number | null;
  deniveleNegatifM: number | null;
  fcMoyenne: number | null;
  fcMax: number | null;
  caloriesKcal: number | null;
  details: DetailsSeance;
};

const POINTS_PROFIL = 60;

const SPORTS: Record<string, CodeSport> = {
  running: "course",
  swimming: "natation",
  cycling: "velo",
  eBiking: "velo",
  hiking: "randonnee",
  walking: "randonnee",
  mountaineering: "randonnee",
};

function trouverSport(sport?: string, sousSport?: string): CodeSport {
  if (sousSport === "trail") return "trail";
  if (sousSport === "strengthTraining") return "muscu";
  return SPORTS[sport ?? ""] ?? "autre";
}

const nombre = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Somme des valeurs connues ; null si aucune ne l'est. */
function somme(valeurs: unknown[]): number | null {
  const connues = valeurs.map(nombre).filter((v) => v !== null);
  return connues.length > 0 ? connues.reduce((a, b) => a + b, 0) : null;
}

export function lireFit(octets: Uint8Array): ActiviteFit {
  const decodeur = new Decoder(Stream.fromByteArray(octets));
  if (!decodeur.isFIT()) throw new Error("Ce n'est pas un fichier FIT.");
  const { messages } = decodeur.read();
  const sessions = messages.sessionMesgs ?? [];
  const debut = sessions[0]?.startTime;
  if (!(debut instanceof Date)) throw new Error("Fichier FIT sans séance.");

  const sports = new Set(
    sessions.map((s) => trouverSport(String(s.sport ?? ""), String(s.subSport ?? ""))),
  );
  const total = (cle: keyof (typeof sessions)[number]) => somme(sessions.map((s) => s[cle]));
  const dureeS = total("totalTimerTime") ?? total("totalElapsedTime") ?? 0;
  // FC moyenne pondérée par la durée (un multisport a plusieurs sessions).
  const avecFc = sessions.filter((s) => nombre(s.avgHeartRate) !== null);
  const dureeFc = somme(avecFc.map((s) => s.totalTimerTime)) ?? 0;
  const fcMoyenne =
    dureeFc > 0
      ? avecFc.reduce((t, s) => t + (s.avgHeartRate ?? 0) * (nombre(s.totalTimerTime) ?? 0), 0) /
        dureeFc
      : nombre(avecFc[0]?.avgHeartRate);
  const fcMax = sessions.map((s) => nombre(s.maxHeartRate)).filter((v) => v !== null);

  return {
    sha256: createHash("sha256").update(octets).digest("hex"),
    debut,
    sport: sports.size === 1 ? [...sports][0] : "autre",
    dureeS: Math.round(dureeS),
    distanceM: total("totalDistance"),
    denivelePositifM: total("totalAscent"),
    deniveleNegatifM: total("totalDescent"),
    fcMoyenne: fcMoyenne === null ? null : Math.round(fcMoyenne),
    fcMax: fcMax.length > 0 ? Math.max(...fcMax) : null,
    caloriesKcal: total("totalCalories"),
    details: {
      profil: tracerProfil(messages.recordMesgs ?? []),
      tours: lireTours(messages.lapMesgs ?? []),
      tempsFc: compterTempsFc(messages.recordMesgs ?? []),
    },
  };
}

type Point = { distance?: number; enhancedAltitude?: number; altitude?: number };

/** Altitudes à pas de distance régulier, en mètres au-dessus du point le plus bas. */
export function tracerProfil(records: Point[]): number[] {
  const points = records.flatMap((r) => {
    const altitude = nombre(r.enhancedAltitude ?? r.altitude);
    const distance = nombre(r.distance);
    return altitude === null || distance === null ? [] : [{ altitude, distance }];
  });
  const debut = points[0]?.distance;
  const fin = points.at(-1)?.distance;
  if (debut === undefined || fin === undefined || fin <= debut) return [];
  const bas = points.reduce((min, p) => Math.min(min, p.altitude), Infinity);
  let i = 0;
  return Array.from({ length: POINTS_PROFIL }, (_, n) => {
    const cible = debut + ((fin - debut) * n) / (POINTS_PROFIL - 1);
    while (i < points.length - 1 && points[i].distance < cible) i++;
    return Math.round(points[i].altitude - bas);
  });
}

/** Au-delà de cet écart entre deux points, la montre était en pause. */
const PAUSE_S = 10;

/** Secondes passées à chaque fréquence cardiaque, sans les pauses. */
export function compterTempsFc(records: { timestamp?: unknown; heartRate?: number }[]): TempsFc {
  const temps: TempsFc = {};
  for (let i = 0; i < records.length - 1; i++) {
    const { timestamp, heartRate } = records[i];
    const suivant = records[i + 1].timestamp;
    const fc = nombre(heartRate);
    if (!(timestamp instanceof Date) || !(suivant instanceof Date) || !fc) continue;
    const secondes = (suivant.getTime() - timestamp.getTime()) / 1000;
    if (secondes > 0 && secondes <= PAUSE_S) temps[fc] = (temps[fc] ?? 0) + secondes;
  }
  return temps;
}

type TourFit = { totalDistance?: number; totalTimerTime?: number; avgHeartRate?: number };

/** Un seul tour, c'est la séance entière : rien à détailler. */
function lireTours(laps: TourFit[]): Tour[] {
  if (laps.length < 2) return [];
  return laps.map((l) => ({
    distanceM: Math.round(nombre(l.totalDistance) ?? 0),
    dureeS: Math.round(nombre(l.totalTimerTime) ?? 0),
    fc: nombre(l.avgHeartRate),
  }));
}
