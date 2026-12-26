/** Sports de la table `sports`, plus le repos (absent de la base). */
export type CodeSport =
  | "trail"
  | "course"
  | "natation"
  | "muscu"
  | "velo"
  | "randonnee"
  | "autre";
export type TypeJour = CodeSport | "repos";

/** Couleurs du système de design : voir design/systeme/systeme-retro.md. */
export type Ton = "orange" | "moutarde" | "bleu" | "creme";
/** Chiffres qui ne comparent pas des sports : la couleur de l'écran, vive (valeur) ou claire (repère). */
export type TonNeutre = "valeur" | "milieu" | "repere";

export const NOMS_SPORT: Record<TypeJour, string> = {
  trail: "Trail",
  course: "Course",
  natation: "Natation",
  muscu: "Muscu",
  velo: "Vélo",
  randonnee: "Randonnée",
  autre: "Autre",
  repos: "Repos",
};

export const TONS_SPORT: Record<TypeJour, Ton> = {
  trail: "orange",
  course: "orange",
  natation: "moutarde",
  muscu: "bleu",
  velo: "moutarde",
  randonnee: "orange",
  autre: "creme",
  repos: "creme",
};

/** La montre peut noter une sortie en trail comme course ou randonnée. */
const A_PIED: readonly CodeSport[] = ["trail", "course", "randonnee"];

/** Vrai si deux séances peuvent être la même, malgré un nom de sport différent. */
export const memeFamille = (a: CodeSport, b: CodeSport) =>
  a === b || (A_PIED.includes(a) && A_PIED.includes(b));
