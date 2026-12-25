import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Attente, Entete, Recuperation } from "@/composants/base";
import { Colonnes, Tendance } from "@/composants/graphiques";
import { Chaussette } from "@/composants/objets";
import type { Seance } from "@/domaines/entrainements/seance";
import { lireSeances } from "@/domaines/entrainements/seances";
import type { Ton } from "@/domaines/entrainements/sports";
import { lirePesees, lireSante } from "@/domaines/sante/mesures";
import { lireRecuperation } from "@/domaines/sante/recuperation";
import { derniere, ecartHabitude, moyenne, type EtatSante, type Mesure } from "@/domaines/sante/serie";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { JOURS, ajouterJours, dateCourte, rangDuJour } from "@/lib/dates";
import { ecart, heuresLongues, nombre } from "@/lib/formats";
import { proportion } from "@/lib/geometrie";
import { CarteSports, CarteVolume } from "./entrainement";
import { SaisiePoids } from "./saisie-poids";

export const metadata: Metadata = { title: "Santé" };

export default function PageSante() {
  return (
    <>
      <Entete surtitre="Données de ta COROS" titre="La forme" objet={<Chaussette />} exemple={false} />
      <Suspense fallback={<Attente />}>
        <Forme />
      </Suspense>
    </>
  );
}

async function Forme() {
  const aujourdhui = await lireAujourdhui();
  let sante: EtatSante;
  let seances: Seance[];
  let pesees: Mesure[];
  try {
    [sante, seances, pesees] = await Promise.all([
      lireSante(aujourdhui, 28),
      lireSeances(),
      lirePesees(),
    ]);
  } catch (e) {
    console.error("Santé :", e);
    return (
      <div className="ecran-corps">
        <p className="note large">La base de données ne répond pas. Réessaie dans un instant.</p>
      </div>
    );
  }

  return (
    <div className="ecran-corps">
      {Object.values(sante).every((serie) => serie.length === 0) ? (
        <section className="carte large">
          <h2 className="titre-section">Aucune mesure pour l’instant</h2>
          <p>Va dans les réglages et touche « Synchroniser maintenant ».</p>
          <Link href="/reglages" className="lien">Ouvrir les réglages</Link>
        </section>
      ) : null}

      <CarteRecuperation mesure={derniere(sante.recuperation)} aujourdhui={aujourdhui} />

      {/* Avant les mesures de nuit, qui manquent si la montre n'est pas portée. */}
      <CarteVolume seances={seances} aujourdhui={aujourdhui} />
      <CarteSports seances={seances} aujourdhui={aujourdhui} />

      <div className="duo">
        <CarteMesure nom="VFC" unite="ms" serie={sante.vfcMs} ton="orange" aujourdhui={aujourdhui} />
        <CarteMesure nom="FC repos" unite="bpm" serie={sante.fcRepos} ton="bleu" aujourdhui={aujourdhui} />
      </div>

      <CarteSommeil serie={sante.sommeilMin} aujourdhui={aujourdhui} />

      <CartePoids pesees={pesees} />
    </div>
  );
}

function CartePoids({ pesees }: { pesees: Mesure[] }) {
  const pesee = derniere(pesees);
  const poids = (kg: number) => `${nombre(kg, 1)} kg`;
  return (
    <section className="carte">
      <h2 className="etiquette">Poids</h2>
      {pesee ? (
        <span className="chiffre">
          {nombre(pesee.valeur, 1)}
          <small> kg, le {dateCourte(pesee.date)}</small>
        </span>
      ) : null}
      {pesees.length > 1 ? (
        <Tendance
          valeurs={pesees.map((m) => m.valeur)}
          ton="moutarde"
          description={`Poids, de ${poids(pesees[0].valeur)} à ${poids(pesees[pesees.length - 1].valeur)}`}
        />
      ) : null}
      <SaisiePoids />
    </section>
  );
}

