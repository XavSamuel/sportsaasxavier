import Link from "next/link";
import { Suspense } from "react";
import { Attente, Barre, Chiffre, Entete, Legende, Recuperation } from "@/composants/base";
import { ActionAVenir } from "@/composants/controles";
import { Colonnes } from "@/composants/graphiques";
import { Chrono } from "@/composants/objets";
import { NOMS_SPORT, TONS_SPORT } from "@/domaines/entrainements/sports";
import { lireJournee } from "@/domaines/nutrition/exemples";
import { lireSemaine } from "@/domaines/plans/exemples";
import { totauxSemaine, type JourDeSemaine } from "@/domaines/plans/semaine";
import { lireRecuperation, lireSante } from "@/domaines/sante/exemples";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { JOURS, dateLongue, lundiDe, numeroSemaine, rangDuJour } from "@/lib/dates";
import { heuresLongues, heuresMinutes, nombre } from "@/lib/formats";
import { proportion } from "@/lib/geometrie";
import { Bilan } from "./bilan/bilan";

export default function PageAccueil() {
  return (
    <Suspense
      fallback={
        <>
          <Entete titre="Salut Xavier !" objet={<Chrono />} />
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

  const [semaine, sante, journee] = await Promise.all([
    lireSemaine(lundiDe(aujourdhui), aujourdhui),
    lireSante(),
    lireJournee(),
  ]);
  const duJour = semaine[rangDuJour(aujourdhui)];
  const totaux = totauxSemaine(semaine);
  const { cible, mange } = journee;

  return (
    <>
      <Entete surtitre={dateLongue(aujourdhui)} titre="Salut Xavier !" objet={<Chrono />} />
      <div className="ecran-corps">
        <SeanceDuJour seance={duJour} />

        <div className="duo">
          <Link href="/sante" className="carte" style={{ textDecoration: "none" }}>
            <span className="etiquette">Récup</span>
            <Recuperation score={sante.recuperation} />
            <strong>{lireRecuperation(sante.recuperation).titre}</strong>
            <span className="discret">
              VFC {sante.vfcMs.at(-1)} ms · FC repos {sante.fcRepos.at(-1)} · Sommeil{" "}
              {heuresLongues(sante.sommeilMin.at(-1) ?? 0)}
            </span>
          </Link>
          <Link href="/nutrition" className="carte" style={{ textDecoration: "none" }}>
            <span className="etiquette">Carburant</span>
            <span className="chiffre chiffre--l">
              {nombre(Math.max(0, cible.kcal - mange.kcal))}
            </span>
            <span className="discret">kcal restantes sur {nombre(cible.kcal)}</span>
            <Barre nom="Protéines" valeur={mange.proteinesG} cible={cible.proteinesG} unite="g" ton="orange" />
            <Barre nom="Glucides" valeur={mange.glucidesG} cible={cible.glucidesG} unite="g" ton="moutarde" />
            <Barre nom="Lipides" valeur={mange.lipidesG} cible={cible.lipidesG} unite="g" ton="bleu" />
          </Link>
        </div>

        <section className="carte">
          <div className="rangee">
            <h2 className="titre-section">Cette semaine</h2>
            <span className="etiquette">Sem. {numeroSemaine(aujourdhui)}</span>
          </div>
          <div className="trio">
            <Chiffre taille="s" valeur={nombre(totaux.distanceM / 1000, 1)} unite="km" etiquette="Distance" />
            <Chiffre taille="s" valeur={heuresMinutes(totaux.dureeS)} etiquette="Temps" />
            <Chiffre taille="s" valeur={nombre(totaux.deniveleM)} unite="m" etiquette="D+" />
          </div>
          <SemaineEnColonnes semaine={semaine} />
          <Legende
            entrees={[
              { nom: "Trail", ton: "orange" },
              { nom: "Natation", ton: "moutarde" },
              { nom: "Muscu", ton: "bleu" },
            ]}
          />
          <p className="discret">En pointillé : prévu, pas encore fait.</p>
        </section>

        <div className="rangee large">
          <Link href="/bilan" className="lien">Bilan de la semaine</Link>
          <Link href="/reglages" className="lien">Réglages</Link>
        </div>
      </div>
    </>
  );
}

function SeanceDuJour({ seance }: { seance: JourDeSemaine }) {
  const nomSport = NOMS_SPORT[seance.sport];
  return (
    <section className="carte carte--pleine large">
      <div className={`bandeau fond-${TONS_SPORT[seance.sport]}`}>
        <span>{seance.sport === "repos" ? "Aujourd’hui" : "Séance du jour"}</span>
        <span className="pastille">
          {nomSport}
          {seance.zone ? ` · ${seance.zone}` : null}
        </span>
      </div>
      <div className="carte-corps">
        <h2>{seance.titre}</h2>
        {seance.sport === "repos" ? (
          <p>{seance.resume}</p>
        ) : (
          <div className="trio">
            {seance.distanceM > 0 ? (
              <Chiffre valeur={nombre(seance.distanceM / 1000, 1)} unite="km" etiquette="Distance" />
            ) : null}
            <Chiffre valeur={heuresMinutes(seance.dureeS)} etiquette="Durée" />
            {seance.deniveleM > 0 ? (
              <Chiffre valeur={nombre(seance.deniveleM)} unite="m" etiquette="Dénivelé" />
            ) : null}
          </div>
        )}
        <div className="actions">
          {seance.sport === "muscu" ? (
            <Link href="/seances/muscu" className="bouton">
              Commencer
            </Link>
          ) : seance.sport !== "repos" ? (
            <ActionAVenir message="Pas encore branché : l’envoi à la montre arrive avec la connexion COROS.">
              Envoyer à la montre
            </ActionAVenir>
          ) : null}
          <Link href="/plan" className="bouton bouton--second">
            Voir le plan
          </Link>
        </div>
      </div>
    </section>
  );
}

function SemaineEnColonnes({ semaine }: { semaine: JourDeSemaine[] }) {
  const max = Math.max(...semaine.map((j) => j.dureeS));
  const description = semaine
    .map((j, i) => {
      const etat = j.statut === "faite" ? "fait" : j.statut === "sautee" ? "sauté" : "prévu";
      return `${JOURS[i].nom} : ${NOMS_SPORT[j.sport]} ${heuresMinutes(j.dureeS)}, ${etat}`;
    })
    .join(" ; ");
  return (
    <Colonnes
      description={`Temps d’entraînement par jour. ${description}`}
      colonnes={semaine.map((j, i) => ({
        cle: j.date,
        etiquette: JOURS[i].initiale,
        hauteur: proportion(j.dureeS, max),
        ton: TONS_SPORT[j.sport],
        fantome: j.statut !== "faite" || j.dureeS === 0,
        active: j.statut === "aujourdhui",
      }))}
    />
  );
}
