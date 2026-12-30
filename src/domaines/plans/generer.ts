import type { CodeSport } from "@/domaines/entrainements/sports";
import { ajouterJours, lundiDe, rangDuJour, semainesEntre } from "@/lib/dates";
import { decrireSeance } from "./gabarits";
import { estCourse, resumerNiveau, type Niveau } from "./niveau";
import type { Objectif } from "./objectif";
import type { ContenuPrevue } from "./prevue";
import type { Pause, Reglages, SportCroise } from "./reglages";

export type Phase = "base" | "developpement" | "affutage";
export type Role = "longue" | "qualite" | "facile" | "croise" | "course";
export type SeancePlan = ContenuPrevue & { role: Role };
export type SemainePlan = {
  lundi: string;
  phase: Phase;
  allegee: boolean;
  seances: SeancePlan[];
};
export type Plan = {
  debut: string;
  fin: string;
  semaines: SemainePlan[];
  /** Plus longue sortie voulue pour cet objectif, à comparer à celle du plan. */
  longueViseeKm: number;
};

/** Séance déjà faite, ou ajoutée par Xavier : le plan s'organise autour. */
export type Occupe = Pick<ContenuPrevue, "date" | "sport" | "dureeS" | "distanceM" | "deniveleM">;

export type Demande = {
  objectif: Objectif;
  /** Déjà passés par `normaliser`. */
  reglages: Reglages;
  niveau: Niveau;
  occupes: Occupe[];
  /** Début du plan d'origine : garde le rythme des phases quand on ajuste. */
  origine: string;
  /** Premier jour que le plan peut remplir. */
  aPartirDe: string;
};

export const SEMAINES_FORME = 8;
export const SEMAINES_MAX = 52;

// ---------------------------------------------------------------------------
// Garde-fous. `verifier.ts` les contrôle de nouveau sur le plan terminé.
// ---------------------------------------------------------------------------

/** Une sortie ne dépasse pas de 10 % (ou 1 km) la plus longue des 30 jours d'avant. */
export const distanceMax = (recordKm: number) => Math.max(5, recordKm * 1.1, recordKm + 1);
/** Une semaine ne dépasse pas de 10 % la plus grosse des 4 d'avant. */
export const minutesMax = (record: number) => Math.max(60, record * 1.1);
export const deniveleMax = (record: number) => Math.max(100, record * 1.15);

type Mesure = { minutes: number; deniveleM: number };
export const recordsSemaine = (avant: Mesure[]) => ({
  minutes: Math.max(0, ...avant.slice(-4).map((s) => s.minutes)),
  deniveleM: Math.max(0, ...avant.slice(-4).map((s) => s.deniveleM)),
});
export const recordSortie = (sorties: { date: string; km: number }[], date: string) =>
  Math.max(
    0,
    ...sorties.filter((s) => s.date < date && s.date >= ajouterJours(date, -30)).map((s) => s.km),
  );

// ---------------------------------------------------------------------------

const arrondi = (v: number, pas: number) => Math.floor(v / pas + 1e-9) * pas;
const borner = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Temps de course visé au plus fort du plan, en minutes par semaine. */
const MINUTES_PIC: Record<Objectif["type"], number> = {
  forme: 180,
  trail_court: 270,
  route: 300,
  trail_long: 420,
  ultra: 560,
};

const MINUTES_HAUT_DU_CORPS = 30;

export function longueVisee(objectif: Objectif): number | null {
  const km = objectif.distanceKm;
  if (objectif.type === "forme" || !km) return null;
  if (km <= 12) return km;
  if (objectif.type === "ultra") return Math.min(45, km * 0.5);
  if (objectif.type === "trail_long") return Math.min(36, km * 0.7);
  return Math.min(32, Math.max(12, km * 0.8));
}

/**
 * Montée qu'une semaine du plan devrait atteindre : celle de la sortie longue
 * voulue, à la pente de la course. Null si la course monte peu ou si on l'ignore.
 */
