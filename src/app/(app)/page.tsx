import Link from "next/link";
import { Suspense } from "react";
import { Attente, Chiffre, Entete, Recuperation } from "@/composants/base";
import { Chrono } from "@/composants/objets";
import type { Seance } from "@/domaines/entrainements/seance";
import { lireSeances } from "@/domaines/entrainements/seances";
import { joursFaits } from "@/domaines/entrainements/semaine";
import { NOMS_SPORT, TONS_SPORT } from "@/domaines/entrainements/sports";
import { lireSante } from "@/domaines/sante/mesures";
import { lireRecuperation } from "@/domaines/sante/recuperation";
import { derniere, type EtatSante } from "@/domaines/sante/serie";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { dateCourte, dateLongue, lundiDe, numeroSemaine, rangDuJour } from "@/lib/dates";
import { noterPanne } from "@/lib/donnees";
import { heuresLongues, heuresMinutes, mesures, nombre } from "@/lib/formats";
import { Bilan } from "./bilan/bilan";
import { ProgrammeDuJour } from "./plan/programme-du-jour";
import { ColonnesSemaine, TotauxSemaine } from "./semaine-faite";

export default function PageAccueil() {
  return (
    <Suspense
      fallback={
        <>
          <Entete titre="Salut Xavier !" objet={<Chrono />} exemple={false} />
          <Attente />
        </>
      }
    >
      <Accueil />
    </Suspense>
  );
}

async function Accueil() {
  const aujourdhui = await lireAujourdhui();
  // Le dimanche, l'accueil devient le bilan : c'est le moment de planifier.
  if (rangDuJour(aujourdhui) === 6) return <Bilan aujourdhui={aujourdhui} />;

  let seances: Seance[];
  let sante: EtatSante;
  try {
    [seances, sante] = await Promise.all([lireSeances(), lireSante(aujourdhui, 7)]);
  } catch (e) {
    await noterPanne("Accueil", e);
    return (
      <>
        <Entete surtitre={dateLongue(aujourdhui)} titre="Salut Xavier !" objet={<Chrono />} exemple={false} />
        <div className="ecran-corps">
          <p className="note large">La base de données ne répond pas. Réessaie dans un instant.</p>
          <Link href="/reglages" className="lien">Réglages</Link>
        </div>
      </>
    );
  }

  return (
    <>
      <Entete surtitre={dateLongue(aujourdhui)} titre="Salut Xavier !" objet={<Chrono />} exemple={false} />
      <div className="ecran-corps">
        <Suspense fallback={null}>
          <ProgrammeDuJour aujourdhui={aujourdhui} />
        </Suspense>
        <DerniereSeance seance={seances[0]} aujourdhui={aujourdhui} />

        <div className="duo">
          <CarteRecuperation sante={sante} aujourdhui={aujourdhui} />
          <Link href="/nutrition" className="carte" style={{ textDecoration: "none" }}>
            <h2 className="titre-section">Carburant</h2>
            <strong>Pas encore branché</strong>
            <span className="discret">Tes repas et tes macros viendront ici.</span>
          </Link>
        </div>

        <section className="carte">
          <div className="rangee">
            <h2 className="titre-section">Cette semaine</h2>
            <span className="etiquette">Sem. {numeroSemaine(aujourdhui)}</span>
          </div>
          <SemaineEnCours seances={seances} aujourdhui={aujourdhui} />
        </section>

        <div className="rangee large">
          <Link href="/bilan" className="lien">Bilan de la semaine</Link>
          <Link href="/reglages" className="lien">Réglages</Link>
        </div>
      </div>
    </>
  );
}

function SemaineEnCours({ seances, aujourdhui }: { seances: Seance[]; aujourdhui: string }) {
  const jours = joursFaits(seances, lundiDe(aujourdhui));
  if (jours.every((j) => j.seances.length === 0)) {
    return <p>Pas encore de séance cette semaine.</p>;
  }
  return (
    <>
      <TotauxSemaine jours={jours} />
      <ColonnesSemaine jours={jours} aujourdhui={aujourdhui} />
    </>
  );
}

function DerniereSeance({ seance, aujourdhui }: { seance?: Seance; aujourdhui: string }) {
  if (!seance) {
    return (
      <section className="carte large">
        <h2 className="titre-section">Aucune séance pour l’instant</h2>
        <p>Connecte ta montre COROS pour voir tes séances ici.</p>
        <Link href="/reglages" className="lien">Ouvrir les réglages</Link>
      </section>
    );
  }
  const { distance, unite } = mesures(seance.sport, seance.dureeS, seance.distanceM);
  return (
    <section className="carte carte--pleine large">
      <div className={`bandeau fond-${TONS_SPORT[seance.sport]}`}>
        <span>{seance.date === aujourdhui ? "Fait aujourd’hui" : "Dernière séance"}</span>
        <span className="pastille">
          {NOMS_SPORT[seance.sport]}
          {seance.date === aujourdhui ? null : ` · ${dateCourte(seance.date)}`}
        </span>
      </div>
      <div className="carte-corps">
        <h2>{seance.titre}</h2>
        <div className="trio">
          {seance.distanceM > 0 ? (
            <Chiffre valeur={distance} unite={unite} etiquette="Distance" />
          ) : null}
          <Chiffre valeur={heuresMinutes(seance.dureeS)} etiquette="Durée" />
          {seance.deniveleM > 0 ? (
            <Chiffre valeur={nombre(seance.deniveleM)} unite="m" etiquette="Dénivelé" />
          ) : null}
        </div>
        <div className="actions">
          <Link prefetch href={`/seances/${seance.id}`} className="bouton">Voir la séance</Link>
          <Link href="/seances" className="bouton bouton--second">Toutes mes séances</Link>
        </div>
      </div>
    </section>
  );
}

function CarteRecuperation({ sante, aujourdhui }: { sante: EtatSante; aujourdhui: string }) {
  const recuperation = derniere(sante.recuperation);
  const vfc = derniere(sante.vfcMs);
  const fcRepos = derniere(sante.fcRepos);
  const sommeil = derniere(sante.sommeilMin);
  // Une mesure d'un autre jour le dit : elle ne décrit pas la forme d'aujourd'hui.
  const quand = (date: string) => (date === aujourdhui ? "" : ` (${dateCourte(date)})`);
  const details = [
    vfc && `VFC ${vfc.valeur} ms${quand(vfc.date)}`,
    fcRepos && `FC repos ${fcRepos.valeur}${quand(fcRepos.date)}`,
    sommeil && `Sommeil ${heuresLongues(sommeil.valeur)}${quand(sommeil.date)}`,
  ].filter(Boolean);
  return (
    <Link href="/sante" className="carte" style={{ textDecoration: "none" }}>
      <h2 className="titre-section">Récup</h2>
      {recuperation ? (
        <>
          <Recuperation score={recuperation.valeur} />
          <strong>
            {lireRecuperation(recuperation.valeur).titre}
            {quand(recuperation.date)}
          </strong>
        </>
      ) : null}
      {details.length > 0 ? <span className="discret">{details.join(" · ")}</span> : null}
      {!recuperation && details.length === 0 ? (
        <>
          <strong>Pas encore de mesure</strong>
          <span className="discret">Elles arrivent avec la synchro COROS.</span>
        </>
      ) : null}
    </Link>
  );
}
