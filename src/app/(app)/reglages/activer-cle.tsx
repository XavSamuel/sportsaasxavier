"use client";

import { useState, useTransition } from "react";
import { startRegistration } from "@simplewebauthn/browser";
import {
  debuterEnregistrementCle,
  terminerEnregistrementCle,
} from "@/app/connexion/actions";
import { useCleAccesDisponible } from "@/lib/acces/support-cle";

/** Bouton pour activer Face ID / Touch ID sur l'appareil en cours. */
export function ActiverCle() {
  const disponible = useCleAccesDisponible();
  const [message, setMessage] = useState<string>();
  const [enCours, demarrer] = useTransition();

  if (!disponible) return null;

  function activer() {
    setMessage(undefined);
    demarrer(async () => {
      try {
        const options = await debuterEnregistrementCle();
        const reponse = await startRegistration({ optionsJSON: options });
        const resultat = await terminerEnregistrementCle(
          reponse,
          navigator.userAgent,
        );
        setMessage(
          resultat.erreur ??
            "Face ID / Touch ID activé sur cet appareil. Tu pourras l’utiliser à la prochaine connexion.",
        );
      } catch (e) {
        if (e instanceof Error && e.name === "InvalidStateError") {
          setMessage("Face ID / Touch ID est déjà activé sur cet appareil.");
        } else if (!(e instanceof Error && e.name === "NotAllowedError")) {
          setMessage("Impossible d’activer Face ID / Touch ID.");
        }
      }
    });
  }

  return (
    <div className="pile">
      <button type="button" className="bouton" onClick={activer} disabled={enCours} aria-busy={enCours}>
        {enCours ? "Activation…" : "Activer Face ID / Touch ID"}
      </button>
      {message ? <p role="status" className="note">{message}</p> : null}
    </div>
  );
}
