import Link from "next/link";
import { Entete } from "@/composants/base";
import { Espadrille } from "@/composants/objets";

export default function Introuvable() {
  return (
    <>
      <Entete titre="Hors sentier" objet={<Espadrille />} />
      <div className="ecran-corps ecran-corps--etroit">
        <p>Cette page ou cette séance n’existe pas.</p>
        <div className="actions">
          <Link href="/" className="bouton">
            Retour à l’accueil
          </Link>
        </div>
      </div>
    </>
  );
}
