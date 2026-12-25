/**
 * Lecture des réponses du MCP COROS. Elles sont écrites pour une IA : du texte
 * libre, sans format garanti. On n'y prend donc que le strict nécessaire
 * (identifiants, nom, adresse du fichier) ; tous les chiffres viennent du FIT.
 */

export type ActiviteCoros = {
  /** 18 chiffres : toujours en texte, un nombre JavaScript l'arrondirait. */
  id: string;
  codeSport: number;
  nom: string | null;
};

/** Le texte arrive parfois encodé en JSON (« "Sport Records…\n…" »). */
export function decoder(brut: string): string {
  const texte = brut.trim();
  if (!texte.startsWith('"')) return texte;
  try {
    const decode: unknown = JSON.parse(texte);
    return typeof decode === "string" ? decode : texte;
  } catch {
    return texte;
  }
}

const ID = /label_?id\W{1,6}(\d{6,})/gi;
const SPORT = /sport_?type\W{1,6}(\d+)/i;
const NOM = /\blocation"?\s*[:=]\s*"?([^"\n|]+)/i;
/** Début d'une activité numérotée : « 1. », « 2) », « #3 ». */
const NUMERO = /^\s*(?:\[?#?\d{1,3}[\].):]|#\d{1,3}\b)/m;

export function lireActivites(brut: string): ActiviteCoros[] {
  const texte = decoder(brut);
  const trouves = [...texte.matchAll(ID)];
  // Chaque activité occupe un bloc numéroté. À défaut de numéros, le bloc va
  // d'un identifiant au suivant.
  const numerotes = texte.split(new RegExp(`(?=${NUMERO.source})`, "m"));
  const parNumero = numerotes.filter((bloc) => [...bloc.matchAll(ID)].length === 1);
  const blocs =
    parNumero.length === trouves.length
      ? parNumero
      : trouves.map((t, i) => texte.slice(t.index, trouves[i + 1]?.index));

  const activites = new Map<string, ActiviteCoros>();
  for (const bloc of blocs) {
    const id = [...bloc.matchAll(ID)][0]?.[1];
    const sport = SPORT.exec(bloc)?.[1];
    if (!id || !sport) continue;
    const nom = NOM.exec(bloc)?.[1].trim();
    activites.set(id, { id, codeSport: Number(sport), nom: nom || null });
  }
  // Des identifiants sans sport lisible : le format a changé. Mieux vaut le
  // dire que d'ignorer des séances en silence.
  if (activites.size < new Set(trouves.map((t) => t[1])).size) {
    throw new Error("Liste d'activités COROS illisible : le format a changé.");
  }
  // Pas d'identifiant du tout : liste vide, ou format inconnu ?
  if (trouves.length === 0 && annonceDesActivites(texte)) {
    throw new Error("Liste d'activités COROS illisible : le format a changé.");
  }
  return [...activites.values()];
}

const annonceDesActivites = (texte: string) =>
  /\b[1-9]\d*\s+(?:records?|activit(?:y|ies))\b/i.test(texte) || NUMERO.test(texte);

export function lireAdresseFichier(brut: string): string | null {
  const adresses = decoder(brut)
    .replaceAll("\\/", "/")
    .replaceAll("\\u0026", "&")
    .match(/https:\/\/[^\s"'<>\\)\]]+/g);
  if (!adresses) return null;
  return adresses.find((a) => /\.fit\b/i.test(a)) ?? adresses[0];
}
