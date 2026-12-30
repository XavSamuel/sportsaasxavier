import "server-only";
import { validerPrevue, type ContenuPrevue, type ErreursPrevue, type SaisiePrevue } from "@/domaines/plans/prevue";
import { validerProgramme } from "@/domaines/plans/programme";

export const lire = (champs: FormData, nom: string) => {
  const valeur = champs.get(nom);
  return typeof valeur === "string" ? valeur : "";
};

function enObjet(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/** Relit et contrôle le formulaire de séance. `date` remplace le jour quand le formulaire n'en a pas. */
export function lireSeance(
  champs: FormData,
  date = lire(champs, "date"),
): { contenu: ContenuPrevue } | { erreurs: ErreursPrevue } {
  const saisie: SaisiePrevue = {
    sport: lire(champs, "sport"),
    titre: lire(champs, "titre"),
    date,
    heures: lire(champs, "heures"),
    minutes: lire(champs, "minutes"),
    distance: lire(champs, "distance"),
    denivele: lire(champs, "denivele"),
    details: lire(champs, "details"),
  };
  const brut = lire(champs, "programme");
  if (brut) {
    saisie.programme = validerProgramme(enObjet(brut));
    if (!saisie.programme) return { erreurs: { programme: "Vérifie les chiffres de ta séance." } };
  }
  return validerPrevue(saisie);
}
