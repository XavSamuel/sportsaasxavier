import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Attente, Entete } from "@/composants/base";
import { Haltere } from "@/composants/objets";
import type { SeanceMuscu } from "@/domaines/entrainements/muscu";
import { lireHistorique } from "@/domaines/entrainements/series";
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
  await connection();
  // Sans historique, la séance gardée sur l'appareil doit rester accessible.
  const historique = await lireHistorique().catch((e): SeanceMuscu[] => {
    console.error("Muscu :", e);
    return [];
  });
  return <Muscu historique={historique} />;
}
