import Link from "next/link";
import { Suspense } from "react";
import { Entete } from "@/composants/base";
import { IconeCoche } from "@/composants/icones";
import { Chrono } from "@/composants/objets";
import type { Seance } from "@/domaines/entrainements/seance";
import { lireSeances } from "@/domaines/entrainements/seances";
import { joursFaits, totaux, type JourFait } from "@/domaines/entrainements/semaine";
import { NOMS_SPORT, TONS_SPORT } from "@/domaines/entrainements/sports";
import { JOURS, ajouterJours, dateLongue, lundiDe, rangDuJour } from "@/lib/dates";
import { heuresMinutes } from "@/lib/formats";
import { CarteObjectif } from "../plan/carte-objectif";
import { ProgrammeDuJour } from "../plan/programme-du-jour";
import { TotauxSemaine } from "../semaine-faite";
import { Coach } from "./coach";
import { Ressenti } from "./ressenti";

/** Bilan de la semaine : c'est aussi l'accueil du dimanche. */
export async function Bilan({ aujourdhui }: { aujourdhui: string }) {
  const dimanche = rangDuJour(aujourdhui) === 6;
  let seances: Seance[] | null = null;
  try {
    seances = await lireSeances();
  } catch (e) {
    console.error("Bilan :", e);
  }

  return (
    <>
      <Entete
        surtitre={dateLongue(aujourdhui)}
        titre={dimanche ? "Bon dimanche !" : "Ton bilan"}
        objet={<Chrono />}
        exemple={false}
      />
      <div className="ecran-corps">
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

        <Ressenti />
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

function CarteBilan({ seances, aujourdhui }: { seances: Seance[]; aujourdhui: string }) {
  const lundi = lundiDe(aujourdhui);
  const jours = joursFaits(seances, lundi);
  const { nombre, dureeS } = totaux(jours);
  const avant = totaux(joursFaits(seances, ajouterJours(lundi, -7)));
  return (
    <section className="carte carte--pleine large">
      <div className="bandeau fond-bleu">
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
        <TotauxSemaine jours={jours} />
        <p>
          {avant.nombre > 0
            ? `La semaine d’avant, au complet : ${heuresMinutes(avant.dureeS)} en ${avant.nombre} séance${avant.nombre > 1 ? "s" : ""}.`
            : dureeS > 0
              ? "Rien d’enregistré la semaine d’avant."
              : "Pas encore de séance cette semaine."}
        </p>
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
