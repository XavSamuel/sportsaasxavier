import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Attente, Chiffre, Entete, Jauge } from "@/composants/base";
import { CourbeFc, ProfilDenivele } from "@/composants/graphiques";
import { Chrono, Espadrille, Haltere } from "@/composants/objets";
import { fcMaxVue } from "@/domaines/conseils/intensite";
import { progressions, resumerSeries, tonnage, type SeanceMuscu } from "@/domaines/entrainements/muscu";
import type { Seance, SeanceDetaillee, Tour } from "@/domaines/entrainements/seance";
import { lireSeance, lireSeancesEntre, lireTempsFc } from "@/domaines/entrainements/seances";
import { lireHistorique } from "@/domaines/entrainements/series";
import { TONS_SPORT } from "@/domaines/entrainements/sports";
import { zonesCardio } from "@/domaines/entrainements/zones";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { ajouterJours, dateCourte } from "@/lib/dates";
import { heuresMinutes, mesures, minutesSecondes, nombre } from "@/lib/formats";
import { LigneProgression } from "../progression";
import { Supprimer } from "./supprimer";

export const metadata: Metadata = { title: "Séance" };

const SOURCES = {
  coros: "COROS PACE 4",
  manuel: "Notée dans l’app",
  import_fit: "Fichier FIT",
} as const;

export default function PageSeance({ params }: PageProps<"/seances/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <Entete titre="Séance" objet={<Espadrille />} exemple={false} />
          <Attente />
        </>
      }
    >
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: PageProps<"/seances/[id]">["params"] }) {
  const { id } = await params;
  const aujourdhui = await lireAujourdhui();
  const seance = await lireSeance(id);
  if (!seance) notFound();
  const historique = seance.sport === "muscu" ? await lireHistorique() : [];
  // La progression s'arrête à cette séance : une plus récente ne la concerne pas.
  const rang = historique.findIndex((s) => s.id === id);
  const jusquIci = rang >= 0 ? historique.slice(rang) : [];

  const quand =
    seance.date === aujourdhui
      ? "Aujourd’hui"
      : seance.date === ajouterJours(aujourdhui, -1) ? "Hier" : dateCourte(seance.date);

  return (
    <>
      <Entete surtitre={`${quand} · ${SOURCES[seance.source]}`} titre={seance.titre} objet={objetDe(seance)} exemple={false} />
      <div className="ecran-corps">
        <section className="carte" aria-label="Résumé">
          <div className="trio">
            <Resume seance={seance} muscu={jusquIci[0]} />
          </div>
          {seance.notes ? <p>{seance.notes}</p> : null}
        </section>
        {seance.sport === "muscu" ? <Exercices id={id} historique={jusquIci} /> : null}
        {seance.tempsFc && Object.keys(seance.tempsFc).length > 0 ? (
          <Suspense fallback={<div className="attente" />}>
            <Cardio seance={seance} aujourdhui={aujourdhui} />
          </Suspense>
        ) : null}
        {seance.profil.length > 0 ? (
          <section className="carte">
            <h2 className="titre-section">Profil</h2>
            <ProfilDenivele altitudes={seance.profil} distanceM={seance.distanceM} ton={TONS_SPORT[seance.sport]} />
          </section>
        ) : null}
        {seance.tours.length > 0 ? <Tours tours={seance.tours} sport={seance.sport} /> : null}
        {seance.source === "manuel" ? <Supprimer id={id} /> : null}
      </div>
    </>
  );
}

function objetDe({ sport }: Seance) {
  if (sport === "muscu") return <Haltere />;
  if (sport === "natation") return <Chrono />;
  return <Espadrille />;
}

function Resume({ seance, muscu }: { seance: SeanceDetaillee; muscu?: SeanceMuscu }) {
  const m = mesures(seance.sport, seance.dureeS, seance.distanceM);
  return (
    <>
      {seance.distanceM > 0 ? (
        <Chiffre valeur={m.distance} unite={m.unite} etiquette="Distance" />
      ) : null}
      <Chiffre valeur={heuresMinutes(seance.dureeS)} etiquette="Durée" />
      {seance.deniveleM > 0 ? (
        <Chiffre valeur={nombre(seance.deniveleM)} unite="m" etiquette="D+" />
      ) : null}
      {seance.fcMoyenne ? <Chiffre valeur={seance.fcMoyenne} etiquette="FC moy." /> : null}
      {seance.distanceM > 0 ? (
        <Chiffre valeur={m.allure} unite={m.uniteAllure} etiquette="Allure" />
      ) : null}
      {muscu ? (
        <>
          <Chiffre valeur={muscu.exercices.reduce((t, e) => t + e.series.length, 0)} etiquette="Séries" />
          <Chiffre valeur={nombre(tonnage(muscu.exercices))} unite="kg" etiquette="Soulevés" />
        </>
      ) : null}
      {seance.deniveleNegatifM > 0 ? (
        <Chiffre valeur={nombre(seance.deniveleNegatifM)} unite="m" etiquette="D−" />
      ) : null}
      {seance.cadence ? <Chiffre valeur={seance.cadence} etiquette="Pas / min" /> : null}
      {seance.caloriesKcal ? <Chiffre valeur={nombre(seance.caloriesKcal)} etiquette="kcal" /> : null}
    </>
  );
}

