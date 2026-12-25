import type { Metadata } from "next";
import { Suspense } from "react";
import { Attente, Entete } from "@/composants/base";
import { Kettlebell } from "@/composants/objets";
import { AvecContexte } from "../donnees";
import { Questions } from "./questions";

export const metadata: Metadata = { title: "Quelques questions" };

export default function PageQuestions() {
  return (
    <>
      <Entete
        surtitre="Quelques questions"
        titre={<><span className="insecable">Parle-moi</span> de toi</>}
        objet={<Kettlebell />}
        exemple={false}
      />
      <Suspense fallback={<Attente />}>
        <AvecContexte>{({ niveau }) => <Questions niveau={niveau} />}</AvecContexte>
      </Suspense>
    </>
  );
}
