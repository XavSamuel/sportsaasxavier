"use client";

import Link from "next/link";
import { Etapes } from "@/composants/base";
import { Interrupteur, Segments } from "@/composants/controles";
import { JOURS } from "@/lib/dates";
import { modifierParcours, type Preferences } from "../../parcours";
import { AvecBrouillon } from "../avec-brouillon";

export function Questions() {
  return (
    <AvecBrouillon>
      {({ preferences }) => <Formulaire preferences={preferences} />}
    </AvecBrouillon>
  );
}

function Formulaire({ preferences: p }: { preferences: Preferences }) {
  const changer = (changement: Partial<Preferences>) =>
    modifierParcours({ preferences: { ...p, ...changement } });
  const joursLibres = 7 - p.joursExclus.length;
  const tropPeu = joursLibres < Number(p.joursParSemaine);

  return (
    <div className="ecran-corps ecran-corps--etroit">
      <Etapes etape={2} />
      <section className="carte" style={{ gap: 18 }}>
        <Segments
          legende="Combien de jours par semaine ?"
          valeur={p.joursParSemaine}
          onChange={(joursParSemaine) => changer({ joursParSemaine })}
          options={(["3", "4", "5", "6"] as const).map((v) => ({ valeur: v, nom: v }))}
        />
        <div className="champ" role="group" aria-labelledby="jours-exclus">
          <span id="jours-exclus" className="question">
            Jours où tu ne peux pas
          </span>
          <div className="puces puces--jours">
            {JOURS.map((jour, i) => {
              const exclu = p.joursExclus.includes(i);
              return (
                <button
                  key={jour.nom}
                  type="button"
                  className="puce-choix"
                  aria-pressed={exclu}
                  aria-label={jour.nom}
                  onClick={() =>
                    changer({
                      joursExclus: exclu
                        ? p.joursExclus.filter((j) => j !== i)
                        : [...p.joursExclus, i],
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
              {p.joursParSemaine} séances. Libère un jour ou baisse le nombre de séances.
            </p>
          ) : null}
        </div>
        <Segments
          legende="Ta plus longue sortie récente"
          valeur={p.plusLongue}
          onChange={(plusLongue) => changer({ plusLongue })}
          options={[
            { valeur: "moins_10", nom: "< 10 km" },
            { valeur: "10_20", nom: "10–20" },
            { valeur: "20_30", nom: "20–30" },
            { valeur: "30_plus", nom: "30 +" },
          ]}
        />
        <Segments
          legende="Sortie longue de préférence"
          valeur={p.jourLongue}
          onChange={(jourLongue) => changer({ jourLongue })}
          options={[
            { valeur: "samedi", nom: "Samedi" },
            { valeur: "dimanche", nom: "Dimanche" },
          ]}
        />
      </section>

      <section className="carte">
        <Interrupteur
          nom="Garder la natation"
          detail="1 séance par semaine"
          actif={p.natation}
          onChange={(natation) => changer({ natation })}
        />
        <Interrupteur
          nom="Garder la muscu"
          detail="2 séances, force et gainage"
          actif={p.muscu}
          onChange={(muscu) => changer({ muscu })}
        />
        <Interrupteur
          nom="Semaine allégée"
          detail="Toutes les 4 semaines"
          actif={p.semaineAllegee}
          onChange={(semaineAllegee) => changer({ semaineAllegee })}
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
