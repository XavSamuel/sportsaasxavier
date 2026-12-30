import type { Metadata } from "next";
import { Suspense } from "react";
import { Attente, Entete } from "@/composants/base";
import { Haltere } from "@/composants/objets";
import type { SeanceMuscu } from "@/domaines/entrainements/muscu";
import { lireHistorique } from "@/domaines/entrainements/series";
import { noterPanne } from "@/lib/donnees";
import { Muscu } from "./muscu";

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
  // Sans historique, la séance gardée sur l'appareil doit rester accessible.
  const historique = await lireHistorique().catch(async (e): Promise<SeanceMuscu[]> => {
    await noterPanne("Muscu", e);
    return [];
  });
  return <Muscu historique={historique} />;
}
