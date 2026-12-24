import type { Metadata } from "next";
import { Entete } from "@/composants/base";
import { Bidon } from "@/composants/objets";
import { Ajuster } from "./ajuster";

export const metadata: Metadata = { title: "Ajuster le plan" };

export default function PageAjuster() {
  return (
    <>
      <Entete surtitre="Ajuster le plan" titre="À ta mesure" objet={<Bidon />} />
      <Ajuster />
    </>
  );
}
