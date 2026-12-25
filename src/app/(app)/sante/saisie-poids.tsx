"use client";

import { useActionState } from "react";
import { enregistrerPoids } from "./actions";

export function SaisiePoids() {
  const [etat, envoyer, enCours] = useActionState(enregistrerPoids, {});
  return (
    <form action={envoyer} className="pile">
      <label className="champ">
        <span>Mon poids aujourd’hui (kg)</span>
        <input
          name="poids"
          className="saisie"
          inputMode="decimal"
          autoComplete="off"
          placeholder="ex. 70,5"
          required
          aria-invalid={etat.erreur ? true : undefined}
        />
      </label>
      <div className="actions">
        <button type="submit" className="bouton bouton--second" disabled={enCours}>
          {enCours ? "Enregistrement…" : "Enregistrer"}
        </button>
      </div>
      {etat.erreur ? <p role="alert" className="erreur">{etat.erreur}</p> : null}
      {etat.message ? <p role="status" className="note">{etat.message}</p> : null}
    </form>
  );
}
