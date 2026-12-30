"use client";

import { useActionState, useState } from "react";
import { JOURS, dateLongue, rangDuJour } from "@/lib/dates";
import { protegerEnvoi } from "@/lib/reseau";
import { enleverDeBibliotheque, garderSeance, planifierModele } from "./actions";

const garder = protegerEnvoi(garderSeance);
const planifier = protegerEnvoi(planifierModele);
const enlever = protegerEnvoi(enleverDeBibliotheque);

/** Garde une séance du calendrier dans la bibliothèque. */
export function Garder({ id }: { id: string }) {
  const [etat, envoyer, enCours] = useActionState(garder, {});
  return (
    <form action={envoyer} className="pile">
      <input type="hidden" name="seance" value={id} />
      <div className="actions">
        <button type="submit" className="bouton bouton--second bouton--discret" disabled={enCours} aria-busy={enCours}>
          {enCours ? "Un instant…" : "Garder dans ma bibliothèque"}
        </button>
      </div>
      {etat.erreur ? <p role="alert" className="erreur">{etat.erreur}</p> : null}
    </form>
  );
}

/** Les sept prochains jours : on en touche un, la séance y est. */
export function Planifier({ id, jours }: { id: string; jours: string[] }) {
  const [etat, envoyer, enCours] = useActionState(planifier, {});
  return (
    <form action={envoyer} className="carte">
      <input type="hidden" name="seance" value={id} />
      <h2 className="titre-section">La faire quel jour ?</h2>
      <div className="puces puces--jours">
        {jours.map((date, i) => (
          <button
            key={date}
            type="submit"
            name="date"
            value={date}
            className="puce-choix puce-jour"
            disabled={enCours}
            aria-busy={enCours}
            aria-label={`${i === 0 ? "Aujourd’hui, " : ""}${dateLongue(date)}`}
          >
            <span>{JOURS[rangDuJour(date)].court}</span>
            <span className="chiffre chiffre--s">{Number(date.slice(8))}</span>
          </button>
        ))}
      </div>
      <p role="status" className="discret">
        {enCours ? "Ajout au calendrier…" : "Le premier jour, c’est aujourd’hui."}
      </p>
      {etat.erreur ? <p role="alert" className="erreur">{etat.erreur}</p> : null}
    </form>
  );
}

/** Enlève la séance de la bibliothèque, après une confirmation. */
export function EnleverModele({ id }: { id: string }) {
  const [etat, envoyer, enCours] = useActionState(enlever, {});
  const [demande, setDemande] = useState(false);
  if (!demande) {
    return (
      <div className="actions">
        <button type="button" className="bouton bouton--fantome" onClick={() => setDemande(true)}>
          Enlever de ma bibliothèque
        </button>
      </div>
    );
  }
  return (
    <form action={envoyer} className="carte">
      <input type="hidden" name="seance" value={id} />
      <p role="status">
        <strong>Enlever cette séance de ta bibliothèque ?</strong> Celles déjà au calendrier restent.
      </p>
      <div className="actions">
        <button type="submit" className="bouton" disabled={enCours} aria-busy={enCours}>
          {enCours ? "Un instant…" : "Oui, enlever"}
        </button>
        <button type="button" className="bouton bouton--second bouton--discret" onClick={() => setDemande(false)}>
          Garder
        </button>
      </div>
      {etat.erreur ? <p role="alert" className="erreur">{etat.erreur}</p> : null}
    </form>
  );
}
