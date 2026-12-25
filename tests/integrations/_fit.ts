import { Encoder, Profile } from "@garmin/fitsdk";

export const DEBUT = new Date("2026-12-20T14:00:00Z");

/** Fabrique un petit fichier FIT de trail : 10 km, deux tours, une bosse. */
export function fitDeTrail(session: object = {}): Uint8Array {
  const encodeur = new Encoder();
  const fin = new Date(DEBUT.getTime() + 3_600_000);
  encodeur.onMesg(Profile.MesgNum.FILE_ID, {
    type: "activity",
    manufacturer: "coros",
    timeCreated: DEBUT,
  } as never);
  for (let i = 0; i <= 100; i++) {
    encodeur.onMesg(Profile.MesgNum.RECORD, {
      timestamp: new Date(DEBUT.getTime() + i * 36_000),
      distance: i * 100,
      enhancedAltitude: 200 + (i <= 50 ? i * 4 : (100 - i) * 4),
      heartRate: 140,
    } as never);
  }
  for (const fc of [135, 150]) {
    encodeur.onMesg(Profile.MesgNum.LAP, {
      timestamp: fin,
      startTime: DEBUT,
      totalDistance: 5000,
      totalTimerTime: 1800,
      avgHeartRate: fc,
    } as never);
  }
  encodeur.onMesg(Profile.MesgNum.SESSION, {
    timestamp: fin,
    startTime: DEBUT,
    sport: "running",
    subSport: "trail",
    totalTimerTime: 3600,
    totalElapsedTime: 3700,
    totalDistance: 10_000,
    totalAscent: 200,
    totalDescent: 200,
    avgHeartRate: 143,
    maxHeartRate: 171,
    totalCalories: 700,
    ...session,
  } as never);
  return encodeur.close();
}
