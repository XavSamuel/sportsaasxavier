import type { Metadata } from "next";
import { Entete } from "@/composants/base";
import { Chrono } from "@/composants/objets";
import { Intervalles } from "./intervalles";

export const metadata: Metadata = { title: "Intervalles" };

export default function PageIntervalles() {
  return (
    <>
      <Entete surtitre="Entraînement" titre="Intervalles" objet={<Chrono />} exemple={false} />
      <Intervalles />
    </>
  );
}
