"use client";

import { useActionState, useState } from "react";
import { protegerEnvoi } from "@/lib/reseau";
import { cocherSeance, enleverSeance } from "./actions";

const cocher = protegerEnvoi(cocherSeance);
const enlever = protegerEnvoi(enleverSeance);

/** Coche une séance faite sans la montre (muscu, par exemple). */
export function Cocher({ id, date, faite }: { id: string; date: string; faite: boolean }) {
  const [etat, envoyer, enCours] = useActionState(cocher, {});
  return (
    <form action={envoyer} className="pile">
      <input type="hidden" name="seance" value={id} />
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="faite" value={faite ? "non" : "oui"} />
      <div className="actions">
        <button type="submit" className="bouton bouton--second" disabled={enCours} aria-busy={enCours}>
          {faite ? "Marquer comme pas faite" : "Marquer comme faite"}
        </button>
      </div>
      {etat.erreur ? <p role="alert" className="erreur">{etat.erreur}</p> : null}
    </form>
  );
}

/** Enlève la séance, après une confirmation : elle ne se récupère pas. */
export function Enlever({ id, date }: { id: string; date: string }) {
  const [etat, envoyer, enCours] = useActionState(enlever, {});
  const [demande, setDemande] = useState(false);
  if (!demande) {
    return (
      <div className="actions">
        <button type="button" className="bouton bouton--fantome" onClick={() => setDemande(true)}>
          Enlever du calendrier
        </button>
      </div>
    );
  }
  return (
    <form action={envoyer} className="carte">
      <input type="hidden" name="seance" value={id} />
      <input type="hidden" name="date" value={date} />
      <p role="status"><strong>Enlever cette séance pour de bon ?</strong></p>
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
