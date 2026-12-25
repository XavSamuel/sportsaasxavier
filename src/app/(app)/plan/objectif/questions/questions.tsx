"use client";

import Link from "next/link";
import { Chiffre, Etapes } from "@/composants/base";
import { Interrupteur, Segments } from "@/composants/controles";
import { resumerNiveau, type Niveau } from "@/domaines/plans/niveau";
import type { Reglages } from "@/domaines/plans/reglages";
import { JOURS } from "@/lib/dates";
import { heuresMinutes, nombre } from "@/lib/formats";
import { modifierReglages } from "../../parcours";
import { AvecBrouillon } from "../avec-brouillon";
import { SeancesParSport } from "../seances-par-sport";

/** Réponse déclarée quand la montre n'a aucune sortie récente. */
const LONGUES = [
  { valeur: "6", nom: "< 10 km" },
  { valeur: "12", nom: "10–20" },
  { valeur: "22", nom: "20–30" },
  { valeur: "30", nom: "30 +" },
];

export function Questions({ niveau }: { niveau: Niveau }) {
  return (
    <AvecBrouillon>
      {({ reglages }) => <Formulaire reglages={reglages} niveau={niveau} />}
    </AvecBrouillon>
  );
}

function Formulaire({ reglages: r, niveau }: { reglages: Reglages; niveau: Niveau }) {
  const joursLibres = 7 - r.joursExclus.length;
  const tropPeu = joursLibres < r.joursParSemaine;
  const mesure = resumerNiveau(niveau);

  return (
    <div className="ecran-corps ecran-corps--etroit">
      <Etapes etape={2} />
      {niveau.mesure ? (
        <section className="carte">
          <h2 className="etiquette">Ton niveau, d’après ta montre</h2>
          <div className="trio">
            <Chiffre taille="s" valeur={heuresMinutes(mesure.minutesParSemaine * 60)} etiquette="Course / sem." />
            <Chiffre taille="s" valeur={nombre(mesure.longueKm, 1)} unite="km" etiquette="Plus longue" />
            <Chiffre taille="s" valeur={nombre(mesure.deniveleParSemaine)} unite="m" etiquette="D+ / sem." />
          </div>
        </section>
      ) : null}

      <section className="carte" style={{ gap: 18 }}>
        <Segments
          legende="Combien de séances par semaine ?"
          valeur={String(r.joursParSemaine)}
          onChange={(v) => modifierReglages({ joursParSemaine: Number(v) })}
          options={["3", "4", "5", "6"].map((v) => ({ valeur: v, nom: v }))}
        />
        <div className="champ" role="group" aria-labelledby="jours-exclus">
          <span id="jours-exclus" className="question">
            Jours où tu ne peux pas
          </span>
          <div className="puces puces--jours">
            {JOURS.map((jour, i) => {
              const exclu = r.joursExclus.includes(i);
              return (
                <button
                  key={jour.nom}
                  type="button"
                  className="puce-choix"
                  aria-pressed={exclu}
                  aria-label={jour.nom}
                  onClick={() =>
                    modifierReglages({
                      joursExclus: exclu
                        ? r.joursExclus.filter((j) => j !== i)
                        : [...r.joursExclus, i],
                    })
                  }
                >
                  {jour.initiale}
                </button>
              );
            })}
          </div>
          {tropPeu ? (
            <p role="alert" className="erreur">
              Il reste {joursLibres} {joursLibres > 1 ? "jours libres" : "jour libre"} pour{" "}
              {r.joursParSemaine} séances. Libère un jour ou baisse le nombre de séances.
            </p>
          ) : null}
        </div>
        {niveau.mesure ? null : (
          <Segments
            legende="Ta plus longue sortie récente"
            valeur={r.plusLongueKm === null ? null : String(r.plusLongueKm)}
            onChange={(v) => modifierReglages({ plusLongueKm: Number(v) })}
            options={LONGUES}
          />
        )}
        <Segments
          legende="Sortie longue de préférence"
          valeur={String(r.jourLongue)}
          onChange={(v) => modifierReglages({ jourLongue: Number(v) })}
          options={[
            { valeur: "5", nom: "Samedi" },
            { valeur: "6", nom: "Dimanche" },
          ]}
        />
      </section>

      <SeancesParSport reglages={r} />
      <section className="carte">
        <Interrupteur
          nom="Semaine allégée"
          detail="Toutes les 4 semaines"
          actif={r.semaineAllegee}
          onChange={(semaineAllegee) => modifierReglages({ semaineAllegee })}
        />
      </section>

      <div className="actions">
        <Link href="/plan/objectif/propose" className="bouton">
          Voir mon plan
        </Link>
      </div>
    </div>
  );
}