export function monteeVisee(objectif: Objectif): number | null {
  const longue = longueVisee(objectif);
  if (longue === null || objectif.type === "route" || !objectif.deniveleM) return null;
  const visee = (longue * objectif.deniveleM) / objectif.distanceKm!;
  return visee >= 200 ? Math.round(visee / 10) * 10 : null;
}

function semainesAffutage(o: Objectif): number {
  if (!o.date) return 0;
  return (o.distanceKm ?? 0) >= 30 ? 3 : 2;
}

const enPause = (pauses: Pause[], date: string, type?: Pause["type"]) =>
  pauses.some((p) => p.debut <= date && date <= p.fin && (!type || p.type === type));

/** Phases comptées à rebours depuis la course : ajuster le plan ne les décale pas. */
export function phaseDe(o: Objectif, origine: string, lundi: string): Phase {
  if (!o.date) return "base";
  const total = semainesEntre(lundiDe(origine), lundiDe(o.date)) + 1;
  const affutage = Math.min(semainesAffutage(o), Math.ceil(total / 2));
  const developpement = Math.min(8, Math.floor((total - affutage) * 0.6));
  const restantes = semainesEntre(lundi, lundiDe(o.date));
  if (restantes < affutage) return "affutage";
  return restantes < affutage + developpement ? "developpement" : "base";
}

