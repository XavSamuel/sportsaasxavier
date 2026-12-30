"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { Segments } from "@/composants/controles";
import { IconeCoche } from "@/composants/icones";
import {
  MAX_EXERCICES, MAX_SERIES, clesExercices, lireCharge, lireQuantite, nouvelExercice, suggestions, tonnage,
  type Exercice, type ExerciceFait, type Mesure, type SeanceMuscu, type Serie,
} from "@/domaines/entrainements/muscu";
import { changerSerie, position } from "@/domaines/entrainements/muscu-en-cours";
import { nombre } from "@/lib/formats";

type Changer = (changer: (exercices: Exercice[]) => Exercice[]) => void;

/** Tous les exercices et leurs séries, à cocher et à corriger. */
export function ListeExercices({
  exercices,
  historique,
  onChange,
  onValider,
}: {
  exercices: Exercice[];
  historique: SeanceMuscu[];
  onChange: Changer;
  onValider: (exercice: number, serie: number, valeurs: Partial<Serie>) => void;
}) {
  const cles = clesExercices(exercices.map((e) => e.nom));
  const ouvert = position(exercices)?.exercice;
  const remplacer = (i: number, series: (avant: Serie[]) => Serie[]) =>
    onChange((liste) => liste.map((e, k) => (k === i ? { ...e, series: series(e.series) } : e)));
  return (
    <>
      {exercices.map((exercice, i) => (
        <CarteExercice
          key={cles[i]}
          exercice={exercice}
          ouvert={i === ouvert}
          onValider={(j, valeurs) => onValider(i, j, valeurs)}
          onAnnuler={(j) => onChange((liste) => changerSerie(liste, i, j, { faite: false }))}
          onAjouterSerie={() => remplacer(i, (s) => [...s, { ...s[s.length - 1], faite: false }])}
          onEnleverSerie={() => remplacer(i, (s) => s.slice(0, -1))}
          onEnlever={() => onChange((liste) => liste.filter((_, k) => k !== i))}
        />
      ))}
      {exercices.length < MAX_EXERCICES ? (
        <AjoutExercice
          historique={historique}
          dejaLa={exercices.map((e) => e.nom)}
          depart={exercices.length === 0}
          onAjouter={(nom, mesure) => onChange((liste) => [...liste, nouvelExercice(nom, mesure, historique)])}
        />
      ) : null}
    </>
  );
}

function CarteExercice({
  exercice,
  ouvert,
  onValider,
  onAnnuler,
  onAjouterSerie,
  onEnleverSerie,
  onEnlever,
}: {
  exercice: Exercice;
  ouvert: boolean;
  onValider: (iSerie: number, valeurs: Partial<Serie>) => void;
  onAnnuler: (iSerie: number) => void;
  onAjouterSerie: () => void;
  onEnleverSerie: () => void;
  onEnlever: () => void;
}) {
  const { nom, note, series, mesure } = exercice;
  const unite = mesure === "duree" ? "s" : "reps";
  const active = series.findIndex((s) => !s.faite);
  return (
    <section className={ouvert ? "carte carte--pleine carte--accent" : "carte carte--pleine"}>
      <div className="ligne">
        <div className="ligne-textes">
          <h2 style={{ font: "inherit", fontWeight: 800, fontSize: 16 }}>{nom}</h2>
          <p className="discret">{note}</p>
        </div>
        <span className="etiquette">
          {series.filter((s) => s.faite).length}/{series.length}
        </span>
      </div>
      <div className="serie serie--titres etiquette" aria-hidden="true">
        <span>N°</span>
        <span>Charge</span>
        <span>{mesure === "duree" ? "Durée" : "Reps"}</span>
      </div>
      {series.map((serie, j) =>
        j === active ? (
          <SerieActive
            key={`${j}-${serie.chargeKg}-${serie.quantite}`}
            numero={j + 1}
            serie={serie}
            unite={unite}
            onValider={(valeurs) => onValider(j, valeurs)}
          />
        ) : (
          <div key={j} className="serie">
            <span className="chiffre">{j + 1}</span>
            <span className="chiffre">
              {nombre(serie.chargeKg, 2)}
              <small> kg</small>
            </span>
            <span className="chiffre">
              {serie.quantite}
              <small> {unite}</small>
            </span>
            {serie.faite ? (
              <button
                type="button"
                className="bouton-rond bouton-rond--fait"
                aria-label={`Série ${j + 1} faite. Corriger`}
                onClick={() => onAnnuler(j)}
              >
                <IconeCoche />
              </button>
            ) : (
              <span className="rond rond--vide" aria-label="À faire" role="img" />
            )}
          </div>
        ),
      )}
      <div className="serie-gestes">
        <button type="button" disabled={series.length >= MAX_SERIES} onClick={onAjouterSerie}>+ Série</button>
        {/* La dernière série enlève l'exercice. Une série déjà faite ne part pas d'un coup de pouce. */}
        <button
          type="button"
          disabled={series.length === 1 || series[series.length - 1].faite}
          onClick={onEnleverSerie}
        >
          − Série
        </button>
        <button type="button" disabled={series.some((s) => s.faite)} onClick={onEnlever}>Enlever</button>
      </div>
    </section>
  );
}

