import type { Metadata } from "next";
import { Suspense } from "react";
import { Attente, Entete } from "@/composants/base";
import { Kettlebell } from "@/composants/objets";
import { AvecContexte } from "../donnees";
import { PlanPropose } from "./plan-propose";

export const metadata: Metadata = { title: "Plan proposé" };

export default function PagePropose() {
  return (
    <>
      <Entete surtitre="Plan proposé" titre="Ton plan est prêt" objet={<Kettlebell />} exemple={false} />
      <Suspense fallback={<Attente />}>
        <AvecContexte>{(contexte) => <PlanPropose contexte={contexte} />}</AvecContexte>
      </Suspense>
    </>
  );
}