function CarteRecuperation({ mesure, aujourdhui }: { mesure?: Mesure; aujourdhui: string }) {
  if (!mesure) return null;
  const { titre, conseil } = lireRecuperation(mesure.valeur);
  return (
    <section className="carte carte--moutarde carte--ligne large">
      <Recuperation score={mesure.valeur} grande />
      <div>
        <h2>{titre}</h2>
        <p>
          {mesure.date === aujourdhui ? conseil : `Mesure du ${dateCourte(mesure.date)}.`}
        </p>
      </div>
    </section>
  );
}

/** En dessous, le graphique de la semaine serait presque vide. */
const MIN_NUITS = 3;
const CONSEIL_NUIT = "Dors avec ta montre quelques nuits pour voir ta tendance ici.";

function CarteSommeil({ serie, aujourdhui }: { serie: Mesure[]; aujourdhui: string }) {
  const nuit = derniere(serie);
  const jours = Array.from({ length: 7 }, (_, i) => {
    const date = ajouterJours(aujourdhui, i - 6);
    return {
      date,
      minutes: serie.find((m) => m.date === date)?.valeur ?? null,
      jour: JOURS[rangDuJour(date)],
    };
  });
  const nuits = jours.filter((j) => j.minutes !== null).length;
  const max = Math.max(...jours.map((j) => j.minutes ?? 0));
  return (
    <section className="carte">
      <div className="rangee">
        <h2 className="etiquette">Sommeil</h2>
        {serie.length > 1 ? (
          <span className="discret">
            moy. {heuresLongues(moyenne(serie))} sur {serie.length} nuits
          </span>
        ) : null}
      </div>
      {nuit ? (
        <>
          <span className="chiffre">
            {heuresLongues(nuit.valeur)}
            <small> {nuit.date === aujourdhui ? "cette nuit" : `le ${dateCourte(nuit.date)}`}</small>
          </span>
          {nuits < MIN_NUITS ? (
            <p className="discret">{CONSEIL_NUIT}</p>
          ) : (
            <Colonnes
              description={`Sommeil des 7 dernières nuits. ${jours
                .map((j) => `${j.jour.nom} : ${j.minutes === null ? "pas de mesure" : heuresLongues(j.minutes)}`)
                .join(" ; ")}`}
              colonnes={jours.map((j) => ({
                cle: j.date,
                etiquette: j.jour.initiale,
                hauteur: j.minutes === null ? 0 : proportion(j.minutes, max),
                ton: "bleu",
                fantome: j.minutes === null,
                active: j.date === aujourdhui,
              }))}
            />
          )}
        </>
      ) : (
        <p>Pas de nuit mesurée depuis 28 jours. {CONSEIL_NUIT}</p>
      )}
    </section>
  );
}

function CarteMesure({
  nom,
  unite,
  serie,
  ton,
  aujourdhui,
}: {
  nom: string;
  unite: string;
  serie: Mesure[];
  ton: Exclude<Ton, "creme">;
  aujourdhui: string;
}) {
  const mesure = derniere(serie);
  const variation = ecartHabitude(serie);
  return (
    <section className="carte">
      <h2 className="etiquette">{nom}</h2>
      {mesure ? (
        <>
          <span className="chiffre">
            {mesure.valeur}
            <small> {unite}</small>
          </span>
          {mesure.date === aujourdhui ? null : (
            <span className="discret">le {dateCourte(mesure.date)}</span>
          )}
          {variation === null ? null : (
            <strong className="discret">{ecart(variation)} vs ta moyenne</strong>
          )}
          {serie.length > 1 ? (
            <Tendance
              valeurs={serie.map((m) => m.valeur)}
              ton={ton}
              description={`${nom} sur 28 jours, de ${serie[0].valeur} à ${mesure.valeur} ${unite}`}
            />
          ) : null}
          {serie.length > 1 ? (
            <span className="discret">
              {Math.min(...serie.map((m) => m.valeur))} à {Math.max(...serie.map((m) => m.valeur))}{" "}
              {unite} depuis le {dateCourte(serie[0].date)}
            </span>
          ) : null}
        </>
      ) : (
        <p>Pas encore de mesure.</p>
      )}
    </section>
  );
}
