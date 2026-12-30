import type { Metadata } from "next";
import { Suspense } from "react";
import { Attente, Entete } from "@/composants/base";
import { Chrono } from "@/composants/objets";
import { INTERVALLES_DEPART, lireIntervalles, type SportIntervalles } from "@/domaines/entrainements/intervalles";
import type { SeancePrevue } from "@/domaines/plans/prevue";
import { lireCalendrier } from "@/domaines/plans/prevues";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { noterPanne } from "@/lib/donnees";
import { Intervalles, type Depart } from "./intervalles";

export const metadata: Metadata = { title: "Intervalles" };

export default function PageIntervalles() {
  return (
    <>
      <Entete surtitre="Entraînement" titre="Intervalles" objet={<Chrono />} exemple={false} />
      <Suspense fallback={<Attente />}>
        <Contenu />
      </Suspense>
    </>
  );
}

const estSport = (s: string): s is SportIntervalles => ["trail", "course", "velo", "natation"].includes(s);

async function Contenu() {
  const aujourdhui = await lireAujourdhui();
  let prevues: SeancePrevue[] = [];
  try {
    const [jour] = await lireCalendrier(aujourdhui, 1, aujourdhui);
    prevues = jour.entrees.flatMap((e) => (e.prevue && e.statut !== "faite" ? [e.prevue] : []));
  } catch (e) {
    // Une séance commencée sur l'appareil doit rester accessible.
    await noterPanne("Intervalles", e);
  }
  const [prevu] = prevues.flatMap(({ sport, titre, details }): Depart[] => {
    const reglages = estSport(sport) ? lireIntervalles(details) : null;
    return reglages && estSport(sport) ? [{ prevu: true, sport, titre, details, reglages }] : [];
  });
  const depart: Depart = prevu ?? {
    prevu: false, sport: "course", titre: "Intervalles", details: "", reglages: INTERVALLES_DEPART,
  };
  return <Intervalles key={JSON.stringify(depart)} depart={depart} />;
}
