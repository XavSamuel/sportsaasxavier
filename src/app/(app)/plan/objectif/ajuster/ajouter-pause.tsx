"use client";

import { useState } from "react";
import { Segments } from "@/composants/controles";
import { NOMS_PAUSE, type Pause } from "@/domaines/plans/reglages";
import { ajouterJours, dateValide } from "@/lib/dates";
import { modifierReglages } from "../../parcours";

/** Vacances ou blessure, sans passer par l'IA. */
export function AjouterPause({ aujourdhui, pauses }: { aujourdhui: string; pauses: Pause[] }) {
  const vide = { debut: aujourdhui, fin: ajouterJours(aujourdhui, 6), type: "arret" as Pause["type"], motif: "" };
  const [saisie, setSaisie] = useState<Pause | null>(null);
  const [erreur, setErreur] = useState(false);

  if (!saisie) {
    return (
      <div className="actions">
        <button type="button" className="bouton bouton--second" onClick={() => setSaisie(vide)}>
          Ajouter une pause
        </button>
      </div>
    );
  }
  return (
    <form
      className="carte"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!dateValide(saisie.debut) || !dateValide(saisie.fin) || saisie.fin < saisie.debut) {
          setErreur(true);
          return;
        }
        modifierReglages({ pauses: [...pauses, saisie] });
        setErreur(false);
        setSaisie(null);
      }}
    >
      <Segments
        legende="Type de pause"
        valeur={saisie.type}
        onChange={(type) => setSaisie({ ...saisie, type })}
        options={(["arret", "sans_course"] as const).map((v) => ({ valeur: v, nom: NOMS_PAUSE[v] }))}
      />
      {saisie.type === "sans_course" ? (
        <p className="discret">Pour un genou ou une jambe qui fait mal. La muscu passe au haut du corps.</p>
      ) : null}
      <div className="duo" style={{ gap: 10 }}>
        <label className="champ">
          <span className="etiquette">Du</span>
          <input type="date" className="saisie" value={saisie.debut} min={aujourdhui} onChange={(e) => setSaisie({ ...saisie, debut: e.target.value })} />
        </label>
        <label className="champ">
          <span className="etiquette">Au</span>
          <input type="date" className="saisie" value={saisie.fin} min={saisie.debut} onChange={(e) => setSaisie({ ...saisie, fin: e.target.value })} />
        </label>
      </div>
      {erreur ? <p role="alert" className="erreur">La fin doit venir après le début.</p> : null}
      <div className="actions">
        <button type="submit" className="bouton">Ajouter</button>
        <button type="button" className="bouton bouton--second bouton--discret" onClick={() => setSaisie(null)}>Annuler</button>
      </div>
    </form>
  );
}
