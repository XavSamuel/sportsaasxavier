"use client";

import { Segments } from "@/composants/controles";
import type { Reglages, SportCroise } from "@/domaines/plans/reglages";
import { modifierReglages } from "../parcours";

const SPORTS: { sport: SportCroise; nom: string }[] = [
  { sport: "natation", nom: "Natation" },
  { sport: "muscu", nom: "Muscu" },
  { sport: "velo", nom: "Vélo" },
];

/** Autres sports, en séances par semaine ; la course prend le reste. */
export function SeancesParSport({ reglages: r }: { reglages: Reglages }) {
  const changer = (sport: SportCroise, nombre: number) => {
    // Baisser le nombre libère aussi le jour choisi pour ce sport.
    let gardes = 0;
    modifierReglages({
      [sport]: nombre,
      joursFixes: r.joursFixes.filter((f) => f.sport !== sport || ++gardes <= nombre),
    });
  };
  return (
    <section className="carte" style={{ gap: 14 }}>
      <h2 className="etiquette">Autres sports, par semaine</h2>
      {SPORTS.map(({ sport, nom }) => (
        <Segments
          key={sport}
          legende={nom}
          valeur={String(r[sport])}
          onChange={(v) => changer(sport, Number(v))}
          options={["0", "1", "2", "3"].map((v) => ({ valeur: v, nom: v }))}
        />
      ))}
    </section>
  );
}
