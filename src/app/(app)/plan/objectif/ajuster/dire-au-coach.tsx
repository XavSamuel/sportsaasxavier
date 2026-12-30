"use client";

import { useState, useTransition } from "react";
import type { Objectif } from "@/domaines/plans/objectif";
import type { Reglages } from "@/domaines/plans/reglages";
import { modifierParcours } from "../../parcours";
import { dire } from "../actions";

type Echange = { de: "xavier" | "app"; texte: string };
type Etat = { reponse?: string; question?: { texte: string; choix: string[] } | null; erreur?: string };

/** Demande en mots libres, traduite en réglages par l'IA. */
export function DireAuCoach({
  ia,
  objectif,
  reglages,
}: {
  ia: boolean;
  objectif: Objectif;
  reglages: Reglages;
}) {
  const [texte, setTexte] = useState("");
  const [echanges, setEchanges] = useState<Echange[]>([]);
  const [etat, setEtat] = useState<Etat>({});
  const [avant, setAvant] = useState<Reglages | null>(null);
  const [enCours, lancer] = useTransition();

  // Tant que la clé n'est pas dans Vercel, les boutons font le travail.
  if (!ia) return null;

  function envoyer(phrase: string) {
    const propre = phrase.trim();
    if (!propre || enCours) return;
    lancer(async () => {
      let r: Awaited<ReturnType<typeof dire>>;
      try {
        r = await dire({ objectif, reglages, texte: propre, echanges });
      } catch {
        r = { erreur: "L’IA ne répond pas. Réessaie dans un instant." };
      }
      if ("erreur" in r) {
        setEtat({ erreur: r.erreur });
        return;
      }
      setAvant(reglages);
      modifierParcours({ reglages: r.reglages });
      setEtat({ reponse: r.reponse, question: r.question });
      const app = [r.reponse, r.question?.texte].filter(Boolean).join(" ").slice(0, 500);
      setEchanges(
        [...echanges, { de: "xavier" as const, texte: propre }, { de: "app" as const, texte: app }].slice(-6),
      );
      setTexte("");
    });
  }

  return (
    <section className="carte">
      <form
        className="champ"
        onSubmit={(e) => {
          e.preventDefault();
          envoyer(texte);
        }}
      >
        <label className="champ">
          <span className="question">Dis-moi ce qui ne va pas</span>
          <textarea
            className="saisie saisie--longue"
            rows={2}
            maxLength={500}
            placeholder="Ex. : je veux nager le mardi"
            value={texte}
            disabled={enCours}
            onChange={(e) => setTexte(e.target.value)}
          />
        </label>
        <div className="actions">
          <button type="submit" className="bouton" disabled={enCours || !texte.trim()} aria-busy={enCours}>
            {enCours ? "Je réfléchis…" : "Envoyer"}
          </button>
        </div>
      </form>
      <div role="status" className="pile">
        {etat.erreur ? <p className="erreur">{etat.erreur}</p> : null}
        {etat.reponse ? <p><strong>{etat.reponse}</strong></p> : null}
        {etat.question ? (
          <>
            <p className="question">{etat.question.texte}</p>
            <div className="puces">
              {etat.question.choix.map((c) => (
                <button key={c} type="button" className="puce-choix" disabled={enCours} aria-busy={enCours} onClick={() => envoyer(c)}>
                  {c}
                </button>
              ))}
            </div>
          </>
        ) : null}
        {avant && etat.reponse ? (
          <button
            type="button"
            className="lien"
            style={{ border: 0, background: "none", textDecorationLine: "underline", alignSelf: "flex-start" }}
            onClick={() => {
              modifierParcours({ reglages: avant });
              setAvant(null);
              setEtat({});
            }}
          >
            Annuler ce changement
          </button>
        ) : null}
      </div>
    </section>
  );
}
