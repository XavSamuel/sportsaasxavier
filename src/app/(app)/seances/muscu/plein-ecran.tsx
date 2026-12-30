"use client";

import { useState } from "react";
import { IconeMoins, IconePlus } from "@/composants/icones";
import { momentExercice } from "@/composants/moments";
import { PleinEcran } from "@/composants/plein-ecran";
import { MAX_QUANTITE, type Exercice, type Serie } from "@/domaines/entrainements/muscu";
import { changerSerie, position, suivant, type MuscuEnCours } from "@/domaines/entrainements/muscu-en-cours";
import { minutesSecondes, nombre } from "@/lib/formats";
import { bipChange, preparerSon } from "@/lib/sons";
import { muscuEnCours } from "../en-cours";

const ouvrirListe = () => muscuEnCours.modifier((s) => ({ ...s, pleinEcran: false, effortFin: null }));

const decrire = (e: Exercice, s: Serie) =>
  [e.mesure === "duree" ? `${s.quantite} s` : `${s.quantite} reps`, s.chargeKg > 0 ? `${nombre(s.chargeKg, 2)} kg` : null]
    .filter(Boolean)
    .join(" · ");

export function MuscuPleinEcran({
  seance,
  heure,
  envoi,
  erreur,
  onTerminer,
}: {
  seance: MuscuEnCours;
  heure: number;
  envoi: boolean;
  erreur?: string;
  onTerminer: () => void;
}) {
  const [reglage, setReglage] = useState(false);
  const ou = position(seance.exercices);

  if (!ou) {
    return (
      <PleinEcran
        moment="fin"
        etiquette=""
        nom="Bravo !"
        fete
        temps={minutesSecondes((seance.derniereSerie - seance.debut) / 1000)}
        detail={erreur ? <span role="alert">{erreur}</span> : null}
        prochain=""
        onQuitter={ouvrirListe}
      >
        <button type="button" className="direct-bouton" disabled={envoi} aria-busy={envoi} onClick={onTerminer}>
          {envoi ? "Un instant…" : "Enregistrer"}
        </button>
      </PleinEcran>
    );
  }

  const exercice = seance.exercices[ou.exercice];
  const serie = exercice.series[ou.serie];
  const fin = seance.reposFin ?? seance.effortFin;
  const enRepos = seance.reposFin !== null;
  const auTemps = exercice.mesure === "duree";
  const aDemarrer = auTemps && fin === null;
  const suite = seance.exercices.slice(ou.exercice + 1).find((e) => e.series.some((s) => !s.faite));

  const regler = (cle: "chargeKg" | "quantite", ecart: number) =>
    muscuEnCours.modifier((s) => ({
      ...s,
      exercices: changerSerie(s.exercices, ou.exercice, ou.serie, {
        [cle]:
          cle === "chargeKg"
            ? Math.min(600, Math.max(0, serie.chargeKg + ecart))
            : Math.min(MAX_QUANTITE, Math.max(1, serie.quantite + ecart)),
      }),
    }));

  return (
    <PleinEcran
      moment={enRepos ? "recup" : momentExercice(ou.exercice)}
      etiquette={enRepos ? "" : `Série ${ou.serie + 1} / ${exercice.series.length}`}
      nom={enRepos ? "Récup" : exercice.nom}
      temps={fin ? minutesSecondes(Math.ceil((fin - heure) / 1000)) : auTemps ? minutesSecondes(serie.quantite) : String(serie.quantite)}
      unite={fin || auTemps ? undefined : "reps"}
      detail={
        reglage ? (
          <div className="direct-reglages">
            <Reglage nom="Charge" valeur={`${nombre(serie.chargeKg, 2)} kg`} onChange={(sens) => regler("chargeKg", sens * 2.5)} />
            <Reglage
              nom={auTemps ? "Durée" : "Reps"}
              valeur={auTemps ? `${serie.quantite} s` : String(serie.quantite)}
              onChange={(sens) => regler("quantite", sens * (auTemps ? 5 : 1))}
            />
            <button type="button" className="direct-lien" onClick={() => setReglage(false)}>OK</button>
          </div>
        ) : seance.effortFin ? null : (
          <button type="button" className="direct-lien" onClick={() => setReglage(true)}>
            {enRepos ? decrire(exercice, serie) : serie.chargeKg > 0 ? `${nombre(serie.chargeKg, 2)} kg` : "Ajuster"}
            <span className="lecteur-ecran"> Ajuster cette série</span>
          </button>
        )
      }
      prochain={
        enRepos
          ? `Prochain : ${exercice.nom}, série ${ou.serie + 1} / ${exercice.series.length}`
          : suite ? `Prochain exercice : ${suite.nom}` : "Dernier exercice"
      }
      onQuitter={ouvrirListe}
    >
      <button
        type="button"
        className="direct-bouton"
        onClick={() => {
          preparerSon();
          if (enRepos || aDemarrer) bipChange();
          setReglage(false);
          muscuEnCours.modifier((s) => suivant(s, Date.now()));
        }}
      >
        {aDemarrer ? "Démarrer" : "Suivant"}
      </button>
    </PleinEcran>
  );
}

function Reglage({ nom, valeur, onChange }: { nom: string; valeur: string; onChange: (sens: 1 | -1) => void }) {
  return (
    <div className="direct-reglage">
      <button type="button" className="direct-rond" aria-label={`${nom} : moins`} onClick={() => onChange(-1)}><IconeMoins /></button>
      <output aria-label={nom}>{valeur}</output>
      <button type="button" className="direct-rond" aria-label={`${nom} : plus`} onClick={() => onChange(1)}><IconePlus /></button>
    </div>
  );
}
