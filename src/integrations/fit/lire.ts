/** Lecture d'un fichier FIT d'activité avec le SDK officiel. */
import { createHash } from "node:crypto";
import { Decoder, Stream } from "@garmin/fitsdk";
import type { CodeSport } from "@/domaines/entrainements/sports";
import { VERSION_DETAILS, type DetailsSeance, type TempsFc, type Tour } from "@/domaines/entrainements/seance";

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
const POINTS_FC = 60;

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

  const sport = sports.size === 1 ? [...sports][0] : "autre";
  return {
    sha256: createHash("sha256").update(octets).digest("hex"),
    debut,
    sport,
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
      courbeFc: tracerFc(messages.recordMesgs ?? []),
      cadence: lireCadence(sport, sessions[0]),
      version: VERSION_DETAILS,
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

type PointFc = { timestamp?: unknown; heartRate?: number };

/** Durée tenue à chaque point, sans les pauses. */
function* tenues(records: PointFc[]): Generator<{ fc: number; secondes: number }> {
  for (let i = 0; i < records.length - 1; i++) {
    const { timestamp, heartRate } = records[i];
    const suivant = records[i + 1].timestamp;
    const fc = nombre(heartRate);
    if (!(timestamp instanceof Date) || !(suivant instanceof Date) || !fc) continue;
    const secondes = (suivant.getTime() - timestamp.getTime()) / 1000;
    if (secondes > 0 && secondes <= PAUSE_S) yield { fc, secondes };
  }
}

/** Secondes passées à chaque fréquence cardiaque, sans les pauses. */
export function compterTempsFc(records: PointFc[]): TempsFc {
  const temps: TempsFc = {};
  for (const { fc, secondes } of tenues(records)) temps[fc] = (temps[fc] ?? 0) + secondes;
  return temps;
}

/** Fréquence cardiaque moyenne par tranche de temps égale ; vide sans capteur. */
export function tracerFc(records: PointFc[]): number[] {
  const points = [...tenues(records)];
  const total = points.reduce((t, p) => t + p.secondes, 0);
  if (total < POINTS_FC) return [];
  const tranches = Array.from({ length: POINTS_FC }, () => ({ battements: 0, secondes: 0 }));
  let ecoule = 0;
  for (const { fc, secondes } of points) {
    const tranche = tranches[Math.min(POINTS_FC - 1, Math.floor((ecoule / total) * POINTS_FC))];
    tranche.battements += fc * secondes;
    tranche.secondes += secondes;
    ecoule += secondes;
  }
  return tranches.flatMap((t) => (t.secondes > 0 ? [Math.round(t.battements / t.secondes)] : []));
}

/** Le fichier compte les cycles d'une jambe : deux pas par cycle. */
function lireCadence(sport: CodeSport, session: { avgCadence?: number; avgFractionalCadence?: number }) {
  const cycles = nombre(session.avgCadence);
  if (!["trail", "course", "randonnee"].includes(sport) || !cycles) return null;
  return Math.round((cycles + (nombre(session.avgFractionalCadence) ?? 0)) * 2);
}

type TourFit = {
  totalAscent?: number; totalDistance?: number; totalTimerTime?: number; avgHeartRate?: number };

/** Un seul tour, c'est la séance entière : rien à détailler. */
function lireTours(laps: TourFit[]): Tour[] {
  if (laps.length < 2) return [];
  return laps.map((l) => ({
    distanceM: Math.round(nombre(l.totalDistance) ?? 0),
    dureeS: Math.round(nombre(l.totalTimerTime) ?? 0),
    fc: nombre(l.avgHeartRate),
    deniveleM: nombre(l.totalAscent) ?? 0,
  }));
}
