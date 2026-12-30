import Link from "next/link";
import { Suspense } from "react";
import { Entete } from "@/composants/base";
import { IconeCoche } from "@/composants/icones";
import { Chrono } from "@/composants/objets";
import type { Seance } from "@/domaines/entrainements/seance";
import { lireSeances } from "@/domaines/entrainements/seances";
import { joursFaits, totaux, type JourFait } from "@/domaines/entrainements/semaine";
import { NOMS_SPORT, TONS_SPORT } from "@/domaines/entrainements/sports";
import { lireJournal } from "@/domaines/sante/journal";
import { estRessenti, type Ressenti } from "@/domaines/sante/ressenti";
import { JOURS, ajouterJours, dateLongue, lundiDe, rangDuJour } from "@/lib/dates";
import { noterPanne } from "@/lib/donnees";
import { CarteObjectif } from "../plan/carte-objectif";
import { ProgrammeDuJour } from "../plan/programme-du-jour";
import { TotauxSemaine } from "../semaine-faite";
import { Coach } from "./coach";
import { CarteRessenti } from "./ressenti";

/** Bilan de la semaine : c'est aussi l'accueil du dimanche. */
export async function Bilan({ aujourdhui }: { aujourdhui: string }) {
  const dimanche = rangDuJour(aujourdhui) === 6;
  let seances: Seance[] | null = null;
  try {
    seances = await lireSeances();
  } catch (e) {
    await noterPanne("Bilan", e);
  }

  return (
    <>
      <Entete
        surtitre={dateLongue(aujourdhui)}
        titre={dimanche ? "Bon dimanche !" : "Ton bilan"}
        objet={<Chrono />}
        exemple={false}
      />
      <div className="ecran-corps theme-orange">
        <Suspense fallback={null}>
          <ProgrammeDuJour aujourdhui={aujourdhui} />
        </Suspense>
        {seances ? (
          <>
            <CarteBilan seances={seances} aujourdhui={aujourdhui} />
            <Suspense fallback={<div className="attente large" />}>
              <Coach seances={seances} aujourdhui={aujourdhui} />
            </Suspense>
          </>
        ) : (
          <p className="note large">La base de données ne répond pas. Réessaie dans un instant.</p>
        )}

        <Suspense fallback={<div className="attente" />}>
          <RessentiDuJour aujourdhui={aujourdhui} />
        </Suspense>
        <CarteObjectif aujourdhui={aujourdhui} />

        <div className="actions large">
          <Link href="/plan?semaine=prochaine" className="bouton">
            Planifier la semaine prochaine
          </Link>
        </div>
        <div className="rangee large">
          <Link href="/seances" className="lien">Toutes mes séances</Link>
          <Link href="/reglages" className="lien">Réglages</Link>
        </div>
      </div>
    </>
  );
}

async function RessentiDuJour({ aujourdhui }: { aujourdhui: string }) {
  let depart: Ressenti | null = null;
  try {
    const note = String((await lireJournal(aujourdhui)).ressentis.at(-1)?.valeur);
    if (estRessenti(note)) depart = note;
  } catch (e) {
    await noterPanne("Ressenti", e);
  }
  // La clé remet la réponse à zéro quand on change de jour.
  return <CarteRessenti key={aujourdhui} depart={depart} />;
}

function CarteBilan({ seances, aujourdhui }: { seances: Seance[]; aujourdhui: string }) {
  const lundi = lundiDe(aujourdhui);
  const jours = joursFaits(seances, lundi);
  const { nombre } = totaux(jours);
  return (
    <section className="carte carte--pleine large">
      <div className="bandeau fond-orange">
        <h2>Bilan de la semaine</h2>
        <span>{nombre > 1 ? `${nombre} séances` : `${nombre} séance`}</span>
      </div>
      <div className="carte-corps">
        <ul className="semaine-ronds">
          {jours.map((jour, i) => (
            <li key={jour.date}>
              <Rond jour={jour} />
              <span aria-hidden="true">{JOURS[i].initiale}</span>
              <span className="lecteur-ecran">
                {JOURS[i].nom} :{" "}
                {jour.seances.map((s) => NOMS_SPORT[s.sport]).join(", ") || "pas de séance"}
              </span>
            </li>
          ))}
        </ul>
        <TotauxSemaine jours={jours} avant={joursFaits(seances, ajouterJours(lundi, -7))} />
      </div>
    </section>
  );
}

function Rond({ jour }: { jour: JourFait }) {
  return jour.sport ? (
    <span aria-hidden="true" className={`rond rond--grand fond-${TONS_SPORT[jour.sport]}`}>
      <IconeCoche />
    </span>
  ) : (
    <span aria-hidden="true" className="rond rond--grand rond--vide" />
  );
}
