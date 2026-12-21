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
    <div className="connexion">
      {cleDisponible ? (
        <>
          <button type="button" onClick={entrerAvecCle} disabled={cleEnCours}>
            {cleEnCours ? "Vérification…" : "Entrer avec Face ID / Touch ID"}
          </button>
          {erreurCle ? (
            <p role="alert" className="connexion-erreur">
              {erreurCle}
            </p>
          ) : null}
          <p className="connexion-ou">ou</p>
        </>
      ) : null}

      <form action={action} className="connexion-formulaire">
        <label htmlFor="code">Code d’accès</label>
        <input
          id="code"
          name="code"
          type="password"
          autoComplete="current-password"
          required
        />
        {suite ? <input type="hidden" name="suite" value={suite} /> : null}
        <button type="submit" disabled={enCours}>
          {enCours ? "Vérification…" : "Entrer"}
        </button>
        {etat.erreur ? (
          <p role="alert" className="connexion-erreur">
            {etat.erreur}
          </p>
        ) : null}
      </form>
    </div>
  );
}