/** Séries de la séance, avec l'écart depuis la dernière fois. */
function Exercices({ id, historique }: { id: string; historique: SeanceMuscu[] }) {
  const [seance] = historique;
  if (!seance) {
    return (
      <section className="carte">
        <h2 className="titre-section">Tes séries</h2>
        <p>Pas encore notées.</p>
        <Link href={`/seances/${id}/series`} className="bouton">Ajouter mes séries</Link>
      </section>
    );
  }
  const suivis = progressions(historique);
  return (
    <section className="carte carte--pleine">
      <div className={`bandeau fond-${TONS_SPORT.muscu}`}>
        <h2>Exercices</h2>
        <span>Meilleure série</span>
      </div>
      {seance.exercices.map((e) => {
        const progression = suivis.find((p) => p.nom === e.nom);
        return progression ? (
          <LigneProgression key={`${e.nom}-${e.mesure}`} progression={progression}>{resumerSeries(e)}</LigneProgression>
        ) : null;
      })}
      <div className="ligne ligne--separee">
        <Link href={`/seances/${id}/series`} className="lien">Corriger mes séries</Link>
      </div>
    </section>
  );
}

const TONS_ZONES = ["repere", "repere", "milieu", "valeur", "rouge"] as const;

/** Temps par zone et courbe. La FC max est celle du coach, vue sur 90 jours. */
async function Cardio({ seance, aujourdhui }: { seance: SeanceDetaillee; aujourdhui: string }) {
  const debut = ajouterJours(aujourdhui, -90);
  const [seances, tempsFc] = await Promise.all([lireSeancesEntre(debut, aujourdhui), lireTempsFc(debut)]);
  const fcMax = fcMaxVue({ seances, tempsFc });
  const zones = fcMax ? zonesCardio(seance.tempsFc!, fcMax) : [];
  const courbe = seance.courbeFc ?? [];
  return (
    <section className="carte">
      <div className="rangee">
        <h2 className="titre-section">Cardio</h2>
        {seance.fcMax ? <span className="etiquette">Max {seance.fcMax} bpm</span> : null}
      </div>
      {courbe.length > 1 ? <CourbeFc valeurs={courbe} dureeS={seance.dureeS} /> : null}
      {zones.map((z, i) => (
        <div key={z.nom} className="barre">
          <div className="barre-textes">
            <span>
              {z.nom} <span className="discret">{z.bornes} bpm</span>
            </span>
            <strong>{minutesSecondes(z.secondes)}</strong>
          </div>
          <Jauge part={z.part} ton={TONS_ZONES[i]} />
        </div>
      ))}
      <p className="discret">
        {fcMax
          ? `Zones calculées sur ta FC max récente : ${fcMax} bpm.`
          : "Zones : pas encore assez de courses récentes pour estimer ta FC max."}
      </p>
    </section>
  );
}

function Tours({ tours, sport }: { tours: Tour[]; sport: Seance["sport"] }) {
  const avecDenivele = tours.some((t) => (t.deniveleM ?? 0) > 0);
  return (
    <section className="carte carte--pleine">
      <div className={`bandeau fond-${TONS_SPORT[sport]}`}>
        <h2>Tours</h2>
      </div>
      <table className="tableau">
        <thead>
          <tr>
            <th scope="col" className="etiquette">N°</th>
            <th scope="col" className="etiquette">Dist.</th>
            <th scope="col" className="etiquette">Allure</th>
            {avecDenivele ? <th scope="col" className="etiquette">D+</th> : null}
            <th scope="col" className="etiquette">FC</th>
          </tr>
        </thead>
        <tbody>
          {tours.map((t, i) => {
            const m = mesures(sport, t.dureeS, t.distanceM);
            return (
              <tr key={i}>
                <th scope="row">{i + 1}</th>
                <td>
                  {m.distance} {m.unite}
                </td>
                <td>
                  {m.allure} {m.uniteAllure}
                </td>
                {avecDenivele ? <td>{nombre(t.deniveleM ?? 0)} m</td> : null}
                <td>{t.fc ?? "–"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
