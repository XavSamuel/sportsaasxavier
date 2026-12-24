"use client";

import { useId, useState, type ReactNode } from "react";

/** Choix unique : de vrais boutons radio, dessinés en segments ou en puces. */
export function Segments<V extends string>({
  legende,
  options,
  valeur,
  onChange,
  legendeCachee = false,
}: {
  legende: string;
  options: { valeur: V; nom: string }[];
  valeur: V | null;
  onChange: (valeur: V) => void;
  legendeCachee?: boolean;
}) {
  const nom = useId();
  return (
    <fieldset className="champ">
      <legend className={legendeCachee ? "lecteur-ecran" : "question"}>{legende}</legend>
      <div className="segments">
        {options.map((o) => (
          <label key={o.valeur} className="segment">
            <input
              type="radio"
              className="lecteur-ecran"
              name={nom}
              checked={valeur === o.valeur}
              onChange={() => onChange(o.valeur)}
            />
            <span>{o.nom}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Interrupteur({
  nom,
  detail,
  actif,
  onChange,
}: {
  nom: string;
  detail: string;
  actif: boolean;
  onChange: (actif: boolean) => void;
}) {
  return (
    <label className="interrupteur">
      <span className="interrupteur-textes">
        <span className="question">{nom}</span>
        <span className="discret">{detail}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        className="lecteur-ecran"
        checked={actif}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span aria-hidden="true" className="interrupteur-piste" />
    </label>
  );
}

export function Curseur({
  nom,
  min,
  max,
  valeur,
  onChange,
}: {
  nom: string;
  /** Mots aux deux bouts : « Prudent », « Ambitieux ». */
  min: string;
  max: string;
  valeur: number;
  onChange: (valeur: number) => void;
}) {
  const id = useId();
  return (
    <div className="champ">
      <label htmlFor={id} className="question">
        {nom}
      </label>
      <input
        id={id}
        type="range"
        className="curseur"
        min={0}
        max={100}
        step={5}
        value={valeur}
        aria-valuetext={`${valeur} sur 100, de ${min} à ${max}`}
        style={{ "--part": `${valeur}%` } as React.CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <div className="curseur-bornes discret" aria-hidden="true">
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  );
}

/**
 * Bouton d'une action pas encore branchée : il dit ce qui manque au lieu de
 * faire semblant. À remplacer par la vraie action à l'étape concernée.
 */
export function ActionAVenir({
  children,
  message,
  className = "bouton",
  etiquette,
}: {
  children: ReactNode;
  message: string;
  className?: string;
  etiquette?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <button type="button" className={className} aria-label={etiquette} onClick={() => setVisible(true)}>
        {children}
      </button>
      <p role="status" className={visible ? "note" : "note note--vide"}>
        {visible ? message : null}
      </p>
    </>
  );
}
