"use client";

import { useActionState, useState } from "react";
import { protegerEnvoi } from "@/lib/reseau";
import { enregistrerPoids, type EtatPoids } from "./actions";

const envoi = protegerEnvoi(enregistrerPoids);

export function SaisiePoids() {
  const [poids, setPoids] = useState("");
  const [etat, envoyer, enCours] = useActionState(async (avant: EtatPoids, champs: FormData) => {
    const resultat = await envoi(avant, champs);
    // Vidé seulement une fois enregistré : en cas d'erreur, le poids reste là.
    if (!resultat.erreur) setPoids("");
    return resultat;
  }, {});
  return (
    <form action={envoyer} className="pile">
      <label className="champ">
        <span>Mon poids aujourd’hui (kg)</span>
        <input
          name="poids"
          value={poids}
          onChange={(e) => setPoids(e.target.value)}
          className="saisie"
          inputMode="decimal"
          autoComplete="off"
          placeholder="ex. 70,5"
          required
          aria-invalid={etat.erreur ? true : undefined}
        />
      </label>
      <div className="actions">
        <button type="submit" className="bouton bouton--second" disabled={enCours} aria-busy={enCours}>
          {enCours ? "Enregistrement…" : "Enregistrer"}
        </button>
      </div>
      {etat.erreur ? <p role="alert" className="erreur">{etat.erreur}</p> : null}
      {etat.message ? <p role="status" className="note">{etat.message}</p> : null}
    </form>
  );
}