/** Construit le plan complet. Même demande, même plan : rien n'est tiré au hasard. */
export function genererPlan(d: Demande): Plan {
  const { objectif, reglages: r, niveau } = d;
  const premierLundi = lundiDe(d.aPartirDe);
  const fin = objectif.date ?? ajouterJours(premierLundi, SEMAINES_FORME * 7 - 1);
  const nombre = Math.max(0, semainesEntre(premierLundi, lundiDe(fin)) + 1);
  const origine = lundiDe(d.origine);
  const croissance = 0.03 + (0.06 * r.intensite) / 100;

  const depart = resumerNiveau(niveau);
  const longueDepart = niveau.mesure ? depart.longueKm : (r.plusLongueKm ?? 0);
  const minutesDepart = niveau.mesure
    ? depart.minutesParSemaine
    : ((longueDepart * niveau.allureS) / 60) * 1.6;
  const reglageDepart = 0.8 + (0.3 * r.volume) / 100;
  const visee = longueVisee(objectif) ?? Math.max(8, longueDepart * 1.15);
  const longuePic = r.picLongueKm ?? Math.max(visee, longueDepart * 0.9);
  const minutesPic = Math.max(minutesDepart, MINUTES_PIC[objectif.type] * (0.8 + (0.4 * r.intensite) / 100));
  const sport = objectif.type === "forme" ? niveau.sport : objectif.type === "route" ? "course" : "trail";
  const pente =
    objectif.type === "route"
      ? 0
      : objectif.deniveleM !== null && objectif.distanceKm
        ? objectif.deniveleM / objectif.distanceKm
        : niveau.pente;

  // Ce qui est couru semaine après semaine : c'est ce que les garde-fous regardent.
  const avant: Mesure[] = [...niveau.semaines];
  if (premierLundi > niveau.lundi) avant.push(niveau.enCours);
  if (!niveau.mesure) avant.push({ minutes: minutesDepart, deniveleM: 0 });
  const sorties = [...niveau.sorties];
  if (!niveau.mesure && longueDepart > 0) {
    sorties.push({ date: ajouterJours(d.aPartirDe, -1), km: longueDepart });
  }

  let minutesForme = Math.max(60, minutesDepart * reglageDepart);
  let longueForme = Math.max(4, longueDepart * reglageDepart);
  let premiere = true;
  const semaines: SemainePlan[] = [];

  for (let i = 0; i < nombre; i++) {
    const lundi = ajouterJours(premierLundi, i * 7);
    const rangSemaine = semainesEntre(origine, lundi);
    const restantes = nombre - 1 - i;
    const phase = phaseDe(objectif, origine, lundi);
    const allegee = r.semaineAllegee && phase !== "affutage" && rangSemaine % 4 === 3;
    const jours = Array.from({ length: 7 }, (_, j) => ajouterJours(lundi, j));

    if (phase !== "affutage" && !allegee) {
      if (!premiere) {
        minutesForme = Math.min(minutesPic, minutesForme * (1 + croissance));
        longueForme = Math.min(longuePic, longueForme * (1 + croissance + 0.015));
      }
      premiere = false;
    }
    longueForme = Math.min(longueForme, longuePic);
    const facteur = allegee
      ? 0.75
      : phase === "affutage"
        ? [0.4, 0.6, 0.8][Math.min(2, restantes)]
        : 1;
    const semaineCourse = objectif.date !== null && restantes === 0;

    // Jours que le plan peut utiliser.
    const occupes = d.occupes.filter((o) => jours.includes(o.date));
    const pris = new Set(occupes.map((o) => o.date));
    const ouverts = jours.filter(
      (j) =>
        !pris.has(j) &&
        !r.joursExclus.includes(rangDuJour(j)) &&
        !enPause(r.pauses, j, "arret") &&
        (!objectif.date || j < ajouterJours(objectif.date, -1)),
    );
    const pourCourir = ouverts.filter((j) => !enPause(r.pauses, j));
    const courables = jours.filter((j) => !enPause(r.pauses, j)).length;

    const coursesFaites = occupes.filter((o) => estCourse(o.sport));
    const minutesFaites = coursesFaites.reduce((t, o) => t + o.dureeS / 60, 0);
    const deniveleFait = coursesFaites.reduce((t, o) => t + o.deniveleM, 0);
    const records = recordsSemaine(avant);
    const minutes = Math.max(
      0,
      Math.min(minutesForme * facteur * (courables / 7), minutesMax(records.minutes)) - minutesFaites,
    );

    for (const o of coursesFaites) sorties.push({ date: o.date, km: o.distanceM / 1000 });

    // Combien de séances de chaque sport.
    const croises: Record<SportCroise, number> = {
      natation: r.natation,
      muscu: semaineCourse ? 0 : r.muscu,
      velo: r.velo,
    };
    for (const o of occupes) {
      if (o.sport in croises) {
        const s = o.sport as SportCroise;
        croises[s] = Math.max(0, croises[s] - 1);
      }
    }
    const places = Math.min(Math.max(0, Math.min(6, r.joursParSemaine) - pris.size), ouverts.length);
    const nbCroises = () => croises.natation + croises.muscu + croises.velo;
    const coursesMin = Math.max(0, (r.joursParSemaine >= 5 ? 3 : 2) - coursesFaites.length);
    const reduire: SportCroise[] = ["muscu", "velo", "natation"];
    // D'abord les séances en double, puis un sport entier s'il le faut.
    for (const seuil of [1, 0]) {
      for (const s of reduire) {
        while (croises[s] > seuil && nbCroises() + Math.min(coursesMin, pourCourir.length) > places) {
          croises[s]--;
        }
      }
    }
    const coursesVoulues = Math.max(0, places - nbCroises());
    let nbCourses = Math.min(
      coursesVoulues,
      pourCourir.length,
      semaineCourse ? 2 : Math.max(2, Math.floor((minutes + minutesFaites) / 25)) - Math.min(1, coursesFaites.length),
    );
    if (minutes < 20) nbCourses = 0;
    // Sans course (blessure, par exemple), les autres sports déjà choisis prennent le relais.
    const relais: SportCroise | null = r.velo > 0 ? "velo" : r.natation > 0 ? "natation" : null;
    if (relais && courables < 4) {
      croises[relais] = Math.min(3, croises[relais] + Math.max(0, places - nbCroises() - nbCourses));
    }

    // Séance rapide : une par semaine, jamais en semaine allégée.
    const dure =
      !r.sansIntensite && !allegee && !semaineCourse && minutes + minutesFaites >= 90 &&
      nbCourses - 1 >= (phase === "base" ? 2 : 1);

    // Sortie longue.
    const briques: Brique[] = [];
    let reste = minutes;
    const dejaLongue = coursesFaites.some((o) => o.distanceM / 1000 >= longueForme * facteur * 0.8);
    let longueMin = Infinity;
    if (nbCourses > 0 && !dejaLongue && !semaineCourse) {
      const km = Math.min(longueForme * facteur, distanceMax(recordSortie(sorties, jours[0])));
      const monte = Math.min(
        km * pente * (phase === "base" ? 0.7 : 1) * (allegee ? 0.8 : 1),
        Math.max(0, deniveleMax(records.deniveleM) - deniveleFait) * (dure ? 0.8 : 1),
      );
      const complet = (niveau.allureS / 60) * (km + monte / 100);
      const part = [1, 1, 0.65, 0.5, 0.42, 0.38, 0.35][Math.min(6, nbCourses + coursesFaites.length)] +
        // En approche d'un long trail, la sortie longue prend plus de place.
        (phase === "developpement" && (objectif.distanceKm ?? 0) >= 30 ? 0.08 : 0);
      const echelle = Math.min(1, ((minutes + minutesFaites) * part) / complet, minutes / complet);
      longueMin = Math.max(15, arrondi(complet * echelle, 5));
      briques.push({
        role: "longue",
        sport,
        minutes: longueMin,
        km: Math.max(1, arrondi(km * echelle, 0.5)),
        deniveleM: arrondi(monte * echelle, 10),
      });
      reste -= longueMin;
      nbCourses--;
    }

    const enCotes = sport === "trail" && pente >= 10;
    if (dure && nbCourses > 0) {
      const m = Math.min(arrondi(borner(minutes * 0.22, 35, 70), 5), arrondi(reste, 5), longueMin);
      if (m >= 35) {
        const dejaMonte = briques.reduce((t, b) => t + b.deniveleM, deniveleFait);
        const deniveleM = enCotes
          ? arrondi(Math.min(m * 4, Math.max(0, deniveleMax(records.deniveleM) - dejaMonte)), 10)
          : 0;
        briques.push({
          role: "qualite", sport, minutes: m, deniveleM,
          km: kmFaciles(m - (deniveleM / 100) * (niveau.allureS / 60), niveau.allureS),
        });
        reste -= m;
        nbCourses--;
      }
    }

    // Sorties faciles : le temps qui reste, en parts égales.
    while (nbCourses > 0 && reste / nbCourses < 20) nbCourses--;
    if (nbCourses > 0) {
      const m = Math.min(arrondi(borner(reste / nbCourses, 20, semaineCourse ? 40 : 80), 5), longueMin);
      const km = kmFaciles(m, niveau.allureS);
      for (let n = 0; n < nbCourses; n++) briques.push({ role: "facile", sport, minutes: m, km, deniveleM: 0 });
    }

    for (const s of ["natation", "muscu", "velo"] as const) {
      for (let n = 0; n < croises[s]; n++) briques.push(croisee(s, niveau, allegee || phase === "affutage"));
    }

    const placees = placer(briques, ouverts, pourCourir, r, coursesFaites.map((o) => o.date));
    const tours = { qualite: rangSemaine, natation: rangSemaine, muscu: rangSemaine * r.muscu };
    placees.sort((a, b) => a.date.localeCompare(b.date));
    const seances = placees
      .map(({ brique, date }): SeancePlan => {
        const b = retenir(raccourcir(brique, r, date), recordSortie(sorties, date));
        if (estCourse(b.sport) && date >= d.aPartirDe) sorties.push({ date, km: b.km });
        // Sans course = une douleur à la jambe, le plus souvent : pas de squats non plus.
        const sansJambes = b.sport === "muscu" && enPause(r.pauses, date, "sans_course");
        const tour =
          b.sport === "muscu" ? tours.muscu++ : b.sport === "natation" ? tours.natation++ : tours.qualite;
        return {
          date,
          sport: b.sport,
          role: b.role,
          ...decrireSeance({ ...b, phase, tour, enCotes, sansJambes }),
          dureeS: (sansJambes ? Math.min(MINUTES_HAUT_DU_CORPS, b.minutes) : b.minutes) * 60,
          distanceM: Math.round(b.km * 1000),
          deniveleM: b.deniveleM,
        };
      })
      // Un jour déjà passé n'est pas rattrapé : on ne tasse pas la semaine.
      .filter((s) => s.date >= d.aPartirDe);

    if (semaineCourse && !occupes.some((o) => o.date === objectif.date)) {
      seances.push(jourDeCourse(objectif, niveau));
    }
    seances.sort((a, b) => a.date.localeCompare(b.date));
    semaines.push({ lundi, phase, allegee, seances });

    const courues = [...coursesFaites, ...seances.filter((s) => estCourse(s.sport) && s.role !== "course")];
    avant.push({
      minutes: courues.reduce((t, s) => t + s.dureeS / 60, 0),
      deniveleM: courues.reduce((t, s) => t + s.deniveleM, 0),
    });
    // Après une coupure, on repart plus bas que là où on s'était arrêté.
    if (courables <= 3) {
      minutesForme *= 0.85;
      longueForme *= 0.85;
    }
  }

  return { debut: d.aPartirDe, fin, semaines, longueViseeKm: Math.round(longuePic) };
}

