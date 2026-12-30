"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Kettlebell } from "@/composants/objets";
import { phaseDe, type Phase } from "@/domaines/plans/generer";
import { NOMS_OBJECTIF } from "@/domaines/plans/objectif";
import type { PlanActif } from "@/domaines/plans/plans";
import { dateCourte, lundiDe, semainesEntre } from "@/lib/dates";
import { pourcentage } from "@/lib/formats";
import { SANS_RESEAU, siPanne } from "@/lib/reseau";
import { retirerPlan } from "./objectif/actions";
import { modifierParcours } from "./parcours";

const PHASES: { code: Phase; nom: string }[] = [
  { code: "base", nom: "Base" },
  { code: "developpement", nom: "Développement" },
  { code: "affutage", nom: "Affûtage" },
];
const BOUTON_LIEN = { border: 0, background: "none", textDecorationLine: "underline" } as const;

/** Plan en cours avec sa progression, ou invitation à ajouter un objectif. */
export function CartePlan({ aujourdhui, plan }: { aujourdhui: string; plan: PlanActif | null }) {
  const router = useRouter();
  const [demande, setDemande] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, lancer] = useTransition();

  if (!plan) {
    return (
      <div className="pile">
        <section className="carte carte--ligne">
          <Kettlebell />
          <div>
            <h2 style={{ fontSize: 22 }}>Pas encore d’objectif</h2>
            <p>Une course, ou garder la forme : je remplis ton calendrier.</p>
          </div>
        </section>
        <div className="actions">
          <Link href="/plan/objectif" className="bouton bouton--second">
            Ajouter un objectif
          </Link>
        </div>
      </div>
    );
  }

  const { objectif, reglages, origine, fin } = plan;
  const fini = fin < aujourdhui;
  const sansCourse = objectif.date === null;

  function ajuster() {
    // Un plan terminé repart à neuf, avec les mêmes réglages.
    modifierParcours({
      brouillon: { objectif, origine: fini ? null : origine, depart: reglages },
      reglages,
    });
    router.push("/plan/objectif/ajuster");
  }
  function retirer() {
    lancer(async () => {
      const r = await siPanne(retirerPlan(), { erreur: SANS_RESEAU });
      setErreur(r.erreur ?? null);
      if (!r.erreur) setDemande(false);
    });
  }

  return (
    <section className="carte">
      <div className="rangee">
        <span className="etiquette">Objectif</span>
        <span className="etiquette">{compteARebours(aujourdhui, fin, sansCourse)}</span>
      </div>
      <h2>{objectif.nom || NOMS_OBJECTIF[objectif.type]}</h2>
      <Progression
        part={partEcoulee(origine, fin, aujourdhui)}
        phase={sansCourse || fini ? null : phaseDe(objectif, origine, lundiDe(aujourdhui))}
        sansCourse={sansCourse}
      />
      {demande ? (
        <>
          <p role="status"><strong>Enlever du calendrier les séances à venir du plan ?</strong></p>
          <div className="actions">
            <button type="button" className="bouton" onClick={retirer} disabled={enCours} aria-busy={enCours}>
              {enCours ? "Un instant…" : "Oui, retirer"}
            </button>
            <button type="button" className="bouton bouton--second bouton--discret" onClick={() => setDemande(false)}>
              Garder
            </button>
          </div>
          {erreur ? <p role="alert" className="erreur">{erreur}</p> : null}
        </>
      ) : (
        <>
          {fini && !sansCourse ? null : (
            <div className="actions">
              <button type="button" className="bouton bouton--second" onClick={ajuster}>
                {fini ? "Continuer 8 semaines" : "Ajuster le plan"}
              </button>
            </div>
          )}
          <div className="rangee">
            <Link href="/plan/objectif" className="lien">Nouvel objectif</Link>
            <button type="button" className="lien" style={BOUTON_LIEN} onClick={() => setDemande(true)}>
              Retirer
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function Progression({ part, phase, sansCourse }: { part: number; phase: Phase | null; sansCourse: boolean }) {
  return (
    <>
      <div className="progression" role="img" aria-label={`${part} % du plan écoulé`}>
        {part > 0 ? <div className="fond-raye" style={{ width: `${part}%` }} /> : null}
      </div>
      {sansCourse ? null : (
        <div className="phases">
          {PHASES.map((p) => (
            <span key={p.code} aria-current={p.code === phase ? "step" : undefined}>{p.nom}</span>
          ))}
          <span aria-current={phase === null ? "step" : undefined}>Course</span>
        </div>
      )}
    </>
  );
}

const enJours = (iso: string) => Date.parse(iso) / 86_400_000;

function partEcoulee(debut: string, fin: string, aujourdhui: string): number {
  return pourcentage(enJours(aujourdhui) - enJours(debut), enJours(fin) - enJours(debut));
}

function compteARebours(aujourdhui: string, date: string, sansCourse: boolean): string {
  if (date < aujourdhui) return sansCourse ? "plan terminé" : `passée, ${dateCourte(date)}`;
  if (sansCourse) return `jusqu’au ${dateCourte(date)}`;
  if (date === aujourdhui) return "c’est aujourd’hui";
  const semaines = semainesEntre(aujourdhui, date);
  if (semaines === 0) return "cette semaine";
  return `dans ${semaines} ${semaines > 1 ? "semaines" : "semaine"}`;
}