function SerieActive({
  numero,
  serie,
  unite,
  onValider,
}: {
  numero: number;
  serie: Serie;
  unite: string;
  onValider: (valeurs: Partial<Serie>) => void;
}) {
  const [charge, setCharge] = useState(String(serie.chargeKg).replace(".", ","));
  const [quantite, setQuantite] = useState(String(serie.quantite));
  const lues = { chargeKg: lireCharge(charge), quantite: lireQuantite(quantite) };
  const valide = lues.chargeKg !== null && lues.quantite !== null;

  return (
    <form
      className="serie serie--active"
      onSubmit={(e) => {
        e.preventDefault();
        if (lues.chargeKg !== null && lues.quantite !== null) {
          onValider({ chargeKg: lues.chargeKg, quantite: lues.quantite });
        }
      }}
    >
      <span className="chiffre">{numero}</span>
      <label className="serie-saisie">
        <input
          inputMode="decimal"
          aria-label={`Charge de la série ${numero}, en kg`}
          aria-invalid={lues.chargeKg === null}
          value={charge}
          onChange={(e) => setCharge(e.target.value)}
          onFocus={(e) => e.target.select()}
        />
        kg
      </label>
      <label className="serie-saisie">
        <input
          inputMode="numeric"
          aria-label={`${unite === "s" ? "Secondes" : "Répétitions"} de la série ${numero}`}
          aria-invalid={lues.quantite === null}
          value={quantite}
          onChange={(e) => setQuantite(e.target.value)}
          onFocus={(e) => e.target.select()}
        />
        {unite}
      </label>
      <button type="submit" className="bouton-rond" aria-label={`Valider la série ${numero}`} disabled={!valide}>
        <IconeCoche />
      </button>
    </form>
  );
}

export function AjoutExercice({
  historique,
  dejaLa,
  depart,
  onAjouter,
}: {
  historique: SeanceMuscu[];
  dejaLa: string[];
  /** Séance vide : le choix est déjà ouvert. */
  depart: boolean;
  onAjouter: (nom: string, mesure: Mesure) => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [nom, setNom] = useState("");
  const [mesure, setMesure] = useState<Mesure>("reps");

  if (!ouvert && !depart) {
    return (
      <button type="button" className="bouton bouton--fantome" onClick={() => setOuvert(true)}>
        + Ajouter un exercice
      </button>
    );
  }
  function ajouter(n: string, m: Mesure) {
    onAjouter(n, m);
    setNom("");
    setOuvert(false);
  }
  function auClavier(e: KeyboardEvent) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (nom.trim()) ajouter(nom.trim(), mesure);
  }
  return (
    // Pas un <form> : ce bloc sert aussi dans le formulaire du calendrier.
    <div className="carte">
      <div className="puces">
        {suggestions(historique, dejaLa).map((s) => (
          <button key={s.nom} type="button" className="puce-choix" onClick={() => ajouter(s.nom, s.mesure)}>
            {s.nom}
          </button>
        ))}
      </div>
      <label className="champ">
        <span className="question">Un autre exercice</span>
        <input className="saisie" value={nom} maxLength={80} autoComplete="off" onChange={(e) => setNom(e.target.value)} onKeyDown={auClavier} placeholder="Ex. : mollets debout" />
      </label>
      <Segments
        legende="Je compte"
        options={[{ valeur: "reps", nom: "Des reps" }, { valeur: "duree", nom: "Des secondes" }]}
        valeur={mesure}
        onChange={setMesure}
      />
      <div className="actions">
        <button type="button" className="bouton bouton--second" disabled={!nom.trim()} onClick={() => ajouter(nom.trim(), mesure)}>Ajouter</button>
        {depart ? null : (
          <button type="button" className="bouton bouton--second bouton--discret" onClick={() => setOuvert(false)}>Annuler</button>
        )}
      </div>
    </div>
  );
}

export function NomSeance({ titre, onChange }: { titre: string; onChange: (titre: string) => void }) {
  const id = useId();
  return (
    <div className="champ">
      <label htmlFor={id} className="etiquette">Nom de la séance (facultatif)</label>
      <input id={id} className="saisie" value={titre} maxLength={120} autoComplete="off" placeholder="Ex. : Force jambes" onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function TotalSeance({ exercices }: { exercices: ExerciceFait[] }) {
  const n = exercices.reduce((t, e) => t + e.series.length, 0);
  return (
    <p className="discret">
      {n} {n > 1 ? "séries faites" : "série faite"} · {nombre(tonnage(exercices))} kg soulevés
    </p>
  );
}