type Brique = { role: Role; sport: CodeSport; minutes: number; km: number; deniveleM: number };

const kmFaciles = (minutes: number, allureS: number) =>
  Math.max(1, arrondi((minutes * 60) / allureS, 0.5));

function croisee(sport: SportCroise, niveau: Niveau, legere: boolean): Brique {
  const f = legere ? 0.75 : 1;
  if (sport === "natation") {
    const m = arrondi(borner(niveau.natationM ?? 1000, 600, 3000) * f, 100);
    return { role: "croise", sport, minutes: arrondi((m / 1000) * 25 + 10, 5), km: m / 1000, deniveleM: 0 };
  }
  const minutes = sport === "muscu" ? 45 : borner(niveau.veloMin ?? 60, 30, 120);
  return { role: "croise", sport, minutes: arrondi(minutes * f, 5), km: 0, deniveleM: 0 };
}

/** Respecte le temps disponible ce jour-là : la séance raccourcit, jamais l'inverse. */
function raccourcir(b: Brique, r: Reglages, date: string): Brique {
  const max = r.dureesMax.find((x) => x.rang === rangDuJour(date))?.minutes;
  if (!max || b.minutes <= max) return b;
  const f = max / b.minutes;
  return {
    ...b,
    // Trop court pour du rapide : la séance devient facile.
    role: b.role === "qualite" && max < 35 ? "facile" : b.role,
    minutes: max,
    km: b.sport === "natation" ? arrondi(b.km * f, 0.1) : arrondi(b.km * f, 0.5),
    deniveleM: arrondi(b.deniveleM * f, 10),
  };
}

