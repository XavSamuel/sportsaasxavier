import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Attente, Chiffre, Entete } from "@/composants/base";
import { IconeDroite, IconeGauche } from "@/composants/icones";
import { Kettlebell } from "@/composants/objets";
import { totauxCalendrier, type JourCalendrier } from "@/domaines/plans/calendrier";
import { lireCalendrier } from "@/domaines/plans/prevues";
import { lireAujourdhui } from "@/lib/aujourdhui";
import {
  ajouterJours,
  dateCourte,
  dateValide,
  debutDuMois,
  lundiDe,
  moisLong,
  numeroSemaine,
} from "@/lib/dates";
import { noterPanne } from "@/lib/donnees";
import { heuresMinutes } from "@/lib/formats";
import { CarteObjectif } from "./carte-objectif";
import { Mois } from "./mois";
import { CarteMontre } from "./montre/carte-montre";
import { Periode } from "./periode";
import { Semaine } from "./semaine";

export const metadata: Metadata = { title: "Plan" };

export default function PagePlan({ searchParams }: PageProps<"/plan">) {
  return (
    <Suspense
      fallback={
        <>
          <Entete titre="Le programme" objet={<Kettlebell />} exemple={false} />
          <Attente />
        </>
      }
    >
      <Programme searchParams={searchParams} />
    </Suspense>
  );
}

/** Période affichée, d'après l'adresse : une semaine, ou un mois entier. */
function lirePeriode(semaine: unknown, mois: unknown, aujourdhui: string) {
  if (typeof mois === "string") {
    const premier = dateValide(`${mois}-01`) ? `${mois}-01` : debutDuMois(aujourdhui);
    const suivant = debutDuMois(premier, 1);
    const debut = lundiDe(premier);
    // Des semaines complètes, jusqu'au dimanche qui suit la fin du mois.
    const fin = ajouterJours(lundiDe(ajouterJours(suivant, -1)), 6);
    const nombre = (Date.parse(fin) - Date.parse(debut)) / 86_400_000 + 1;
    return { vue: "mois" as const, premier, debut, nombre };
  }
  const jour =
    semaine === "prochaine"
      ? ajouterJours(aujourdhui, 7)
      : typeof semaine === "string" && dateValide(semaine)
        ? semaine
        : aujourdhui;
  return { vue: "semaine" as const, premier: jour, debut: lundiDe(jour), nombre: 7 };
}

const lienMois = (iso: string) => `/plan?mois=${iso.slice(0, 7)}`;
const lienSemaine = (iso: string) => `/plan?semaine=${iso}`;

async function Programme({ searchParams }: { searchParams: PageProps<"/plan">["searchParams"] }) {
  const { semaine, mois } = await searchParams;
  const aujourdhui = await lireAujourdhui();
  const { vue, premier, debut, nombre } = lirePeriode(semaine, mois, aujourdhui);

  let jours: JourCalendrier[] | null = null;
  try {
    jours = await lireCalendrier(debut, nombre, aujourdhui);
  } catch (e) {
    await noterPanne("Plan", e);
  }

  const enMois = vue === "mois";
  const avant = enMois ? lienMois(debutDuMois(premier, -1)) : lienSemaine(ajouterJours(debut, -7));
  const apres = enMois ? lienMois(debutDuMois(premier, 1)) : lienSemaine(ajouterJours(debut, 7));
  const enCours = enMois
    ? premier === debutDuMois(aujourdhui)
    : debut === lundiDe(aujourdhui);
  // En changeant de vue, on reste sur la même période.
  const versMois = lienMois(enCours ? aujourdhui : ajouterJours(debut, 3));
  const versSemaine = enCours ? "/plan" : lienSemaine(premier);

  return (
    <>
      <Entete
        surtitre={enMois ? "Ton calendrier" : `Semaine ${numeroSemaine(debut)}`}
        titre="Le programme"
        objet={<Kettlebell />}
        exemple={false}
      />
      <div className="ecran-corps">
        <section className="pile large">
          <nav aria-label="Vue du calendrier" className="segments">
            <Link prefetch href={enMois ? versSemaine : lienSemaine(debut)} className="segment" aria-current={enMois ? undefined : "page"}>
              <span>Semaine</span>
            </Link>
            <Link prefetch href={enMois ? lienMois(premier) : versMois} className="segment" aria-current={enMois ? "page" : undefined}>
              <span>Mois</span>
            </Link>
          </nav>
          <div className="cal-periode">
            <Link prefetch href={avant} className="bouton-carre" aria-label={enMois ? "Mois précédent" : "Semaine précédente"}>
              <IconeGauche />
            </Link>
            <div>
              <h2 className="titre-section">
                {enMois
                  ? moisLong(premier)
                  : `${dateCourte(debut)} au ${dateCourte(ajouterJours(debut, 6))}`}
              </h2>
              {enCours ? (
                <span className="discret">{enMois ? "Ce mois-ci" : "Cette semaine"}</span>
              ) : (
                <Link href={enMois ? lienMois(aujourdhui) : "/plan"} className="lien">
                  Revenir à aujourd’hui
                </Link>
              )}
            </div>
            <Link prefetch href={apres} className="bouton-carre" aria-label={enMois ? "Mois suivant" : "Semaine suivante"}>
              <IconeDroite />
            </Link>
          </div>
          <Periode vue={vue} debut={debut}>
            {jours === null ? (
              <p className="note">La base de données ne répond pas. Réessaie dans un instant.</p>
            ) : enMois ? (
              // La clé remet le jour choisi à zéro quand on change de mois.
              <Mois key={premier} jours={jours} mois={premier} aujourdhui={aujourdhui} />
            ) : (
              <>
                <Semaine key={debut} jours={jours} aujourdhui={aujourdhui} />
                <Totaux jours={jours} />
              </>
            )}
          </Periode>
        </section>
        {jours && !enMois ? <CarteMontre jours={jours} aujourdhui={aujourdhui} /> : null}
        <CarteObjectif aujourdhui={aujourdhui} />
      </div>
    </>
  );
}

function Totaux({ jours }: { jours: JourCalendrier[] }) {
  const t = totauxCalendrier(jours);
  return (
    <section className="carte" aria-label="Prévu et fait">
      <div className="trio">
        <Chiffre taille="s" valeur={heuresMinutes(t.dureePrevueS)} etiquette="Temps prévu" />
        <Chiffre taille="s" valeur={heuresMinutes(t.dureeFaiteS)} etiquette="Temps fait" />
        <Chiffre
          taille="s"
          valeur={t.prevues > 0 ? `${t.prevuesFaites} / ${t.prevues}` : t.faites}
          etiquette={t.prevues > 0 ? "Prévues faites" : "Séances faites"}
        />
      </div>
    </section>
  );
}
