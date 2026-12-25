"use client";

import { useEffect, useState } from "react";
import { ActionAVenir } from "@/composants/controles";
import { IconeCoche } from "@/composants/icones";
import { Chrono } from "@/composants/objets";
import type { Exercice, Serie } from "@/domaines/entrainements/exemples";
import { minutesSecondes, nombre } from "@/lib/formats";

/** Compte à rebours calé sur l'heure de fin : il reste juste si l'écran se verrouille. */
function useRepos() {
  const [fin, setFin] = useState<number | null>(null);
  const [restantS, setRestantS] = useState(0);

  useEffect(() => {
    if (fin === null) return;
    const battre = () => {
      const s = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
      setRestantS(s);
      if (s === 0) setFin(null);
    };
    const minuterie = setInterval(battre, 250);
    return () => clearInterval(minuterie);
  }, [fin]);

  function ajouter(secondes: number) {
    setFin((f) => Math.max(f ?? 0, Date.now()) + secondes * 1000);
    setRestantS((s) => s + secondes);
  }
  function demarrer(secondes: number) {
    setFin(Date.now() + secondes * 1000);
    setRestantS(secondes);
  }
  return { restantS, enCours: fin !== null, ajouter, demarrer };
}

export function SaisieMuscu({
  exercicesPrevus,
  reposS,
}: {
  exercicesPrevus: Exercice[];
  reposS: number;
}) {
  const [exercices, setExercices] = useState(exercicesPrevus);
  const repos = useRepos();

  function modifierSerie(iExercice: number, iSerie: number, changement: Partial<Serie>) {
    setExercices((liste) =>
      liste.map((ex, i) =>
        i !== iExercice
          ? ex
          : { ...ex, series: ex.series.map((s, j) => (j === iSerie ? { ...s, ...changement } : s)) },
      ),
    );
  }

  /** La charge et les reps validées servent de départ à la série suivante. */
  function valider(iExercice: number, iSerie: number, serie: Serie) {
    modifierSerie(iExercice, iSerie, { ...serie, faite: true });
    const suivante = exercices[iExercice].series[iSerie + 1];
    if (suivante && !suivante.faite) {
      modifierSerie(iExercice, iSerie + 1, {
        chargeKg: serie.chargeKg,
        repetitions: serie.repetitions,
      });
    }
    repos.demarrer(reposS);
  }

  const faites = exercices.flatMap((e) => e.series).filter((s) => s.faite);
  const tonnage = faites.reduce((total, s) => total + s.chargeKg * s.repetitions, 0);
  const enCours = exercices.findIndex((e) => e.series.some((s) => !s.faite));

  return (
    <div className="ecran-corps ecran-corps--etroit">
      <section className="carte carte--marine carte--ligne repos" aria-label="Repos">
        <Chrono />
        <div className="chiffre-bloc">
          <span className="etiquette">Repos</span>
          <span className="chiffre chiffre--l" role="timer">
            {repos.enCours ? minutesSecondes(repos.restantS) : faites.length > 0 ? "Go !" : "Prêt"}
          </span>
        </div>
        <button type="button" className="bouton-repos" onClick={() => repos.ajouter(30)}>
          +30 s
        </button>
      </section>

      {exercices.map((exercice, i) => (
        <CarteExercice
          key={`${i}-${exercice.nom}`}
          exercice={exercice}
          ouvert={i === enCours}
          onValider={(j, serie) => valider(i, j, serie)}
          onAnnuler={(j) => modifierSerie(i, j, { faite: false })}
        />
      ))}

      <AjoutExercice
        onAjouter={(nom) =>
          setExercices((liste) => [
            ...liste,
            {
              nom,
              note: "Ajouté pendant la séance",
              series: Array.from({ length: 3 }, () => ({ chargeKg: 0, repetitions: 10, faite: false })),
            },
          ])
        }
      />

      <p className="discret">
        {faites.length} {faites.length > 1 ? "séries faites" : "série faite"} · {nombre(tonnage)} kg
        soulevés
      </p>
      <div className="actions">
        <ActionAVenir message="Pas encore branché : la séance sera enregistrée à l’étape Entraînements.">
          Terminer la séance
        </ActionAVenir>
      </div>
    </div>
  );
}

