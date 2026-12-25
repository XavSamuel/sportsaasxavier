"use client";

import Link from "next/link";
import { useState } from "react";
import { Curseur, Segments } from "@/composants/controles";
import { AJUSTEMENTS_DEPART, modifierParcours, type Ajustements } from "../../parcours";
import { AvecBrouillon } from "../avec-brouillon";

const SUGGESTIONS = ["Vacances", "Course de préparation"];

export function Ajuster() {
  return (
    <AvecBrouillon>
      {({ ajustements }) => <Formulaire ajustements={ajustements} />}
    </AvecBrouillon>
  );
}

function Formulaire({ ajustements: a }: { ajustements: Ajustements }) {
  const [saisie, setSaisie] = useState<string | null>(null);
  const changer = (changement: Partial<Ajustements>) =>
    modifierParcours({ ajustements: { ...a, ...changement } });
  const basculer = (contrainte: string) =>
    changer({
      contraintes: a.contraintes.includes(contrainte)
        ? a.contraintes.filter((c) => c !== contrainte)
        : [...a.contraintes, contrainte],
    });
  const puces = [...new Set([...SUGGESTIONS, ...a.contraintes])];
  const changements = decrire(a);

  return (
    <div className="ecran-corps ecran-corps--etroit">
      <section className="carte" style={{ gap: 20 }}>
        <Curseur
          nom="Intensité générale"
          min="Prudent"
          max="Ambitieux"
          valeur={a.intensite}
          onChange={(intensite) => changer({ intensite })}
        />
        <Curseur
          nom="Volume de départ"
          min="Plus bas"
          max="Plus haut"
          valeur={a.volume}
          onChange={(volume) => changer({ volume })}
        />
        <Segments
          legende="Pic de la sortie longue"
          valeur={a.picLongueKm}
          onChange={(picLongueKm) => changer({ picLongueKm })}
          options={(["28", "32", "35"] as const).map((v) => ({ valeur: v, nom: `${v} km` }))}
        />
      </section>

      <section className="carte">
        <h2 className="question">
          Une contrainte à ajouter ?
        </h2>
        <div className="puces">
          {puces.map((c) => (
            <button
              key={c}
              type="button"
              className="puce-choix"
              aria-pressed={a.contraintes.includes(c)}
              onClick={() => basculer(c)}
            >
              {c}
            </button>
          ))}
          {saisie === null ? (
            <button type="button" className="puce-choix puce-choix--ajout" onClick={() => setSaisie("")}>
              + Autre
            </button>
          ) : null}
        </div>
        {saisie !== null ? (
          <form
            className="champ"
            onSubmit={(e) => {
              e.preventDefault();
              const texte = saisie.trim();
              if (texte && !a.contraintes.includes(texte)) basculer(texte);
              setSaisie(null);
            }}
          >
            <label className="champ">
              <span className="etiquette">Ta contrainte</span>
              <input
                className="saisie"
                autoFocus
                maxLength={60}
                placeholder="Ex. : vacances du 3 au 10 juillet"
                value={saisie}
                onChange={(e) => setSaisie(e.target.value)}
              />
            </label>
            <div className="actions">
              <button type="submit" className="bouton bouton--second">
                Ajouter
              </button>
            </div>
          </form>
        ) : null}
      </section>

      <section className="carte carte--bleu" aria-live="polite" style={{ gap: 6 }}>
        <h2 className="titre-section">Ce qui change</h2>
        <p>{changements.length > 0 ? changements.join(" · ") : "Rien pour l’instant : bouge un réglage."}</p>
      </section>

      <div className="actions">
        <Link href="/plan/objectif/propose" className="bouton">
          Mettre à jour le plan
        </Link>
      </div>
    </div>
  );
}

/** Résumé des réglages qui diffèrent du plan proposé au départ. */
function decrire(a: Ajustements): string[] {
  const d = AJUSTEMENTS_DEPART;
  const lignes: string[] = [];
  if (a.intensite !== d.intensite) {
    lignes.push(a.intensite < d.intensite ? "Plan plus prudent" : "Plan plus ambitieux");
  }
  if (a.volume !== d.volume) {
    lignes.push(a.volume < d.volume ? "Départ plus doux" : "Départ plus chargé");
  }
  if (a.picLongueKm !== d.picLongueKm) lignes.push(`Sortie longue jusqu’à ${a.picLongueKm} km`);
  return [...lignes, ...a.contraintes];
}
