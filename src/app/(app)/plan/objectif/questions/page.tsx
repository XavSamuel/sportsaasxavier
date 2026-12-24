import type { Metadata } from "next";
import { Entete } from "@/composants/base";
import { Chaussette } from "@/composants/objets";
import { Questions } from "./questions";

export const metadata: Metadata = { title: "Quelques questions" };

export default function PageQuestions() {
  return (
    <>
      <Entete surtitre="Quelques questions" titre={<><span className="insecable">Parle-moi</span> de toi</>} objet={<Chaussette />} />
      <Questions />
    </>
  );
}
