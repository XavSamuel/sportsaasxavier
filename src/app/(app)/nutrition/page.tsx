import type { Metadata } from "next";
import Link from "next/link";
import { Entete } from "@/composants/base";
import { ActionAVenir } from "@/composants/controles";
import { AnneauxMacros } from "@/composants/graphiques";
import { IconePlus } from "@/composants/icones";
import { Bidon, Pomme } from "@/composants/objets";
import { lireJournee, type RepasDuJour } from "@/domaines/nutrition/exemples";
import { REPAS } from "@/domaines/nutrition/macros";
import { nombre } from "@/lib/formats";

export const metadata: Metadata = { title: "Nutrition" };

export default async function PageNutrition() {
  const { typeJournee, cible, mange, repas, astuce } = await lireJournee();
  const macros = [
    { nom: "Protéines", valeur: mange.proteinesG, cible: cible.proteinesG, ton: "valeur" },
    { nom: "Glucides", valeur: mange.glucidesG, cible: cible.glucidesG, ton: "milieu" },
    { nom: "Lipides", valeur: mange.lipidesG, cible: cible.lipidesG, ton: "repere" },
  ];
  return (
    <>
      <Entete
        surtitre={typeJournee}
        titre="Le carburant"
        objet={
          <>
            <Pomme />
            <Bidon />
          </>
        }
      />
      <div className="ecran-corps theme-moutarde">
        <div className="pile pile--large">
          <section className="carte carte--ligne" aria-label="Macros du jour">
            <AnneauxMacros mange={mange} cible={cible} />
            <div className="pile">
              <div className="chiffre-bloc">
                <span className="chiffre">{nombre(mange.kcal)}</span>
                <span className="etiquette">sur {nombre(cible.kcal)} kcal</span>
              </div>
              <ul className="pile">
                {macros.map((m) => (
                  <li key={m.nom}>
                    <span className="legende-nom">
                      <span className={`puce fond-${m.ton}`} aria-hidden="true" />
                      {m.nom}
                    </span>
                    <span className="chiffre" style={{ fontSize: 18 }}>
                      {m.valeur}
                      <small className="discret"> / {m.cible} g</small>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
          <div className="actions">
            <ActionAVenir message="Pas encore branché : le scan de code-barres arrive à l’étape Nutrition.">
              Scanner un code-barres
            </ActionAVenir>
            <Link href="/nutrition/ajouter" className="bouton bouton--second">
              Chercher
            </Link>
          </div>
        </div>

        <div className="pile pile--large">
          <section className="carte carte--pleine">
            <div className="bandeau fond-moutarde">
              <h2>Repas du jour</h2>
              <span>{nombre(mange.kcal)} kcal</span>
            </div>
            {repas.map((r) => (
              <LigneRepas key={r.type} repas={r} />
            ))}
          </section>
          <section className="carte carte--ligne">
            <h2>Astuce</h2>
            <p>{astuce}</p>
          </section>
        </div>
      </div>
    </>
  );
}

function LigneRepas({ repas }: { repas: RepasDuJour }) {
  const { nom, ajouterA } = REPAS[repas.type];
  return (
    <div className="ligne">
      <div className="ligne-textes">
        <h3 className="titre-section" style={{ fontSize: 13 }}>
          {nom}
        </h3>
        {repas.elements.length > 0 ? (
          <ul className="liste-puces">
            {repas.elements.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        ) : (
          <p className="discret">Rien encore</p>
        )}
      </div>
      {repas.elements.length > 0 ? (
        <span className="chiffre" style={{ fontSize: 16 }}>
          {nombre(repas.macros.kcal)}
          <small> kcal</small>
        </span>
      ) : null}
      <Link
        href={`/nutrition/ajouter?repas=${repas.type}`}
        className="bouton-rond"
        aria-label={`Ajouter ${ajouterA}`}
      >
        <IconePlus />
      </Link>
    </div>
  );
}
