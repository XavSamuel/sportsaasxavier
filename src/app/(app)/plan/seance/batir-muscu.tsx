"use client";

import { AjoutExercice } from "@/app/(app)/seances/muscu/liste";
import { Segments } from "@/composants/controles";
import { IconeCroix } from "@/composants/icones";
import {
  MAX_EXERCICES, MAX_SERIES, clesExercices, lireCharge, lireQuantite, nouvelExercice, type ExerciceFait, type SeanceMuscu,
} from "@/domaines/entrainements/muscu";
import type { Programme } from "@/domaines/plans/programme";
import { minutesSecondes } from "@/lib/formats";

/** Un exercice dans le formulaire : du texte, tant qu'on écrit. */
type Ligne = { depart: ExerciceFait; series: string; quantite: string; charge: string };
export type SaisieExercices = { reposS: number; lignes: Ligne[] };

const REPOS = [30, 60, 90, 120, 180];

const versTexte = (depart: ExerciceFait) => ({
  series: String(depart.series.length),
  quantite: String(depart.series[0].quantite),
  charge: depart.series[0].chargeKg > 0 ? String(depart.series[0].chargeKg).replace(".", ",") : "",
});
const versLigne = ({ nom, mesure, series }: ExerciceFait): Ligne => {
  const depart = { nom, mesure, series: series.map(({ chargeKg, quantite }) => ({ chargeKg, quantite })) };
  return { depart, ...versTexte(depart) };
};

export const saisieExercices = (exercices: ExerciceFait[], reposS: number): SaisieExercices => ({
  reposS,
  lignes: exercices.map(versLigne),
});

const lireSeries = (texte: string) => {
  const n = lireQuantite(texte);
  return n !== null && n <= MAX_SERIES ? n : null;
};
const lireKg = (texte: string) => (texte.trim() ? lireCharge(texte) : 0);

/** Null sans exercice. Un chiffre illisible reste illisible : le serveur refuse et l'écran le montre. */
export function versProgramme({ reposS, lignes }: SaisieExercices): Programme | null {
  if (lignes.length === 0) return null;
  return {
    genre: "muscu",
    reposS,
    exercices: lignes.map((l) => {
      const avant = versTexte(l.depart);
      // Pas touché : on garde les paliers d'une pyramide.
      if (l.series === avant.series && l.quantite === avant.quantite && l.charge === avant.charge) return l.depart;
      const serie = { chargeKg: lireKg(l.charge) ?? -1, quantite: lireQuantite(l.quantite) ?? 0 };
      return { ...l.depart, series: Array.from({ length: lireSeries(l.series) ?? 0 }, () => serie) };
    }),
  };
}

/** Bâtit une séance de muscu : exercices, séries, charges et récup. */
export function BatirMuscu({
  saisie,
  historique,
  onChange,
  onReprendre,
}: {
  saisie: SaisieExercices;
  historique: SeanceMuscu[];
  onChange: (saisie: SaisieExercices) => void;
  /** Repart d'une séance déjà faite. */
  onReprendre: (seance: SeanceMuscu) => void;
}) {
  const { lignes, reposS } = saisie;
  const cles = clesExercices(lignes.map((l) => l.depart.nom));
  const vus = new Set<string>();
  const passees = historique.filter((s) => !vus.has(s.titre) && vus.add(s.titre)).slice(0, 4);
  const changer = (i: number, changement: Partial<Ligne>) =>
    onChange({ ...saisie, lignes: lignes.map((l, k) => (k === i ? { ...l, ...changement } : l)) });

  return (
    <section className="pile pile--large" aria-label="Exercices">
      {lignes.length === 0 && passees.length > 0 ? (
        <div className="champ">
          <span className="etiquette">Repartir d’une séance</span>
          <div className="puces">
            {passees.map((s) => (
              <button key={s.id} type="button" className="puce-choix" onClick={() => onReprendre(s)}>{s.titre}</button>
            ))}
          </div>
        </div>
      ) : null}
      {lignes.map((l, i) => (
        <fieldset key={cles[i]} className="carte batir-exercice">
          <legend className="lecteur-ecran">{l.depart.nom}</legend>
          <div className="rangee">
            <strong>{l.depart.nom}</strong>
            <button
              type="button"
              className="bouton-carre"
              aria-label={`Enlever ${l.depart.nom}`}
              onClick={() => onChange({ ...saisie, lignes: lignes.filter((_, k) => k !== i) })}
            >
              <IconeCroix />
            </button>
          </div>
          <div className="batir-chiffres">
            <Nombre nom="Séries" valeur={l.series} valide={lireSeries(l.series) !== null} onChange={(series) => changer(i, { series })} />
            <Nombre
              nom={l.depart.mesure === "duree" ? "Secondes" : "Reps"}
              valeur={l.quantite}
              valide={lireQuantite(l.quantite) !== null}
              onChange={(quantite) => changer(i, { quantite })}
            />
            <Nombre nom="Kg" decimal placeholder="0" valeur={l.charge} valide={lireKg(l.charge) !== null} onChange={(charge) => changer(i, { charge })} />
          </div>
        </fieldset>
      ))}
      {lignes.length < MAX_EXERCICES ? (
        <AjoutExercice
          historique={historique}
          dejaLa={lignes.map((l) => l.depart.nom)}
          depart={lignes.length === 0}
          onAjouter={(nom, mesure) =>
            onChange({ ...saisie, lignes: [...lignes, versLigne(nouvelExercice(nom, mesure, historique))] })
          }
        />
      ) : null}
      {lignes.length > 0 ? (
        <Segments
          legende="Récup entre les séries"
          options={[...new Set([...REPOS, reposS])].sort((a, b) => a - b).map((s) => ({ valeur: String(s), nom: minutesSecondes(s) }))}
          valeur={String(reposS)}
          onChange={(s) => onChange({ ...saisie, reposS: Number(s) })}
        />
      ) : null}
    </section>
  );
}

function Nombre({
  nom,
  valeur,
  valide,
  decimal = false,
  placeholder,
  onChange,
}: {
  nom: string;
  valeur: string;
  valide: boolean;
  decimal?: boolean;
  placeholder?: string;
  onChange: (valeur: string) => void;
}) {
  return (
    <label className="champ">
      <span className="etiquette">{nom}</span>
      <input
        className="saisie"
        inputMode={decimal ? "decimal" : "numeric"}
        autoComplete="off"
        placeholder={placeholder}
        aria-invalid={!valide}
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
        onFocus={(e) => e.target.select()}
      />
    </label>
  );
}
