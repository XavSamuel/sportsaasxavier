"use client";

import Link from "next/link";
import { useActionState, useId, useState } from "react";
import { NOMS_SPORT, type CodeSport } from "@/domaines/entrainements/sports";
import { INTERVALLES_DEPART } from "@/domaines/entrainements/intervalles";
import type { SeanceMuscu } from "@/domaines/entrainements/muscu";
import { Interrupteur, Segments } from "@/composants/controles";
import { avecDenivele, avecDistance, type SaisiePrevue } from "@/domaines/plans/prevue";
import { REPOS_DEPART, sportIntervalles, type Programme } from "@/domaines/plans/programme";
import { protegerEnvoi } from "@/lib/reseau";
import { enregistrerDansBibliotheque } from "../../seances/bibliotheque/actions";
import { enregistrerSeance } from "./actions";
import { BatirIntervalles } from "./batir-intervalles";
import { BatirMuscu, saisieExercices, versProgramme } from "./batir-muscu";

const SPORTS = (Object.keys(NOMS_SPORT) as (CodeSport | "repos")[]).filter((s) => s !== "repos");

const ENVOIS = {
  calendrier: protegerEnvoi(enregistrerSeance),
  bibliotheque: protegerEnvoi(enregistrerDansBibliotheque),
};

/**
 * Ajout (sans `id`) ou modification d'une séance : du calendrier, ou de la
 * bibliothèque (sans jour). `garder` propose de la mettre aussi dans la bibliothèque.
 */
