"use client";

import Link from "next/link";
import { Kettlebell } from "@/composants/objets";
import { NOMS_OBJECTIF } from "@/domaines/plans/objectif";
import { dateCourte, semainesEntre } from "@/lib/dates";
import { pourcentage } from "@/lib/formats";
import { modifierParcours, useParcours } from "./parcours";

const PHASES = [
  { nom: "Base", fin: 40 },
  { nom: "Développement", fin: 80 },
  { nom: "Affûtage", fin: 100 },
];

/** Objectif accepté avec sa progression, ou invitation à en ajouter un. */
export function CarteObjectif({ aujourdhui }: { aujourdhui: string }) {
  const parcours = useParcours();
  if (!parcours) return <div className="attente" role="status" aria-label="Chargement" />;
  if (!parcours.accepte) {
    return (
      <div className="pile">
        <section className="carte carte--moutarde carte--ligne">
          <Kettlebell />
          <div>
            <h2 style={{ fontSize: 22 }}>Pas encore d’objectif</h2>
            <p>Ajoute une course et je te propose un plan sur mesure.</p>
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

  const { objectif, debut } = parcours.accepte;
  return (
    <section className="carte">
      <div className="rangee">
        <span className="etiquette">Objectif</span>
        {objectif.date ? (
          <span className="etiquette">{compteARebours(aujourdhui, objectif.date)}</span>
        ) : null}
      </div>
      <h2>{objectif.nom || NOMS_OBJECTIF[objectif.type]}</h2>
      {objectif.date ? (
        <Progression part={partEcoulee(debut, objectif.date, aujourdhui)} />
      ) : (
        <p>Pas de date : on garde un rythme régulier.</p>
      )}
      <div className="rangee">
        <Link href="/plan/objectif" className="lien">
          Changer
        </Link>
        <button
          type="button"
          className="lien"
          style={{ border: 0, background: "none", textDecorationLine: "underline" }}
          onClick={() => modifierParcours({ accepte: null })}
        >
          Retirer
        </button>
      </div>
    </section>
  );
}

function Progression({ part }: { part: number }) {
  const phase = PHASES.findIndex((p) => part < p.fin);
  return (
    <>
      <div className="progression" role="img" aria-label={`${part} % de la préparation écoulée`}>
        {part > 0 ? <div className="fond-raye" style={{ width: `${part}%` }} /> : null}
      </div>
      <div className="phases">
        {PHASES.map((p, i) => (
          <span key={p.nom} aria-current={i === phase ? "step" : undefined}>
            {p.nom}
          </span>
        ))}
        <span aria-current={phase === -1 ? "step" : undefined}>Course</span>
      </div>
    </>
  );
}

const enJours = (iso: string) => Date.parse(iso) / 86_400_000;

function partEcoulee(debut: string, fin: string, aujourdhui: string): number {
  return pourcentage(enJours(aujourdhui) - enJours(debut), enJours(fin) - enJours(debut));
}

function compteARebours(aujourdhui: string, date: string): string {
  if (date === aujourdhui) return "c’est aujourd’hui";
  if (date < aujourdhui) return `passée, ${dateCourte(date)}`;
  const semaines = semainesEntre(aujourdhui, date);
  if (semaines === 0) return "cette semaine";
  return `dans ${semaines} ${semaines > 1 ? "semaines" : "semaine"}`;
}
