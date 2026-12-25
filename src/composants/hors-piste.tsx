import type { ReactNode } from "react";
import { Entete } from "./base";
import { Espadrille } from "./objets";

/** Page introuvable ou en panne : même cadre que le reste de l'app. */
export function HorsPiste({ titre, texte, children }: { titre: string; texte: string; children: ReactNode }) {
  return (
    <>
      <Entete titre={titre} objet={<Espadrille />} exemple={false} />
      <div className="ecran-corps ecran-corps--etroit">
        <p>{texte}</p>
        <div className="actions">{children}</div>
      </div>
    </>
  );
}
