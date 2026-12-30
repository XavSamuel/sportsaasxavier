"use client";

import { useState, useTransition } from "react";
import { SANS_RESEAU, siPanne } from "@/lib/reseau";
import { annulerPause, declarerPause, type Reponse } from "./actions";

/** Dit au coach que l'arrêt est voulu, ou (`declaree`) revient sur cette réponse. */
export function BoutonPause({ declaree }: { declaree?: string }) {
  const [erreur, setErreur] = useState<string>();
  const [enCours, lancer] = useTransition();
  const envoyer = (action: () => Promise<Reponse>) =>
    lancer(async () => setErreur((await siPanne(action(), { erreur: SANS_RESEAU })).erreur));
  return (
    <>
      <button
        type="button"
        className="bouton bouton--second"
        disabled={enCours} aria-busy={enCours}
        onClick={() => envoyer(declaree ? () => annulerPause(declaree) : declarerPause)}
      >
        {enCours ? "Un instant…" : declaree ? "Annuler la pause" : "Oui, je fais une pause"}
      </button>
      {erreur ? <p role="alert" className="erreur">{erreur}</p> : null}
    </>
  );
}
