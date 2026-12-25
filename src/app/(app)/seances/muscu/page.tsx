import type { Metadata } from "next";
import { Entete } from "@/composants/base";
import { Haltere } from "@/composants/objets";
import { SEANCE_MUSCU } from "@/domaines/entrainements/exemples";
import { SaisieMuscu } from "./saisie";

export const metadata: Metadata = { title: "Muscu" };

export default function PageMuscu() {
  return (
    <>
      <Entete surtitre="Muscu · en cours" titre={SEANCE_MUSCU.titre} objet={<Haltere />} />
      <SaisieMuscu exercicesPrevus={SEANCE_MUSCU.exercices} reposS={SEANCE_MUSCU.reposS} />
    </>
  );
}
