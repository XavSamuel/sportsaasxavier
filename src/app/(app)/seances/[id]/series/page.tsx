import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Attente, Entete } from "@/composants/base";
import { Haltere } from "@/composants/objets";
import { lireProgramme, preparerExercice, type Exercice } from "@/domaines/entrainements/muscu";
import { lireSeance } from "@/domaines/entrainements/seances";
import { lireHistorique } from "@/domaines/entrainements/series";
import { lireCalendrier } from "@/domaines/plans/prevues";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { dateLongue } from "@/lib/dates";
import { NOMS_SPORT } from "@/domaines/entrainements/sports";
import { CorrigerSeries } from "./corriger";

export const metadata: Metadata = { title: "Mes séries" };

export default function PageSeries({ params }: PageProps<"/seances/[id]/series">) {
  return (
    <Suspense
      fallback={
        <>
          <Entete titre="Mes séries" objet={<Haltere />} exemple={false} />
          <Attente />
        </>
      }
    >
      <Contenu params={params} />
    </Suspense>
  );
}

async function Contenu({ params }: { params: PageProps<"/seances/[id]/series">["params"] }) {
  const { id } = await params;
  const aujourdhui = await lireAujourdhui();
  const seance = await lireSeance(id);
  if (!seance || seance.sport !== "muscu") notFound();
  const [historique, [jour]] = await Promise.all([lireHistorique(), lireCalendrier(seance.date, 1, aujourdhui)]);
  const notee = historique.find((s) => s.id === id);
  const avant = historique.filter((s) => s.id !== id && s.date <= seance.date);
  const prevue = jour.entrees.find((e) => e.faite?.id === id)?.prevue;
  const exercices: Exercice[] = notee
    ? notee.exercices.map((e) => ({ ...e, note: "", series: e.series.map((s) => ({ ...s, faite: true })) }))
    : lireProgramme(prevue?.details ?? "").map((e) => preparerExercice(e, avant));
  const titre = seance.titre === NOMS_SPORT.muscu ? "" : seance.titre;
  return (
    <>
      <Entete surtitre={dateLongue(seance.date)} titre="Mes séries" objet={<Haltere />} exemple={false} />
      <CorrigerSeries
        key={JSON.stringify(exercices)}
        id={id}
        titre={notee ? titre : (prevue?.titre ?? titre)}
        exercices={exercices}
        historique={avant}
      />
    </>
  );
}
