"use client";

import { useActionState, useState } from "react";
import { protegerEnvoi } from "@/lib/reseau";
import { supprimerSeance } from "../actions";

const supprimer = protegerEnvoi(supprimerSeance);

/** Pour une séance notée dans l'app seulement, après confirmation. */
export function Supprimer({ id }: { id: string }) {
  const [etat, envoyer, enCours] = useActionState(supprimer, {});
  const [demande, setDemande] = useState(false);
  if (!demande) {
    return (
      <button type="button" className="bouton bouton--fantome" onClick={() => setDemande(true)}>
        Supprimer la séance
      </button>
    );
  }
  return (
    <form action={envoyer} className="carte">
      <input type="hidden" name="seance" value={id} />
      <p role="status"><strong>Supprimer cette séance pour de bon ?</strong></p>
      <div className="actions">
        <button type="submit" className="bouton" disabled={enCours} aria-busy={enCours}>{enCours ? "Un instant…" : "Oui, supprimer"}</button>
        <button type="button" className="bouton bouton--second bouton--discret" onClick={() => setDemande(false)}>Garder</button>
      </div>
      {etat.erreur ? <p role="alert" className="erreur">{etat.erreur}</p> : null}
    </form>
  );
}
