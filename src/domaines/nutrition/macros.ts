export type Macros = {
  kcal: number;
  proteinesG: number;
  glucidesG: number;
  lipidesG: number;
};

export type TypeRepas = "dejeuner" | "diner" | "souper" | "collation" | "effort";

/** Noms québécois des repas, avec leur article : « Ajouter au dîner ». */
export const REPAS: Record<TypeRepas, { nom: string; ajouterA: string }> = {
  dejeuner: { nom: "Déjeuner", ajouterA: "au déjeuner" },
  diner: { nom: "Dîner", ajouterA: "au dîner" },
  collation: { nom: "Collation", ajouterA: "à la collation" },
  souper: { nom: "Souper", ajouterA: "au souper" },
  effort: { nom: "Pendant l’effort", ajouterA: "pendant l’effort" },
};

export function lireTypeRepas(valeur: unknown): TypeRepas {
  return typeof valeur === "string" && Object.hasOwn(REPAS, valeur)
    ? (valeur as TypeRepas)
    : "collation";
}

/** Valeurs pour une portion, à partir des valeurs pour 100 g. */
export function macrosPourPortion(pour100g: Macros, grammes: number): Macros {
  const part = (valeur: number) => Math.round((valeur * grammes) / 100);
  return {
    kcal: part(pour100g.kcal),
    proteinesG: part(pour100g.proteinesG),
    glucidesG: part(pour100g.glucidesG),
    lipidesG: part(pour100g.lipidesG),
  };
}

export function additionner(liste: Macros[]): Macros {
  return liste.reduce(
    (total, m) => ({
      kcal: total.kcal + m.kcal,
      proteinesG: total.proteinesG + m.proteinesG,
      glucidesG: total.glucidesG + m.glucidesG,
      lipidesG: total.lipidesG + m.lipidesG,
    }),
    { kcal: 0, proteinesG: 0, glucidesG: 0, lipidesG: 0 },
  );
}

/** Recherche sans tenir compte des accents ni des majuscules. */
export function correspond(nom: string, recherche: string): boolean {
  const simplifier = (t: string) =>
    t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const cible = simplifier(nom);
  return simplifier(recherche)
    .split(/\s+/)
    .every((mot) => cible.includes(mot));
}
