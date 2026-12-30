import type { ReactNode } from "react";
import type { Ton, TonNeutre } from "@/domaines/entrainements/sports";
import { pourcentage } from "@/lib/formats";

export function Rayures({ fines = false }: { fines?: boolean }) {
  return (
    <div aria-hidden="true" className={fines ? "rayures rayures--fines" : "rayures"}>
      <span className="fond-orange" />
      <span className="fond-moutarde" />
      <span className="fond-bleu" />
    </div>
  );
}

export function Entete({
  surtitre,
  titre,
  objet,
  exemple = true,
}: {
  surtitre?: ReactNode;
  titre: ReactNode;
  objet?: ReactNode;
  /** L'écran montre encore les chiffres des maquettes (voir domaines/<sujet>/exemples.ts). */
  exemple?: boolean;
}) {
  return (
    <header className="entete">
      <div className="entete-ligne">
        <div className="entete-textes">
          <p className="etiquette">{surtitre ?? "\u00a0"}</p>
          <h1>{titre}</h1>
        </div>
        <div className="entete-objet">{objet}</div>
      </div>
      <Rayures />
      {exemple ? (
        <p className="avis-exemple">
          Démo : chiffres d’exemple, rien n’est encore enregistré.
        </p>
      ) : null}
    </header>
  );
}

/** Grand chiffre avec son unité et son étiquette. */
export function Chiffre({
  valeur,
  unite,
  etiquette,
  taille = "m",
}: {
  valeur: ReactNode;
  unite?: string;
  etiquette: string;
  taille?: "s" | "m" | "l";
}) {
  return (
    <div className="chiffre-bloc">
      <span className={`chiffre chiffre--${taille}`}>
        {valeur}
        {unite ? <small> {unite}</small> : null}
      </span>
      <span className="etiquette">{etiquette}</span>
    </div>
  );
}

export function Barre({
  nom,
  valeur,
  cible,
  unite,
  ton,
}: {
  nom: string;
  valeur: number;
  cible: number;
  unite: string;
  ton: Ton;
}) {
  return (
    <div className="barre">
      <div className="barre-textes">
        <span>{nom}</span>
        <span className="discret">
          {valeur} / {cible} {unite}
        </span>
      </div>
      <Jauge part={pourcentage(valeur, cible)} ton={ton} />
    </div>
  );
}

/** Jauge horizontale ; `part` de 0 à 100. La valeur doit aussi être écrite à côté. */
export function Jauge({ part, ton }: { part: number; ton: Ton | TonNeutre | "raye" | "rouge" }) {
  return (
    <div className="jauge" aria-hidden="true">
      {part > 0 ? <div className={`fond-${ton}`} style={{ width: `${part}%` }} /> : null}
    </div>
  );
}

export function Legende({ entrees }: { entrees: { nom: string; ton: Ton | TonNeutre }[] }) {
  return (
    <ul className="legende">
      {entrees.map(({ nom, ton }) => (
        <li key={nom}>
          <span aria-hidden="true" className={`puce fond-${ton}`} />
          {nom}
        </li>
      ))}
    </ul>
  );
}

export function Recuperation({ score, grande = false }: { score: number; grande?: boolean }) {
  return (
    <div className={grande ? "medaille medaille--grande" : "medaille"}>
      <span className="chiffre">{score}</span>
    </div>
  );
}

/** Étapes du parcours « nouvel objectif ». */
export function Etapes({ etape, total = 3 }: { etape: number; total?: number }) {
  return (
    <div className="etapes" role="img" aria-label={`Étape ${etape} sur ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={i < etape ? "fond-accent" : undefined} />
      ))}
      <span className="etiquette etapes-texte">
        {etape}/{total}
      </span>
    </div>
  );
}

/** Contenu en cours de chargement : garde la forme des cartes. */
export function Attente() {
  return (
    <div className="ecran-corps ecran-corps--attente" role="status" aria-label="Chargement">
      <div className="attente" />
      <div className="attente" />
    </div>
  );
}
