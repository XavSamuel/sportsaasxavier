/**
 * DONNÉES D'EXEMPLE, reprises des maquettes. À remplacer par la lecture des
 * tables `repas`, `aliments`, `recettes` et `objectifs_nutrition`.
 */
import { additionner, type Macros, type TypeRepas } from "./macros";

export type RepasDuJour = { type: TypeRepas; elements: string[]; macros: Macros };
export type JourneeNutrition = {
  typeJournee: string;
  cible: Macros;
  mange: Macros;
  repas: RepasDuJour[];
  astuce: string;
};

const RIEN: Macros = { kcal: 0, proteinesG: 0, glucidesG: 0, lipidesG: 0 };

export async function lireJournee(): Promise<JourneeNutrition> {
  const repas: RepasDuJour[] = [
    {
      type: "dejeuner",
      elements: ["Gruau, banane, beurre d’arachide", "Café au lait"],
      macros: { kcal: 620, proteinesG: 36, glucidesG: 88, lipidesG: 20 },
    },
    {
      type: "diner",
      elements: ["Bol riz, poulet, légumes", "Yogourt grec"],
      macros: { kcal: 800, proteinesG: 60, glucidesG: 92, lipidesG: 28 },
    },
    { type: "collation", elements: [], macros: RIEN },
    { type: "souper", elements: [], macros: RIEN },
  ];
  return {
    typeJournee: "Jour de sortie longue",
    cible: { kcal: 2900, proteinesG: 150, glucidesG: 400, lipidesG: 85 },
    mange: additionner(repas.map((r) => r.macros)),
    repas,
    astuce: "Sortie longue : garde des glucides pour le souper, il t’en reste plus de la moitié.",
  };
}

export type Aliment = {
  id: string;
  nom: string;
  detail: string;
  /** Portion proposée au départ, en grammes. */
  portionG: number;
  pour100g: Macros;
  liste: ("recents" | "favoris" | "recettes")[];
};

export const ALIMENTS: Aliment[] = [
  { id: "yogourt-2", nom: "Yogourt grec nature 2 %", detail: "Exemple · Open Food Facts", portionG: 175, pour100g: { kcal: 97, proteinesG: 10.3, glucidesG: 4, lipidesG: 4 }, liste: ["recents", "favoris"] },
  { id: "yogourt-0", nom: "Yogourt grec 0 % vanille", detail: "Exemple · Open Food Facts", portionG: 100, pour100g: { kcal: 78, proteinesG: 8, glucidesG: 11, lipidesG: 0 }, liste: ["recents"] },
  { id: "yogourt-10", nom: "Yogourt grec 10 %", detail: "Exemple · Open Food Facts", portionG: 100, pour100g: { kcal: 133, proteinesG: 6, glucidesG: 4.5, lipidesG: 10 }, liste: ["recents"] },
  { id: "bol", nom: "Mon bol yogourt-granola", detail: "Recette · 1 bol", portionG: 300, pour100g: { kcal: 137, proteinesG: 7, glucidesG: 17, lipidesG: 4.5 }, liste: ["recettes", "favoris"] },
];
