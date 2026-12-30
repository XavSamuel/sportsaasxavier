"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Exercice, SeanceMuscu } from "@/domaines/entrainements/muscu";
import { changerSerie, seriesFaites } from "@/domaines/entrainements/muscu-en-cours";
import { enregistrerMuscu } from "../../actions";
import { ListeExercices, NomSeance, TotalSeance } from "../../muscu/liste";

/** Note après coup les séries d'une séance, ou les corrige. */
export function CorrigerSeries({
  id,
  titre: titreDepart,
  exercices: depart,
  historique,
}: {
  id: string;
  titre: string;
  exercices: Exercice[];
  historique: SeanceMuscu[];
}) {
  const [exercices, setExercices] = useState(depart);
  const [titre, setTitre] = useState(titreDepart);
  const [erreur, setErreur] = useState<string>();
  const [envoi, demarrerEnvoi] = useTransition();
  const routeur = useRouter();
  const faites = seriesFaites(exercices);
  const resteAFaire = exercices.some((e) => e.series.some((s) => !s.faite));

  function enregistrer() {
    setErreur(undefined);
    demarrerEnvoi(async () => {
      try {
        const resultat = await enregistrerMuscu(
          { cle: crypto.randomUUID(), titre, debut: new Date().toISOString(), dureeS: 0, exercices: faites },
          id,
        );
        if ("erreur" in resultat) return setErreur(resultat.erreur);
        routeur.replace(`/seances/${id}`);
        routeur.refresh();
      } catch {
        setErreur("Pas de réseau. Réessaie dans un instant.");
      }
    });
  }

  return (
    <div className="ecran-corps ecran-corps--etroit">
      {resteAFaire ? (
        <button
          type="button"
          className="bouton bouton--second"
          onClick={() =>
            setExercices((liste) => liste.map((e) => ({ ...e, series: e.series.map((s) => ({ ...s, faite: true })) })))
          }
        >
          Tout cocher
        </button>
      ) : null}
      <ListeExercices
        exercices={exercices}
        historique={historique}
        onChange={setExercices}
        onValider={(i, j, valeurs) => setExercices((liste) => changerSerie(liste, i, j, { ...valeurs, faite: true }))}
      />
      <NomSeance titre={titre} onChange={setTitre} />
      <TotalSeance exercices={faites} />
      {erreur ? <p role="alert" className="erreur">{erreur}</p> : null}
      <div className="actions">
        <button type="button" className="bouton" disabled={envoi || faites.length === 0} aria-busy={envoi} onClick={enregistrer}>
          {envoi ? "Enregistrement…" : "Enregistrer"}
        </button>
        <Link
          href={`/seances/${id}`}
          className="bouton bouton--second bouton--discret"
          onClick={() => {
            setExercices(depart);
            setTitre(titreDepart);
          }}
        >
          Annuler
        </Link>
      </div>
    </div>
  );
}
