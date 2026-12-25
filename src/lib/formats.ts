/** Affichage des nombres, durées et allures (français du Canada, métrique). */

export function nombre(valeur: number, decimales = 0): string {
  return new Intl.NumberFormat("fr-CA", {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimales,
  }).format(valeur);
}

const deux = (n: number) => String(n).padStart(2, "0");

/** 8100 s → « 2:15 » (heures:minutes) */
export function heuresMinutes(secondes: number): string {
  const minutes = Math.round(secondes / 60);
  return `${Math.floor(minutes / 60)}:${deux(minutes % 60)}`;
}

/** 72 s → « 1:12 » (minutes:secondes) */
export function minutesSecondes(secondes: number): string {
  const s = Math.max(0, Math.round(secondes));
  return `${Math.floor(s / 60)}:${deux(s % 60)}`;
}

/** 432 min → « 7 h 12 » */
export function heuresLongues(minutes: number): string {
  const m = Math.round(minutes);
  return `${Math.floor(m / 60)} h ${deux(m % 60)}`;
}

/** Allure en minutes:secondes par km. */
export function allure(dureeS: number, distanceM: number): string {
  if (distanceM <= 0) return "–";
  return minutesSecondes(dureeS / (distanceM / 1000));
}

/** Distance et allure dans les unités du sport : la nage se compte en mètres. */
export function mesures(sport: string, dureeS: number, distanceM: number) {
  return sport === "natation"
    ? {
        distance: nombre(distanceM),
        unite: "m",
        allure: allure(dureeS, distanceM * 10),
        uniteAllure: "/100 m",
      }
    : {
        distance: nombre(distanceM / 1000, 1),
        unite: "km",
        allure: allure(dureeS, distanceM),
        uniteAllure: "/km",
      };
}

export function pourcentage(valeur: number, cible: number): number {
  if (cible <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((valeur / cible) * 100)));
}

/** Écart signé, avec un vrai signe moins : « +4 », « −1 ». */
export function ecart(valeur: number): string {
  if (valeur === 0) return "0";
  return `${valeur > 0 ? "+" : "−"}${nombre(Math.abs(valeur), 1)}`;
}
