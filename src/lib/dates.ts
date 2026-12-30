/**
 * Dates de l'app. Une date de calendrier est une chaîne AAAA-MM-JJ, calculée
 * dans le fuseau de l'utilisateur : le serveur tourne en UTC, donc « ce soir »
 * y serait déjà demain.
 */
export const FUSEAU = "America/Toronto";

const JOUR_MS = 86_400_000;

const enUtc = (iso: string) => new Date(`${iso}T00:00:00Z`);
const enIso = (date: Date) => date.toISOString().slice(0, 10);

/** Date du jour dans le fuseau de l'utilisateur. */
export function dateDuJour(maintenant: Date, fuseau = FUSEAU): string {
  const parties = new Intl.DateTimeFormat("en-US", {
    timeZone: fuseau,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(maintenant);
  const lire = (type: string) => parties.find((p) => p.type === type)?.value;
  return `${lire("year")}-${lire("month")}-${lire("day")}`;
}

export function ajouterJours(iso: string, jours: number): string {
  return enIso(new Date(enUtc(iso).getTime() + jours * JOUR_MS));
}

/** Vrai pour une date réelle écrite AAAA-MM-JJ : refuse « 2026-02-30 ». */
export function dateValide(texte: string): boolean {
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(texte)) return false;
  const date = enUtc(texte);
  return !Number.isNaN(date.getTime()) && enIso(date) === texte;
}

/** Rang du jour dans la semaine : 0 = lundi, 6 = dimanche. */
export function rangDuJour(iso: string): number {
  return (enUtc(iso).getUTCDay() + 6) % 7;
}

export function lundiDe(iso: string): string {
  return ajouterJours(iso, -rangDuJour(iso));
}

/** Numéro de semaine ISO 8601 (la semaine 1 contient le premier jeudi). */
export function numeroSemaine(iso: string): number {
  const jeudi = ajouterJours(lundiDe(iso), 3);
  const premierJanvier = `${jeudi.slice(0, 4)}-01-01`;
  const ecart = enUtc(jeudi).getTime() - enUtc(premierJanvier).getTime();
  return Math.floor(ecart / JOUR_MS / 7) + 1;
}

/** Jours de la première date à la seconde (négatif si la seconde est avant). */
export function joursEntre(debut: string, fin: string): number {
  return Math.round((enUtc(fin).getTime() - enUtc(debut).getTime()) / JOUR_MS);
}

/** Semaines complètes entre deux dates (négatif si la seconde est passée). */
export function semainesEntre(debut: string, fin: string): number {
  return Math.floor(
    (enUtc(fin).getTime() - enUtc(debut).getTime()) / JOUR_MS / 7,
  );
}

function formater(iso: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("fr-CA", {
    ...options,
    timeZone: "UTC",
  }).format(enUtc(iso));
}

/** « jeudi 24 décembre » */
export function dateLongue(iso: string): string {
  return formater(iso, { weekday: "long", day: "numeric", month: "long" });
}

/** « 24 déc. » */
export function dateCourte(iso: string): string {
  return formater(iso, { day: "numeric", month: "short" });
}

/** « décembre 2026 » */
export function moisLong(iso: string): string {
  return formater(iso, { month: "long", year: "numeric" });
}

/** Premier jour du mois, décalé de `mois` mois. */
export function debutDuMois(iso: string, mois = 0): string {
  const date = enUtc(iso);
  return enIso(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + mois, 1)));
}

export const JOURS = [
  { court: "Lun", initiale: "L", nom: "lundi" },
  { court: "Mar", initiale: "M", nom: "mardi" },
  { court: "Mer", initiale: "M", nom: "mercredi" },
  { court: "Jeu", initiale: "J", nom: "jeudi" },
  { court: "Ven", initiale: "V", nom: "vendredi" },
  { court: "Sam", initiale: "S", nom: "samedi" },
  { court: "Dim", initiale: "D", nom: "dimanche" },
] as const;
