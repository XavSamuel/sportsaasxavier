import Link from "next/link";
import type { SeanceMuscu } from "@/domaines/entrainements/muscu";
import { NOMS_SPORT, TONS_SPORT } from "@/domaines/entrainements/sports";
import type { JourCalendrier } from "@/domaines/plans/calendrier";
import { preparerDepart, programmeDe, resumerProgramme } from "@/domaines/plans/programme";
import { JOURS, rangDuJour } from "@/lib/dates";
import { Partir, SeanceEnCours } from "./partir";

/** Séances déjà bâties : celles d'aujourd'hui partent d'ici, les autres s'ouvrent. */
export function SeancesPretes({
  jours,
  historique,
  aujourdhui,
}: {
  jours: JourCalendrier[];
  historique: SeanceMuscu[];
  aujourdhui: string;
}) {
  const pretes = jours
    .flatMap((j) => j.entrees)
    .flatMap(({ prevue, statut }) => {
      const depart = prevue && statut === "prevue" ? preparerDepart(prevue, historique) : null;
      return prevue && depart ? [{ prevue, depart }] : [];
    });
  return (
    <section className="pile large">
      <SeanceEnCours />
      <h2 className="titre-section">Prêtes à partir</h2>
      {pretes.length === 0 ? <p>Rien de bâti pour les 7 prochains jours.</p> : null}
      {pretes.map(({ prevue, depart }) => {
        const programme = programmeDe(prevue);
        const ceJour = prevue.date === aujourdhui;
        return (
          <div key={prevue.id} className="pile">
            <Link href={`/plan/seance/${prevue.id}`} className={ceJour ? "jour jour--aujourdhui" : "jour"}>
              <span className={`jour-date fond-${TONS_SPORT[prevue.sport]}`}>
                <span>{JOURS[rangDuJour(prevue.date)].court}</span>
                <span className="chiffre chiffre--s">{Number(prevue.date.slice(8))}</span>
              </span>
              <span className="jour-corps">
                <span className="jour-textes">
                  <span className="etiquette">{ceJour ? "Aujourd’hui" : NOMS_SPORT[prevue.sport]}</span>
                  <strong>{prevue.titre}</strong>
                  <span className="discret">{programme ? resumerProgramme(programme) : "Sans exercices"}</span>
                </span>
              </span>
            </Link>
            {ceJour ? <Partir seance={depart} reprise={false} /> : null}
          </div>
        );
      })}
      <div className="actions">
        <Link href="/plan/seance/nouvelle?genre=muscu" className="bouton bouton--second">Bâtir une muscu</Link>
        <Link href="/plan/seance/nouvelle?genre=intervalles" className="bouton bouton--second">Bâtir des intervalles</Link>
      </div>
      <Link href="/seances/bibliotheque" className="bouton bouton--second bouton--discret">Ma bibliothèque</Link>
      <Link href="/seances/muscu" className="lien">Muscu libre, sans rien bâtir</Link>
    </section>
  );
}
