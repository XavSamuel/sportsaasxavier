"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Etapes } from "@/composants/base";
import {
  semainesDePreparation,
  validerObjectif,
  type ErreursObjectif,
  type Objectif,
  type SaisieObjectif,
} from "@/domaines/plans/objectif";
import { REGLAGES_DEPART } from "@/domaines/plans/reglages";
import { ajouterJours } from "@/lib/dates";
import { modifierParcours } from "../parcours";

const TYPES: { valeur: SaisieObjectif["type"]; nom: string; detail: string }[] = [
  { valeur: "trail_court", nom: "Trail court", detail: "moins de 30 km" },
  { valeur: "trail_long", nom: "Trail long", detail: "30 à 60 km" },
  { valeur: "ultra", nom: "Ultra", detail: "plus de 60 km" },
  { valeur: "route", nom: "Route", detail: "10 km, demi, marathon" },
];

export function FormulaireObjectif({ aujourdhui }: { aujourdhui: string }) {
  const router = useRouter();
  const [saisie, setSaisie] = useState<SaisieObjectif>({
    type: "trail_long",
    nom: "",
    distance: "",
    denivele: "",
    date: "",
  });
  const [erreurs, setErreurs] = useState<ErreursObjectif>({});
  const semaines = semainesDePreparation(aujourdhui, saisie.date);

  function changer(changement: Partial<SaisieObjectif>) {
    setSaisie((s) => ({ ...s, ...changement }));
    setErreurs((e) => {
      const reste = { ...e };
      for (const cle of Object.keys(changement)) delete reste[cle as keyof ErreursObjectif];
      return reste;
    });
  }

  function continuer(e: React.FormEvent) {
    e.preventDefault();
    const resultat = validerObjectif(saisie, aujourdhui);
    if ("erreurs" in resultat) {
      setErreurs(resultat.erreurs);
      return;
    }
    commencer(resultat.objectif);
  }

  const garderLaForme = () =>
    commencer({ type: "forme", nom: "", distanceKm: null, deniveleM: null, date: null });

  function commencer(objectif: Objectif) {
    modifierParcours({ brouillon: { objectif, origine: null }, reglages: REGLAGES_DEPART });
    router.push("/plan/objectif/questions");
  }

  return (
    <form className="ecran-corps ecran-corps--etroit" onSubmit={continuer} noValidate>
      <Etapes etape={1} />
      <fieldset>
        <legend className="lecteur-ecran">Type de course</legend>
        <div className="duo" style={{ gap: 10 }}>
          {TYPES.map((t) => (
            <label key={t.valeur} className="type-course">
              <input
                type="radio"
                name="type"
                className="lecteur-ecran"
                checked={saisie.type === t.valeur}
                onChange={() => changer({ type: t.valeur })}
              />
              <span>
                <strong>{t.nom}</strong>
                {t.detail}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Champ
        nom="Nom de la course"
        placeholder="Ex. : trail de ma région"
        value={saisie.nom}
        onChange={(e) => changer({ nom: e.target.value })}
      />
      <div className="duo" style={{ gap: 10 }}>
        <Champ
          nom="Distance (km)"
          inputMode="decimal"
          placeholder="Ex. : 42"
          erreur={erreurs.distance}
          value={saisie.distance}
          onChange={(e) => changer({ distance: e.target.value })}
        />
        <Champ
          nom="Dénivelé + (m)"
          inputMode="numeric"
          placeholder="Ex. : 1800"
          erreur={erreurs.denivele}
          value={saisie.denivele}
          onChange={(e) => changer({ denivele: e.target.value })}
        />
      </div>
      <Champ
        nom="Date"
        type="date"
        min={ajouterJours(aujourdhui, 1)}
        erreur={erreurs.date}
        value={saisie.date}
        onChange={(e) => changer({ date: e.target.value })}
      />

      {semaines !== null ? (
        <section className="carte carte--ligne" aria-live="polite">
          <span className="chiffre chiffre--l">{semaines}</span>
          <p>
            <strong>{semaines > 1 ? "semaines" : "semaine"}</strong> de préparation avant la course.
          </p>
        </section>
      ) : null}

      <div className="actions">
        <button type="submit" className="bouton">
          Continuer
        </button>
      </div>
      <button
        type="button"
        className="lien"
        style={{ justifyContent: "center", border: 0, background: "none", textDecorationLine: "underline" }}
        onClick={garderLaForme}
      >
        Pas de course : juste garder la forme
      </button>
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
      <label htmlFor={id} className="etiquette">
        {nom}
      </label>
      <input
        id={id}
        className="saisie"
        autoComplete="off"
        aria-invalid={erreur ? true : undefined}
        aria-describedby={erreur ? `${id}-erreur` : undefined}
        {...attributs}
      />
      {erreur ? (
        <p id={`${id}-erreur`} role="alert" className="erreur">
          {erreur}
        </p>
      ) : null}
    </div>
  );
}
