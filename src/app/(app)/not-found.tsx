import Link from "next/link";
import { HorsPiste } from "@/composants/hors-piste";

export default function Introuvable() {
  return (
    <HorsPiste titre="Hors sentier" texte="Cette page ou cette séance n’existe pas.">
      <Link href="/" className="bouton">Retour à l’accueil</Link>
    </HorsPiste>
  );
}
