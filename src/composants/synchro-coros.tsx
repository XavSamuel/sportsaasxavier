"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ResultatSynchro } from "@/integrations/coros/connexion";

async function lancer(auto: boolean): Promise<ResultatSynchro> {
  const reponse = await fetch(`/api/coros/synchro${auto ? "?auto" : ""}`, { method: "POST" });
  if (!reponse.ok) throw new Error(`Synchro refusée (${reponse.status})`);
  return (await reponse.json()) as ResultatSynchro;
}

/**
 * Synchro en arrière-plan quand on ouvre l'app ou qu'on y revient. Le serveur
 * ne refait rien si la dernière date de moins d'une heure.
 */
export function SynchroAuto() {
  const router = useRouter();
  useEffect(() => {
    async function verifier() {
      if (document.visibilityState !== "visible") return;
      try {
        const resultat = await lancer(true);
        if (resultat.etat === "ok" && resultat.ajoutees > 0) router.refresh();
      } catch {
        // Hors ligne ou serveur occupé : on réessaiera à la prochaine ouverture.
      }
    }
    void verifier();
    document.addEventListener("visibilitychange", verifier);
    return () => document.removeEventListener("visibilitychange", verifier);
  }, [router]);
  return null;
}

const seances = (n: number) => `${n} séance${n > 1 ? "s" : ""}`;

function resumer(resultat: ResultatSynchro): string {
  switch (resultat.etat) {
    case "ok": {
      const phrases = [
        resultat.ajoutees > 0
          ? `${seances(resultat.ajoutees)} ajoutée${resultat.ajoutees > 1 ? "s" : ""}.`
          : "Rien de nouveau.",
      ];
      if (resultat.restantes > 0) {
        phrases.push(`Encore ${seances(resultat.restantes)} à récupérer aux prochaines synchros.`);
      }
      if (resultat.echecs > 0) phrases.push(`${seances(resultat.echecs)} sans fichier lisible.`);
      return phrases.join(" ");
    }
    case "en_cours":
      return "Une synchro est déjà en cours. Réessaie dans une minute.";
    case "recente":
      return "Déjà à jour.";
    case "non_connecte":
      return "La montre n’est pas connectée.";
    case "erreur":
      return resultat.message;
  }
}

export function BoutonSynchro() {
  const router = useRouter();
  const [message, setMessage] = useState<string>();
  const [enCours, setEnCours] = useState(false);

  async function synchroniser() {
    setEnCours(true);
    setMessage(undefined);
    try {
      setMessage(resumer(await lancer(false)));
      router.refresh();
    } catch {
      setMessage("La synchro n’a pas répondu. Réessaie dans une minute.");
    } finally {
      setEnCours(false);
    }
  }

  return (
    <>
      <button type="button" className="bouton" onClick={synchroniser} disabled={enCours}>
        {enCours ? "Synchro en cours…" : "Synchroniser maintenant"}
      </button>
      {message ? <p role="status" className="note">{message}</p> : null}
    </>
  );
}
