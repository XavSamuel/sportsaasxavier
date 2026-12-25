"use client";

import Link from "next/link";
import { useState } from "react";
import { TONS_SPORT } from "@/domaines/entrainements/sports";
import type { JourCalendrier } from "@/domaines/plans/calendrier";
import { JOURS, dateLongue } from "@/lib/dates";
import { CarteEntree, NOMS_STATUT, cleEntree, nomStatut, sportEntree, titreEntree } from "./entree";

/** Mois entier. On touche un jour pour voir ses séances et en ajouter. */
export function Mois({
  jours,
  mois,
  aujourdhui,
}: {
  jours: JourCalendrier[];
  /** Premier jour du mois affiché. */
  mois: string;
  aujourdhui: string;
}) {
  const duMois = (date: string) => date.slice(0, 7) === mois.slice(0, 7);
  const [choisi, setChoisi] = useState(duMois(aujourdhui) ? aujourdhui : mois);
  const jour = jours.find((j) => j.date === choisi);

  return (
    <>
      <div className="cal-mois-entete" aria-hidden="true">
        {JOURS.map((j) => (
          <span key={j.nom}>{j.court}</span>
        ))}
      </div>
      <ol className="cal-mois">
        {jours.map(({ date, entrees }) => (
          <li key={date}>
            <button
              type="button"
              className={[
                "cal-case",
                duMois(date) ? "" : "cal-case--hors",
                date === aujourdhui ? "cal-case--aujourdhui" : "",
              ].join(" ")}
              aria-pressed={date === choisi}
              aria-current={date === aujourdhui ? "date" : undefined}
              onClick={() => setChoisi(date)}
            >
              <span className="cal-case-date" aria-hidden="true">{Number(date.slice(8))}</span>
              <span className="lecteur-ecran">
                {dateLongue(date)} :{" "}
                {entrees.map((e) => `${titreEntree(e)} (${nomStatut(e)})`).join(", ") || "rien"}
              </span>
              <span className="cal-marques" aria-hidden="true">
                {entrees.map((e) => (
                  <span
                    key={cleEntree(e)}
                    className={`cal-marque cal-marque--${e.statut} fond-${TONS_SPORT[sportEntree(e)]}`}
                  >
                    <span>{titreEntree(e)}</span>
                  </span>
                ))}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <ul className="legende">
        {(["faite", "prevue", "manquee"] as const).map((statut) => (
          <li key={statut}>
            <span aria-hidden="true" className={`puce cal-marque--${statut} fond-orange`} />
            {NOMS_STATUT[statut]}
          </li>
        ))}
      </ul>
      {jour ? (
        <section className="carte" aria-live="polite">
          <h3 className="question">{dateLongue(jour.date)}</h3>
          {jour.entrees.length === 0 ? <p>Rien de prévu.</p> : null}
          {jour.entrees.map((e) => (
            <CarteEntree key={cleEntree(e)} entree={e} />
          ))}
          <div className="actions">
            <Link href={`/plan/seance/nouvelle?date=${jour.date}`} className="bouton">
              Ajouter une séance
            </Link>
          </div>
        </section>
      ) : null}
    </>
  );
}
