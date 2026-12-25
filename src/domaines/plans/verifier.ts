import { ajouterJours, lundiDe, rangDuJour } from "@/lib/dates";
import {
  deniveleMax, distanceMax, minutesMax, recordSortie, recordsSemaine,
  type Demande, type Plan,
} from "./generer";
import { estCourse } from "./niveau";

/**
 * Relit un plan terminé avec les garde-fous, sans se fier à celui qui l'a
 * construit. Une liste vide = le plan peut aller au calendrier.
 */
export function verifierPlan(plan: Plan, d: Demande): string[] {
  const erreurs: string[] = [];
  const { niveau, reglages: r } = d;
  const declareKm = niveau.mesure ? 0 : (r.plusLongueKm ?? 0);
  const sorties = [...niveau.sorties, { date: ajouterJours(d.aPartirDe, -1), km: declareKm }];
  const avant = [...niveau.semaines];
  if (lundiDe(d.aPartirDe) > niveau.lundi) avant.push(niveau.enCours);
  if (!niveau.mesure) avant.push({ minutes: (declareKm * niveau.allureS * 1.6) / 60, deniveleM: 0 });
  const dates = new Set<string>();

  for (const semaine of plan.semaines) {
    const occupes = d.occupes.filter((o) => lundiDe(o.date) === semaine.lundi);
    const courues = occupes.filter((o) => estCourse(o.sport));
    // Le record ne regarde que les jours d'avant : l'ordre d'ajout ne compte pas.
    for (const o of courues) sorties.push({ date: o.date, km: o.distanceM / 1000 });
    let dures = 0;
    for (const s of semaine.seances) {
      const dire = (quoi: string) => erreurs.push(`${s.date} : ${quoi}`);
      if (lundiDe(s.date) !== semaine.lundi || s.date < d.aPartirDe || s.date > plan.fin) dire("hors du plan");
      if (dates.has(s.date)) dire("deux séances le même jour");
      dates.add(s.date);
      if (occupes.some((o) => o.date === s.date)) dire("jour déjà pris");
      if (s.role === "course") continue;
      if (r.joursExclus.includes(rangDuJour(s.date))) dire("jour exclu");
      const pause = r.pauses.find((p) => p.debut <= s.date && s.date <= p.fin);
      if (pause && (pause.type === "arret" || estCourse(s.sport))) dire("pendant une pause");
      if (s.role === "longue" || s.role === "qualite") dures++;
      if (estCourse(s.sport)) {
        if (s.distanceM / 1000 > distanceMax(recordSortie(sorties, s.date)) + 0.01) dire("sortie trop longue");
        courues.push(s);
        sorties.push({ date: s.date, km: s.distanceM / 1000 });
      }
    }
    if (dures > 2) erreurs.push(`${semaine.lundi} : trop de séances dures`);
    if (semaine.seances.length > 6) erreurs.push(`${semaine.lundi} : aucun jour de repos`);

    const ici = {
      minutes: courues.reduce((t, s) => t + s.dureeS / 60, 0),
      deniveleM: courues.reduce((t, s) => t + s.deniveleM, 0),
    };
    const prevu = semaine.seances.some((s) => estCourse(s.sport) && s.role !== "course");
    const records = recordsSemaine(avant);
    // Ce que Xavier a ajouté lui-même peut dépasser : le plan ne doit alors rien ajouter.
    if (prevu && ici.minutes > minutesMax(records.minutes) + 1) erreurs.push(`${semaine.lundi} : trop de temps`);
    const denivelePlan = semaine.seances.some((s) => s.role !== "course" && s.deniveleM > 0);
    if (denivelePlan && ici.deniveleM > deniveleMax(records.deniveleM) + 1) erreurs.push(`${semaine.lundi} : trop de dénivelé`);
    avant.push(ici);
  }
  return erreurs;
}
