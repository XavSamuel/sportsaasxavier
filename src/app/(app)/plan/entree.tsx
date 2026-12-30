import Link from "next/link";
import { IconeCoche, IconeCrayon, IconeCroix } from "@/composants/icones";
import { NOMS_SPORT, TONS_SPORT } from "@/domaines/entrainements/sports";
import type { Entree } from "@/domaines/plans/calendrier";
import { resumer } from "@/domaines/plans/prevue";
import { resumerProgramme } from "@/domaines/plans/programme";
import { JOURS, rangDuJour } from "@/lib/dates";

export const NOMS_STATUT = { faite: "Fait", prevue: "Prévu", manquee: "Pas fait" } as const;

export const cleEntree = (e: Entree) => (e.prevue ? `p${e.prevue.id}` : `f${e.faite!.id}`);
export const titreEntree = (e: Entree) => (e.prevue ?? e.faite)!.titre;
export const sportEntree = (e: Entree) => (e.faite ?? e.prevue)!.sport;
export const nomStatut = (e: Entree) => NOMS_STATUT[e.statut];

/** Une séance du calendrier. Prévue : on l'ouvre pour partir ou la modifier. Faite : ses détails. */
export function CarteEntree({ entree }: { entree: Entree }) {
  const { prevue, faite, statut } = entree;
  const sport = sportEntree(entree);
  const ouvrir = prevue ? `/plan/seance/${prevue.id}` : null;
  const resumeFait = faite ? resumer(faite) : "";
  const resumePrevu = prevue ? resumer(prevue) : "";
  // Faite un autre jour que prévu : on dit lequel.
  const jourPrevu = prevue && faite && prevue.date !== faite.date ? JOURS[rangDuJour(prevue.date)].nom : null;
  return (
    <div className={`cal-seance cal-seance--${statut}`}>
      <Link href={faite ? `/seances/${faite.id}` : ouvrir!} className="cal-seance-lien">
        <span className={`cal-seance-sport fond-${TONS_SPORT[sport]}`}>
          {NOMS_SPORT[sport]}
          <StatutEntree entree={entree} />
        </span>
        <strong>{titreEntree(entree)}</strong>
        {resumeFait || resumePrevu ? (
          <span className="discret">{resumeFait || resumePrevu}</span>
        ) : null}
        {resumeFait && (resumePrevu || jourPrevu) ? (
          <span className="discret">
            {["Prévu", jourPrevu].filter(Boolean).join(" ")}
            {resumePrevu ? ` : ${resumePrevu}` : null}
          </span>
        ) : null}
        {statut === "manquee" ? <span className="discret">Pas faite</span> : null}
        {!faite && (prevue?.programme || prevue?.details) ? (
          <span className="discret cal-seance-details">
            {prevue.programme ? resumerProgramme(prevue.programme) : prevue.details}
          </span>
        ) : null}
      </Link>
      {faite && ouvrir ? (
        <Link href={`${ouvrir}/modifier`} className="cal-seance-modifier" aria-label={`Modifier ce qui était prévu : ${prevue!.titre}`}>
          <IconeCrayon />
        </Link>
      ) : null}
    </div>
  );
}

function StatutEntree({ entree }: { entree: Entree }) {
  return (
    <span role="img" aria-label={nomStatut(entree)} className="cal-statut">
      {entree.statut === "faite" ? <IconeCoche taille={14} /> : null}
      {entree.statut === "manquee" ? <IconeCroix taille={12} /> : null}
    </span>
  );
}
