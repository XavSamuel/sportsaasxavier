import type { Metadata } from "next";
import { Suspense } from "react";
import { Attente, Entete } from "@/composants/base";
import { Haltere } from "@/composants/objets";
import { lireProgramme, preparerExercice, type SeanceMuscu } from "@/domaines/entrainements/muscu";
import { lireHistorique } from "@/domaines/entrainements/series";
import { lireCalendrier } from "@/domaines/plans/prevues";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { dateCourte } from "@/lib/dates";
import { noterPanne } from "@/lib/donnees";
import { Muscu, type Programme } from "./muscu";

export const metadata: Metadata = { title: "Muscu" };

export default function PageMuscu() {
  return (
    <>
      <Entete surtitre="Entraînement" titre="Muscu" objet={<Haltere />} exemple={false} />
      <Suspense fallback={<Attente />}>
        <Contenu />
      </Suspense>
    </>
  );
}

async function Contenu() {
  const aujourdhui = await lireAujourdhui();
  let historique: SeanceMuscu[] = [];
  let programmes: Programme[] = [];
  let panne = false;
  try {
    const [passe, [jour]] = await Promise.all([lireHistorique(), lireCalendrier(aujourdhui, 1, aujourdhui)]);
    historique = passe;
    programmes = choisirProgrammes(
      historique,
      jour.entrees.flatMap((e) => (e.prevue?.sport === "muscu" && e.statut !== "faite" ? [e.prevue] : [])),
    );
  } catch (e) {
    // Une séance commencée sur l'appareil doit rester accessible.
    await noterPanne("Muscu", e);
    panne = true;
  }
  return <Muscu programmes={programmes} historique={historique} panne={panne} />;
}

/** La séance prévue aujourd'hui, puis les dernières faites, sans répéter un même nom. */
function choisirProgrammes(historique: SeanceMuscu[], prevues: { id: string; titre: string; details: string }[]): Programme[] {
  const vus = new Set(prevues.map((p) => p.titre));
  const nouveaux = historique.filter((s) => !vus.has(s.titre) && vus.add(s.titre)).slice(0, 3);
  return [
    ...prevues.map((p) => ({
      id: `p${p.id}`,
      titre: p.titre,
      quand: "Prévue aujourd’hui",
      details: p.details,
      exercices: lireProgramme(p.details).map((e) => preparerExercice(e, historique)),
    })),
    ...nouveaux.map((s) => ({
      id: `f${s.id}`,
      titre: s.titre,
      quand: `Refaire celle du ${dateCourte(s.date)}`,
      details: "",
      exercices: s.exercices.map((e) => preparerExercice(e, historique)),
    })),
  ];
}
