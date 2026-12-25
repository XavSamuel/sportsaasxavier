import type { Metadata } from "next";
import { Suspense } from "react";
import { Attente, Entete } from "@/composants/base";
import { Chrono } from "@/composants/objets";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { Bilan } from "./bilan";

export const metadata: Metadata = { title: "Bilan de la semaine" };

export default function PageBilan() {
  return (
    <Suspense
      fallback={
        <>
          <Entete titre="Ton bilan" objet={<Chrono />} exemple={false} />
          <Attente />
        </>
      }
    >
      <Contenu />
    </Suspense>
  );
}

async function Contenu() {
  return <Bilan aujourdhui={await lireAujourdhui()} />;
}
