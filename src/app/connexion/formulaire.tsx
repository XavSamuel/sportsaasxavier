"use client";

import { useActionState, useState, useTransition } from "react";
import { startAuthentication } from "@simplewebauthn/browser";
import {
  debuterConnexionCle,
  seConnecter,
  terminerConnexionCle,
  type EtatConnexion,
} from "./actions";
import { useCleAccesDisponible } from "@/lib/acces/support-cle";

export function FormulaireConnexion({ suite }: { suite?: string }) {
  const [etat, action, enCours] = useActionState<EtatConnexion, FormData>(
    seConnecter,
    {},
  );
  const cleDisponible = useCleAccesDisponible();
  const [erreurCle, setErreurCle] = useState<string>();
  const [cleEnCours, demarrer] = useTransition();

  function entrerAvecCle() {
    setErreurCle(undefined);
    demarrer(async () => {
      try {
        const options = await debuterConnexionCle();
        const reponse = await startAuthentication({ optionsJSON: options });
        const resultat = await terminerConnexionCle(reponse, suite);
        if (resultat?.erreur) setErreurCle(resultat.erreur);
      } catch (e) {
        // Annulation par l'utilisateur ou aucune clé enregistrée sur cet appareil.
        if (e instanceof Error && e.name !== "NotAllowedError") {
          setErreurCle("Face ID / Touch ID indisponible. Utilise le code.");
        }
      }
    });
  }

  return (
    <div className="ecran-corps ecran-corps--etroit">
      {cleDisponible ? (
        <>
          <button type="button" className="bouton" onClick={entrerAvecCle} disabled={cleEnCours} aria-busy={cleEnCours}>
            {cleEnCours ? "Vérification…" : "Entrer avec Face ID / Touch ID"}
          </button>
          {erreurCle ? (
            <p role="alert" className="erreur">
              {erreurCle}
            </p>
          ) : null}
          <p className="etiquette">ou avec ton code</p>
        </>
      ) : null}

      <form action={action} className="carte">
        <label htmlFor="code" className="question">Code d’accès</label>
        <input
          id="code"
          className="saisie"
          name="code"
          type="password"
          autoComplete="current-password"
          required
        />
        {suite ? <input type="hidden" name="suite" value={suite} /> : null}
        <button type="submit" className="bouton" disabled={enCours} aria-busy={enCours}>
          {enCours ? "Vérification…" : "Entrer"}
        </button>
        {etat.erreur ? (
          <p role="alert" className="erreur">
            {etat.erreur}
          </p>
        ) : null}
      </form>
    </div>
  );
}