function CarteExercice({
  exercice,
  ouvert,
  onValider,
  onAnnuler,
}: {
  exercice: Exercice;
  ouvert: boolean;
  onValider: (iSerie: number, serie: Serie) => void;
  onAnnuler: (iSerie: number) => void;
}) {
  const { nom, note, series } = exercice;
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
        <span>Reps</span>
      </div>
      {series.map((serie, j) =>
        j === active ? (
          <SerieActive
            key={`${j}-${serie.chargeKg}-${serie.repetitions}`}
            numero={j + 1}
            serie={serie}
            onValider={(s) => onValider(j, s)}
          />
        ) : (
          <div key={j} className="serie">
            <span className="chiffre">{j + 1}</span>
            <span className="chiffre">
              {nombre(serie.chargeKg, 2)}
              <small> kg</small>
            </span>
            <span className="chiffre">
              {serie.repetitions}
              <small> reps</small>
            </span>
            {serie.faite ? (
              <button
                type="button"
                className="bouton-rond bouton-rond--fait"
                aria-label={`Série ${j + 1} faite. Annuler`}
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
    </section>
  );
}

function SerieActive({
  numero,
  serie,
  onValider,
}: {
  numero: number;
  serie: Serie;
  onValider: (serie: Serie) => void;
}) {
  const [charge, setCharge] = useState(String(serie.chargeKg).replace(".", ","));
  const [reps, setReps] = useState(String(serie.repetitions));
  const chargeKg = /^\d+([.,]\d+)?$/.test(charge) ? Number(charge.replace(",", ".")) : null;
  const repetitions = /^\d+$/.test(reps) ? Number(reps) : null;
  const valide = chargeKg !== null && repetitions !== null;

  return (
    <form
      className="serie serie--active"
      onSubmit={(e) => {
        e.preventDefault();
        if (valide) onValider({ chargeKg, repetitions, faite: true });
      }}
    >
      <span className="chiffre">{numero}</span>
      <label className="serie-saisie">
        <input
          inputMode="decimal"
          aria-label={`Charge de la série ${numero}, en kg`}
          aria-invalid={chargeKg === null}
          value={charge}
          onChange={(e) => setCharge(e.target.value)}
          onFocus={(e) => e.target.select()}
        />
        kg
      </label>
      <label className="serie-saisie">
        <input
          inputMode="numeric"
          aria-label={`Répétitions de la série ${numero}`}
          aria-invalid={repetitions === null}
          value={reps}
          onChange={(e) => setReps(e.target.value)}
          onFocus={(e) => e.target.select()}
        />
        reps
      </label>
      <button type="submit" className="bouton-rond" aria-label={`Valider la série ${numero}`} disabled={!valide}>
        <IconeCoche />
      </button>
    </form>
  );
}

function AjoutExercice({ onAjouter }: { onAjouter: (nom: string) => void }) {
  const [ouvert, setOuvert] = useState(false);
  const [nom, setNom] = useState("");

  if (!ouvert) {
    return (
      <button type="button" className="bouton bouton--fantome" onClick={() => setOuvert(true)}>
        + Ajouter un exercice
      </button>
    );
  }
  return (
    <form
      className="carte"
      onSubmit={(e) => {
        e.preventDefault();
        if (!nom.trim()) return;
        onAjouter(nom.trim());
        setNom("");
        setOuvert(false);
      }}
    >
      <label className="champ">
        <span className="question">Nom de l’exercice</span>
        <input className="saisie" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex. : mollets debout" autoFocus />
      </label>
      <div className="actions">
        <button type="submit" className="bouton">Ajouter</button>
        <button type="button" className="bouton bouton--second bouton--discret" onClick={() => setOuvert(false)}>Annuler</button>
      </div>
    </form>
  );
}