export function FormulaireSeance({
  id,
  depart,
  historique,
  retour,
  pour = "calendrier",
  garder = false,
}: {
  id?: string;
  depart: SaisiePrevue;
  historique: SeanceMuscu[];
  retour: string;
  pour?: keyof typeof ENVOIS;
  garder?: boolean;
}) {
  const [etat, envoyer, enCours] = useActionState(ENVOIS[pour], {});
  const [gardee, setGardee] = useState(false);
  const [saisie, setSaisie] = useState(depart);
  const muscuDepart = () =>
    depart.programme?.genre === "muscu"
      ? saisieExercices(depart.programme.exercices, depart.programme.reposS)
      : saisieExercices([], REPOS_DEPART);
  const [muscu, setMuscu] = useState(muscuDepart);
  const reglagesDepart = depart.programme?.genre === "intervalles" ? depart.programme.reglages : null;
  const [intervalles, setIntervalles] = useState(reglagesDepart);
  const changer = (changement: Partial<SaisiePrevue>) => setSaisie((s) => ({ ...s, ...changement }));
  const champ = (nom: Exclude<keyof SaisiePrevue, "programme">) => ({
    name: nom,
    value: saisie[nom],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => changer({ [nom]: e.target.value }),
  });
  const erreurs = etat.erreurs ?? {};
  const idDetails = useId();
  const natation = saisie.sport === "natation";
  const programme: Programme | null =
    saisie.sport === "muscu"
      ? versProgramme(muscu)
      : intervalles && sportIntervalles(saisie.sport)
        ? { genre: "intervalles", reglages: intervalles }
        : null;

  return (
    <form action={envoyer} className="pile pile--large" noValidate>
      {id ? <input type="hidden" name="seance" value={id} /> : null}
      <input type="hidden" name="sport" value={saisie.sport} />
      <input type="hidden" name="programme" value={programme ? JSON.stringify(programme) : ""} />
      <fieldset className="champ">
        <legend className="etiquette">Sport</legend>
        <div className="puces">
          {SPORTS.map((s) => (
            <button
              key={s}
              type="button"
              className="puce-choix"
              aria-pressed={saisie.sport === s}
              onClick={() => changer({ sport: s })}
            >
              {NOMS_SPORT[s]}
            </button>
          ))}
        </div>
        {erreurs.sport ? <p role="alert" className="erreur">{erreurs.sport}</p> : null}
      </fieldset>

      {pour === "calendrier" ? <Champ nom="Jour" type="date" erreur={erreurs.date} {...champ("date")} /> : null}
      <Champ nom="Nom (facultatif)" placeholder="Ex. : Sortie longue" maxLength={120} {...champ("titre")} />

      {saisie.sport === "muscu" ? (
        <BatirMuscu
          saisie={muscu}
          historique={historique}
          onChange={setMuscu}
          onReprendre={(s) => {
            setMuscu(saisieExercices(s.exercices, muscu.reposS));
            if (!saisie.titre) changer({ titre: s.titre });
          }}
        />
      ) : null}
      {sportIntervalles(saisie.sport) ? (
        <Segments
          legende="Sorte de séance"
          options={[{ valeur: "continue", nom: "En continu" }, { valeur: "intervalles", nom: "Intervalles" }]}
          valeur={intervalles ? "intervalles" : "continue"}
          onChange={(v) => setIntervalles(v === "intervalles" ? (reglagesDepart ?? INTERVALLES_DEPART) : null)}
        />
      ) : null}
      {programme?.genre === "intervalles" ? (
        <BatirIntervalles reglages={programme.reglages} onChange={setIntervalles} />
      ) : null}
      {erreurs.programme ? <p role="alert" className="erreur">{erreurs.programme}</p> : null}

      {programme?.genre === "intervalles" && programme.reglages.effortS > 0 ? null : (
      <div className="duo" style={{ gap: 10 }}>
        <Champ nom="Heures" inputMode="numeric" placeholder="1" erreur={erreurs.duree} {...champ("heures")} />
        <Champ nom="Minutes" inputMode="numeric" placeholder="30" {...champ("minutes")} />
      </div>
      )}
      {avecDistance(saisie.sport) ? (
        <div className="duo" style={{ gap: 10 }}>
          <Champ
            nom={natation ? "Distance (m)" : "Distance (km)"}
            inputMode="decimal"
            placeholder={natation ? "1500" : "12,5"}
            erreur={erreurs.distance}
            {...champ("distance")}
          />
          {avecDenivele(saisie.sport) ? (
            <Champ nom="Dénivelé + (m)" inputMode="numeric" placeholder="650" erreur={erreurs.denivele} {...champ("denivele")} />
          ) : null}
        </div>
      ) : null}

      <div className="champ">
        <label htmlFor={idDetails} className="etiquette">Notes (facultatif)</label>
        <textarea
          id={idDetails}
          name="details"
          className="saisie saisie--longue"
          rows={4}
          maxLength={2000}
          placeholder="Ex. : reste à l’aise, bois avant de partir"
          value={saisie.details}
          onChange={(e) => changer({ details: e.target.value })}
        />
      </div>

      {garder ? (
        <>
          <input type="hidden" name="garder" value={gardee ? "oui" : ""} />
          <Interrupteur
            nom="Garder dans ma bibliothèque"
            detail="Pour la reprendre un autre jour"
            actif={gardee}
            onChange={setGardee}
          />
        </>
      ) : null}
      {etat.erreur ? <p role="alert" className="erreur">{etat.erreur}</p> : null}
      <div className="actions">
        <button type="submit" className="bouton" disabled={enCours} aria-busy={enCours}>
          {enCours ? "Enregistrement…" : id || pour === "bibliotheque" ? "Enregistrer" : "Ajouter au calendrier"}
        </button>
        {/* Next garde l'écran en mémoire : sans remise à zéro, il rouvrirait avec le brouillon. */}
        <Link href={retour} className="bouton bouton--second bouton--discret" onClick={() => {
            setSaisie(depart);
            setMuscu(muscuDepart());
            setIntervalles(reglagesDepart);
            setGardee(false);
          }}>
          Annuler
        </Link>
      </div>
    </form>
  );
}

function Champ({
  nom,
  erreur,
  ...attributs
}: { nom: string; erreur?: string } & React.ComponentProps<"input">) {
  const id = useId();
  return (
    <div className="champ">
      <label htmlFor={id} className="etiquette">{nom}</label>
      <input
        id={id}
        className="saisie"
        autoComplete="off"
        aria-invalid={erreur ? true : undefined}
        aria-describedby={erreur ? `${id}-erreur` : undefined}
        {...attributs}
      />
      {erreur ? <p id={`${id}-erreur`} role="alert" className="erreur">{erreur}</p> : null}
    </div>
  );
}
