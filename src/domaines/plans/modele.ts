import { validerProgramme } from "./programme";
import type { ContenuPrevue, SeancePrevue } from "./prevue";

/** Contenu d'une séance de la bibliothèque : une séance prévue, sans jour. */
export type ContenuModele = Omit<ContenuPrevue, "date">;

/** Séance gardée dans la bibliothèque, à reprendre autant de fois qu'on veut. */
export type SeanceModele = ContenuModele & { id: string };

export const versModele = ({
  sport, titre, dureeS, distanceM, deniveleM, details, programme,
}: ContenuModele): ContenuModele => ({
  sport, titre, dureeS, distanceM, deniveleM, details,
  ...(programme ? { programme } : {}),
});

/** La séance de la bibliothèque, placée un jour donné. */
export const placer = (modele: SeanceModele, date: string): SeancePrevue => ({
  ...versModele(modele), id: "", date, faite: false,
});

/** Le formulaire arrondit la durée à la minute, et la base change l'ordre du JSON. */
const empreinte = (c: ContenuModele) =>
  JSON.stringify([
    c.sport, c.titre, Math.round(c.dureeS / 60), c.distanceM, c.deniveleM, c.details,
    c.programme ? validerProgramme(c.programme) : null,
  ]);

/** Celle qui a exactement le même contenu : la garder deux fois n'apporterait rien. */
export const trouverPareille = (modeles: SeanceModele[], contenu: ContenuModele): SeanceModele | null =>
  modeles.find((m) => empreinte(m) === empreinte(contenu)) ?? null;
