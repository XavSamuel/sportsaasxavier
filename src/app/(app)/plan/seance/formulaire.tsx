"use client";

import Link from "next/link";
import { useActionState, useId, useState } from "react";
import { NOMS_SPORT, type CodeSport } from "@/domaines/entrainements/sports";
import { avecDenivele, avecDistance, type SaisiePrevue } from "@/domaines/plans/prevue";
import { enregistrerSeance } from "./actions";

const SPORTS = (Object.keys(NOMS_SPORT) as (CodeSport | "repos")[]).filter((s) => s !== "repos");

/** Ajout (sans `id`) ou modification d'une séance prévue. */
export function FormulaireSeance({
  id,
  depart,
  retour,
}: {
  id?: string;
  depart: SaisiePrevue;
  retour: string;
}) {
  const [etat, envoyer, enCours] = useActionState(enregistrerSeance, {});
  const [saisie, setSaisie] = useState(depart);
  const changer = (changement: Partial<SaisiePrevue>) => setSaisie((s) => ({ ...s, ...changement }));
  const champ = (nom: keyof SaisiePrevue) => ({
    name: nom,
    value: saisie[nom],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => changer({ [nom]: e.target.value }),
  });
  const erreurs = etat.erreurs ?? {};
  const idDetails = useId();
  const natation = saisie.sport === "natation";

  return (
    <form action={envoyer} className="pile pile--large" noValidate>
      {id ? <input type="hidden" name="seance" value={id} /> : null}
      <input type="hidden" name="sport" value={saisie.sport} />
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

      <Champ nom="Jour" type="date" erreur={erreurs.date} {...champ("date")} />
      <Champ nom="Nom (facultatif)" placeholder="Ex. : Sortie longue" maxLength={120} {...champ("titre")} />

      <div className="duo" style={{ gap: 10 }}>
        <Champ nom="Heures" inputMode="numeric" placeholder="1" erreur={erreurs.duree} {...champ("heures")} />
        <Champ nom="Minutes" inputMode="numeric" placeholder="30" {...champ("minutes")} />
      </div>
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
        <label htmlFor={idDetails} className="etiquette">Détails (facultatif)</label>
        <textarea
          id={idDetails}
          name="details"
          className="saisie saisie--longue"
          rows={4}
          maxLength={2000}
          placeholder={
            saisie.sport === "muscu"
              ? "Ex. : squat 4 × 6, fentes 3 × 10, gainage"
              : "Ex. : 15 min facile, 6 × 3 min en côte, 10 min facile"
          }
          value={saisie.details}
          onChange={(e) => changer({ details: e.target.value })}
        />
      </div>

      {etat.erreur ? <p role="alert" className="erreur">{etat.erreur}</p> : null}
      <div className="actions">
        <button type="submit" className="bouton" disabled={enCours}>
          {enCours ? "Enregistrement…" : id ? "Enregistrer" : "Ajouter au calendrier"}
        </button>
        {/* Next garde l'écran en mémoire : sans remise à zéro, il rouvrirait avec le brouillon. */}
        <Link href={retour} className="bouton bouton--second bouton--discret" onClick={() => setSaisie(depart)}>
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
