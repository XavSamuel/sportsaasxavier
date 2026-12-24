import Link from "next/link";
import { Chiffre, Entete } from "@/composants/base";
import { IconeCoche, IconeCroix } from "@/composants/icones";
import { Chrono } from "@/composants/objets";
import { TONS_SPORT } from "@/domaines/entrainements/sports";
import { lireSemaine, lireVariationCharge } from "@/domaines/plans/exemples";
import { totauxSemaine, type JourDeSemaine } from "@/domaines/plans/semaine";
import { JOURS, dateLongue, lundiDe, rangDuJour } from "@/lib/dates";
import { ecart, nombre } from "@/lib/formats";
import { CarteObjectif } from "../plan/carte-objectif";
import { Ressenti } from "./ressenti";

const ETATS = {
  faite: "fait",
  sautee: "sauté",
  aujourdhui: "aujourd’hui",
  prevue: "à venir",
} as const;

/** Bilan de la semaine : c'est aussi l'accueil du dimanche. */
export async function Bilan({ aujourdhui }: { aujourdhui: string }) {
  const [semaine, charge] = await Promise.all([
    lireSemaine(lundiDe(aujourdhui), aujourdhui),
    lireVariationCharge(),
  ]);
  const totaux = totauxSemaine(semaine);
  const dimanche = rangDuJour(aujourdhui) === 6;

  return (
    <>
      <Entete
        surtitre={dateLongue(aujourdhui)}
        titre={dimanche ? "Bon dimanche !" : "Ton bilan"}
        objet={<Chrono />}
      />
      <div className="ecran-corps">
        <section className="carte carte--pleine large">
          <div className="bandeau fond-bleu">
            <h2>Bilan de la semaine</h2>
            <span>
              {totaux.faites} / {totaux.prevues} faites
            </span>
          </div>
          <div className="carte-corps">
            <ul className="semaine-ronds">
              {semaine.map((jour, i) => (
                <li key={jour.date}>
                  <Rond jour={jour} />
                  <span aria-hidden="true">{JOURS[i].initiale}</span>
                  <span className="lecteur-ecran">
                    {JOURS[i].nom} : {jour.titre}, {ETATS[jour.statut]}
                  </span>
                </li>
              ))}
            </ul>
            <div className="trio">
              <Chiffre taille="s" valeur={nombre(totaux.distanceM / 1000, 1)} unite="km" etiquette="Distance" />
              <Chiffre taille="s" valeur={nombre(totaux.deniveleM)} unite="m" etiquette="D+" />
              <Chiffre taille="s" valeur={ecart(charge)} unite="%" etiquette="Charge" />
            </div>
            <p>{commenter(semaine)}</p>
          </div>
        </section>

        <Ressenti />
        <CarteObjectif aujourdhui={aujourdhui} />

        <div className="actions large">
          <Link href="/plan?semaine=prochaine" className="bouton">
            Planifier la semaine prochaine
          </Link>
        </div>
      </div>
    </>
  );
}

function Rond({ jour }: { jour: JourDeSemaine }) {
  if (jour.statut === "faite") {
    return (
      <span aria-hidden="true" className={`rond rond--grand fond-${TONS_SPORT[jour.sport]}`}>
        <IconeCoche />
      </span>
    );
  }
  return (
    <span aria-hidden="true" className="rond rond--grand rond--vide">
      {jour.statut === "sautee" ? <IconeCroix /> : null}
    </span>
  );
}

function commenter(semaine: JourDeSemaine[]): string {
  const sautees = semaine
    .map((jour, i) => ({ jour, nom: JOURS[i].nom }))
    .filter(({ jour }) => jour.statut === "sautee");
  if (sautees.length === 0) return "Rien de sauté jusqu’ici. Continue comme ça.";
  const liste = sautees.map(({ jour, nom }) => `${jour.titre} (${nom})`).join(", ");
  return `Sauté cette semaine : ${liste}. Le reste est fait ou à venir.`;
}
