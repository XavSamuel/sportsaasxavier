import type { Metadata } from "next";
import { Suspense } from "react";
import { Attente, Chiffre, Entete, Recuperation } from "@/composants/base";
import { ActionAVenir } from "@/composants/controles";
import { Colonnes, Tendance } from "@/composants/graphiques";
import { Chaussette } from "@/composants/objets";
import type { Ton } from "@/domaines/entrainements/sports";
import { lireRecuperation, lireSante } from "@/domaines/sante/exemples";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { JOURS, ajouterJours, rangDuJour } from "@/lib/dates";
import { ecart, heuresLongues, nombre } from "@/lib/formats";
import { proportion } from "@/lib/geometrie";

export const metadata: Metadata = { title: "Santé" };

export default function PageSante() {
  return (
    <>
      <Entete surtitre="Données de ta COROS" titre="La forme" objet={<Chaussette />} />
      <Suspense fallback={<Attente />}>
        <Forme />
      </Suspense>
    </>
  );
}

const dernier = (valeurs: number[]) => valeurs[valeurs.length - 1];
const surSeptJours = (valeurs: number[]) => {
  const moyenne = valeurs.slice(0, -1).reduce((a, b) => a + b, 0) / (valeurs.length - 1);
  return Math.round(dernier(valeurs) - moyenne);
};

async function Forme() {
  const [aujourdhui, sante] = await Promise.all([lireAujourdhui(), lireSante()]);
  const { titre, conseil } = lireRecuperation(sante.recuperation);
  const sommeilMoyen = sante.sommeilMin.reduce((a, b) => a + b, 0) / sante.sommeilMin.length;
  const sommeilMax = Math.max(...sante.sommeilMin);
  const jours = sante.sommeilMin.map((minutes, i, liste) => {
    const date = ajouterJours(aujourdhui, i - liste.length + 1);
    return { date, minutes, jour: JOURS[rangDuJour(date)] };
  });

  return (
    <div className="ecran-corps">
      <section className="carte carte--moutarde carte--ligne large">
        <Recuperation score={sante.recuperation} grande />
        <div>
          <h2>{titre}</h2>
          <p>{conseil}</p>
        </div>
      </section>

      <div className="duo">
        <Mesure nom="VFC" unite="ms" valeurs={sante.vfcMs} ton="orange" />
        <Mesure nom="FC repos" unite="bpm" valeurs={sante.fcRepos} ton="bleu" />
      </div>

      <section className="carte">
        <div className="rangee">
          <h2 className="etiquette">Sommeil</h2>
          <span className="discret">moy. {heuresLongues(sommeilMoyen)}</span>
        </div>
        <span className="chiffre">
          {heuresLongues(dernier(sante.sommeilMin))}
          <small> cette nuit</small>
        </span>
        <Colonnes
          description={`Sommeil des 7 dernières nuits. ${jours
            .map((j) => `${j.jour.nom} : ${heuresLongues(j.minutes)}`)
            .join(" ; ")}`}
          colonnes={jours.map((j, i) => ({
            cle: j.date,
            etiquette: j.jour.initiale,
            hauteur: proportion(j.minutes, sommeilMax),
            ton: "bleu",
            active: i === jours.length - 1,
          }))}
        />
      </section>

      <section className="carte">
        <h2 className="etiquette">Poids</h2>
        <span className="chiffre">
          {nombre(dernier(sante.poidsKg), 1)}
          <small> kg</small>
        </span>
        <Tendance
          valeurs={sante.poidsKg}
          ton="moutarde"
          description={`Poids sur 7 jours, de ${nombre(sante.poidsKg[0], 1)} à ${nombre(dernier(sante.poidsKg), 1)} kg`}
        />
        <div className="actions">
          <ActionAVenir
            className="bouton bouton--second"
            message="Pas encore branché : la saisie du poids arrive avec les données de santé."
          >
            Saisir mon poids
          </ActionAVenir>
        </div>
      </section>

      <section className="carte" aria-label="Entraînement">
        <div className="duo">
          <Chiffre valeur={sante.vo2max} etiquette="VO2max" />
          <Chiffre taille="s" valeur={sante.chargeEntrainement} etiquette="Charge d’entraînement" />
        </div>
      </section>
    </div>
  );
}

function Mesure({
  nom,
  unite,
  valeurs,
  ton,
}: {
  nom: string;
  unite: string;
  valeurs: number[];
  ton: Exclude<Ton, "creme">;
}) {
  return (
    <section className="carte">
      <h2 className="etiquette">{nom}</h2>
      <span className="chiffre">
        {dernier(valeurs)}
        <small> {unite}</small>
      </span>
      <strong className="discret">{ecart(surSeptJours(valeurs))} sur 7 j</strong>
      <Tendance
        valeurs={valeurs}
        ton={ton}
        description={`${nom} sur 7 jours, de ${valeurs[0]} à ${dernier(valeurs)} ${unite}`}
      />
    </section>
  );
}
