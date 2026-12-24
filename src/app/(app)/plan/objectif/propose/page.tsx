import type { Metadata } from "next";
import { Suspense } from "react";
import { Attente, Entete } from "@/composants/base";
import { Haltere } from "@/composants/objets";
import { PLAN_PROPOSE } from "@/domaines/plans/exemples";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { PlanPropose } from "./plan-propose";

export const metadata: Metadata = { title: "Plan proposé" };

export default function PagePropose() {
  return (
    <>
      <Entete surtitre="Plan proposé · exemple" titre="Ton plan est prêt" objet={<Haltere />} />
      <Suspense fallback={<Attente />}>
        <Contenu />
      </Suspense>
    </>
  );
}

async function Contenu() {
  return <PlanPropose aujourdhui={await lireAujourdhui()} plan={PLAN_PROPOSE} />;
}
