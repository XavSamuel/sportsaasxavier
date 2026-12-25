"use client";

import { useState } from "react";
import { ActionAVenir, Segments } from "@/composants/controles";
import { IconeCodeBarres, IconeLoupe, IconeMoins, IconePlus } from "@/composants/icones";
import type { Aliment } from "@/domaines/nutrition/exemples";
import { correspond, macrosPourPortion } from "@/domaines/nutrition/macros";
import { nombre } from "@/lib/formats";

type Liste = Aliment["liste"][number];
const PAS_G = 25;

export function RechercheAliment({
  aliments,
  ajouterA,
}: {
  aliments: Aliment[];
  ajouterA: string;
}) {
  const [recherche, setRecherche] = useState("");
  const [liste, setListe] = useState<Liste>("recents");
  const [choisi, setChoisi] = useState<Aliment | null>(null);
  const [portionG, setPortionG] = useState(100);

  const enRecherche = recherche.trim() !== "";
  const resultats = aliments.filter(
    (a) =>
      a.id !== choisi?.id &&
      (enRecherche ? correspond(a.nom, recherche.trim()) : a.liste.includes(liste)),
  );

  function choisir(aliment: Aliment) {
    setChoisi(aliment);
    setPortionG(aliment.portionG);
  }

  return (
    <div className="ecran-corps ecran-corps--etroit theme-moutarde">
      <div className="actions recherche">
        <label className="recherche-champ">
          <IconeLoupe />
          <input
            className="saisie"
            type="search"
            aria-label="Rechercher un aliment"
            placeholder="Ex. : yogourt grec"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
          />
        </label>
        <ActionAVenir
          etiquette="Scanner un code-barres"
          className="bouton bouton--icone"
          message="Pas encore branché : le scan de code-barres arrive à l’étape Nutrition."
        >
          <IconeCodeBarres />
        </ActionAVenir>
      </div>

      <Segments<Liste>
        legende="Liste d’aliments"
        legendeCachee
        valeur={enRecherche ? null : liste}
        onChange={(l) => {
          setListe(l);
          setRecherche("");
        }}
        options={[
          { valeur: "recents", nom: "Récents" },
          { valeur: "favoris", nom: "Favoris" },
          { valeur: "recettes", nom: "Recettes" },
        ]}
      />

      {choisi ? (
        <AlimentChoisi
          key={choisi.id}
          aliment={choisi}
          portionG={portionG}
          onPortion={setPortionG}
          ajouterA={ajouterA}
        />
      ) : null}

      <section className="carte carte--pleine">
        <div className="ligne">
          <h2 className="etiquette">
            {choisi ? "Autres résultats" : enRecherche ? "Résultats" : "Choisis un aliment"}
          </h2>
        </div>
        {resultats.map((a) => (
          <div key={a.id} className="ligne">
            <div className="ligne-textes">
              <strong>{a.nom}</strong>
              <p className="discret">
                {a.detail} · {a.portionG} g
              </p>
            </div>
            <span className="chiffre" style={{ fontSize: 15 }}>
              {macrosPourPortion(a.pour100g, a.portionG).kcal}
              <small> kcal</small>
            </span>
            <button type="button" className="bouton-rond" aria-label={`Choisir ${a.nom}`} onClick={() => choisir(a)}>
              <IconePlus />
            </button>
          </div>
        ))}
        {resultats.length === 0 ? (
          <p className="ligne ligne--separee">
            {enRecherche
              ? `Rien pour « ${recherche.trim()} ». La démo ne contient que quelques yogourts.`
              : "Rien d’autre dans cette liste."}
          </p>
        ) : null}
      </section>
    </div>
  );
}

function AlimentChoisi({
  aliment,
  portionG,
  onPortion,
  ajouterA,
}: {
  aliment: Aliment;
  portionG: number;
  onPortion: (grammes: number) => void;
  ajouterA: string;
}) {
  const macros = macrosPourPortion(aliment.pour100g, portionG);
  const tuiles = [
    { nom: "kcal", valeur: nombre(macros.kcal), ton: "" },
    { nom: "Prot.", valeur: `${macros.proteinesG} g`, ton: "fond-valeur" },
    { nom: "Gluc.", valeur: `${macros.glucidesG} g`, ton: "fond-milieu" },
    { nom: "Lip.", valeur: `${macros.lipidesG} g`, ton: "fond-repere" },
  ];
  return (
    <section className="carte carte--accent">
      <div className="rangee">
        <div>
          <h2 style={{ font: "inherit", fontWeight: 800, fontSize: 17 }}>{aliment.nom}</h2>
          <p className="discret">{aliment.detail}</p>
        </div>
        <span className="pastille">Choisi</span>
      </div>
      <div className="portion">
        <span className="question">Portion</span>
        <button
          type="button"
          className="bouton-carre"
          aria-label={`Enlever ${PAS_G} grammes`}
          disabled={portionG <= PAS_G}
          onClick={() => onPortion(portionG - PAS_G)}
        >
          <IconeMoins />
        </button>
        <span className="chiffre" aria-live="polite">
          {portionG}
          <small> g</small>
        </span>
        <button
          type="button"
          className="bouton-carre"
          aria-label={`Ajouter ${PAS_G} grammes`}
          onClick={() => onPortion(portionG + PAS_G)}
        >
          <IconePlus />
        </button>
      </div>
      <div className="tuiles">
        {tuiles.map((t) => (
          <div key={t.nom} className={t.ton}>
            <span className="chiffre">{t.valeur}</span>
            <span>{t.nom}</span>
          </div>
        ))}
      </div>
      <div className="actions">
        <ActionAVenir message="Pas encore branché : l’ajout au repas sera enregistré à l’étape Nutrition.">
          Ajouter {ajouterA}
        </ActionAVenir>
      </div>
    </section>
  );
}