/** Garde-fou de distance, au jour près : utile surtout après une coupure. */
function retenir(b: Brique, recordKm: number): Brique {
  const max = distanceMax(recordKm);
  if (!estCourse(b.sport) || b.km <= max) return b;
  const f = max / b.km;
  return { ...b, km: arrondi(max, 0.5), minutes: arrondi(b.minutes * f, 5), deniveleM: arrondi(b.deniveleM * f, 10) };
}

function jourDeCourse(o: Objectif, niveau: Niveau): SeancePlan {
  const km = o.distanceKm ?? 0;
  const deniveleM = Math.round(o.deniveleM ?? 0);
  return {
    date: o.date!,
    sport: o.type === "route" ? "course" : "trail",
    role: "course",
    titre: o.nom || "Jour de course",
    dureeS: Math.round(((km + deniveleM / 100) * niveau.allureS) / 300) * 300,
    distanceM: Math.round(km * 1000),
    deniveleM,
    details: "Ta course. Pars doucement.",
  };
}

/**
 * Donne un jour à chaque séance, une par jour. Les jours demandés d'abord, puis
 * la sortie longue, puis la séance rapide loin d'elle, puis le reste.
 */
function placer(
  briques: Brique[],
  ouverts: string[],
  pourCourir: string[],
  r: Reglages,
  dejaCourus: string[],
): { brique: Brique; date: string }[] {
  const libres = new Set(ouverts);
  const placees: { brique: Brique; date: string }[] = [];
  const aFixer = [...r.joursFixes];
  const ecart = (a: string, b: string) => Math.abs(rangDuJour(a) - rangDuJour(b));
  const voisins = (date: string, test: (b: Brique) => boolean) =>
    placees.filter((p) => test(p.brique) && ecart(p.date, date) === 1).length;
  const estDure = (b: Brique) => b.role === "longue" || b.role === "qualite";
  const tempsLibre = (date: string) =>
    r.dureesMax.find((x) => x.rang === rangDuJour(date))?.minutes ?? Infinity;

  const cout = (b: Brique, date: string): number => {
    const rang = rangDuJour(date);
    const court = tempsLibre(date) < b.minutes ? 4 : 0;
    const courusACote = dejaCourus.filter((j) => ecart(j, date) === 1).length;
    if (b.role === "longue") {
      return court + (rang === r.jourLongue ? 0 : rang >= 5 ? 2 : 6 - rang * 0.1) + courusACote * 0.5;
    }
    if (b.role === "qualite") return court + voisins(date, estDure) * 6 + courusACote + Math.abs(rang - 1.5) * 0.2;
    if (b.role === "facile") {
      return court + voisins(date, (x) => estCourse(x.sport)) + courusACote + voisins(date, (x) => x.role === "longue") * 0.5;
    }
    const memeSport = voisins(date, (x) => x.sport === b.sport) * 2;
    const veille = placees.some((p) => p.brique.role === "longue" && rangDuJour(p.date) === rang + 1);
    return court + memeSport + (b.sport === "muscu" && veille ? 3 : 0) + rang * 0.05;
  };

  const poser = (b: Brique, choix: string[]) => {
    const jours = choix.filter((j) => libres.has(j));
    if (jours.length === 0) return;
    const date = jours.reduce((m, j) => (cout(b, j) < cout(b, m) ? j : m));
    libres.delete(date);
    placees.push({ brique: b, date });
  };

  const restantes: Brique[] = [];
  for (const b of briques) {
    const i = aFixer.findIndex((f) => f.sport === b.sport && ouverts.some((j) => rangDuJour(j) === f.rang));
    if (i < 0) {
      restantes.push(b);
      continue;
    }
    const [{ rang }] = aFixer.splice(i, 1);
    poser(b, ouverts.filter((j) => rangDuJour(j) === rang));
  }
  const ordre: Role[] = ["longue", "qualite", "facile", "croise", "course"];
  restantes.sort((a, b) => ordre.indexOf(a.role) - ordre.indexOf(b.role));
  for (const b of restantes) poser(b, estCourse(b.sport) ? pourCourir : ouverts);
  return placees;
}

/** Les chiffres qui résument un plan à l'écran. */
export function resumerPlan(plan: Plan) {
  const minutes = plan.semaines.map((s) =>
    s.seances.filter((x) => x.role !== "course").reduce((t, x) => t + x.dureeS / 60, 0),
  );
  const seances = plan.semaines.flatMap((s) => s.seances);
  const aPied = seances.filter((s) => estCourse(s.sport) && s.role !== "course");
  return {
    semaines: plan.semaines.length,
    seances: seances.length,
    minutes,
    minutesPic: Math.max(0, ...minutes),
    longueKm: Math.max(0, ...aPied.map((s) => s.distanceM / 1000)),
    deniveleM: aPied.reduce((t, s) => t + s.deniveleM, 0),
    /** Montée de la plus grosse semaine, course non comprise. */
    denivelePic: Math.max(
      0,
      ...plan.semaines.map((s) =>
        s.seances.filter((x) => estCourse(x.sport) && x.role !== "course").reduce((t, x) => t + x.deniveleM, 0),
      ),
    ),
  };
}
