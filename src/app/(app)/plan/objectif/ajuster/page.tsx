import type { Metadata } from "next";
import { Suspense } from "react";
import { Attente, Entete } from "@/composants/base";
import { Kettlebell } from "@/composants/objets";
import { iaBranchee } from "@/integrations/claude/comprendre";
import { AvecContexte } from "../donnees";
import { Ajuster } from "./ajuster";

export const metadata: Metadata = { title: "Ajuster le plan" };

// L'IA peut prendre plusieurs secondes à répondre.
export const maxDuration = 60;

export default function PageAjuster() {
  return (
    <>
      <Entete surtitre="Ajuster le plan" titre="À ta mesure" objet={<Kettlebell />} exemple={false} />
      <Suspense fallback={<Attente />}>
        <AvecContexte>{(contexte) => <Ajuster contexte={contexte} ia={iaBranchee()} />}</AvecContexte>
      </Suspense>
    </>
  );
}
