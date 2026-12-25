/**
 * Lecture des mesures de santé dans le texte du MCP COROS. Le format n'est pas
 * garanti : on ne garde un chiffre que s'il suit un nom connu, avec une valeur
 * plausible. Au moindre doute, on ne lit rien plutôt qu'un faux chiffre.
 */
import { decoder } from "./reponses";

export type CleMesure = "sommeilMin" | "vfcMs" | "fcRepos" | "recuperation";

type Regle = {
  /** Noms acceptés avant la valeur, du plus précis au plus général. */
  noms: RegExp[];
  /** Mots qui annoncent un autre chiffre : plage normale, moyenne, sieste… */
  exclus: RegExp;
  valeur: RegExp;
  convertir: (m: RegExpExecArray) => number;
  min: number;
  max: number;
};

/** Ni le début ni la fin d'une plage (« 40-60 ms »). */
const NOMBRE = String.raw`(?<![\d.]|\d\s*[-–~]\s*)(\d{1,3}(?:\.\d+)?)(?![\d.]|\s*[-–~]\s*\d)`;
/** L'unité est exigée, sauf juste après « : » ou « = ». */
const avecUnite = (unite: string) =>
  new RegExp(String.raw`${NOMBRE}\s*${unite}(?![a-z])|(?<=[:=]\s*"?)${NOMBRE}(?=\W*$)`, "i");
const nombreAvecUnite = (m: RegExpExecArray) => Math.round(Number(m[1] ?? m[2]));

const REGLES: Record<CleMesure, Regle> = {
  sommeilMin: {
    noms: [/main sleep/i, /sleep duration|total sleep/i, /^\W*sleep\W*$/i],
    exclus: /deep|light|\brem\b|nap|awake|score|target|goal|average|avg|period|window|start|\bend\b/i,
    valeur: /(\d{1,2})\s*h(?:ours?|rs?)?\b\s*(?:(\d{1,2})\s*m)?|(\d{1,2})h(\d{1,2})m|\b(\d{2,4})\s*min/i,
    convertir: (m) =>
      m[5] ? Number(m[5]) : Number(m[1] ?? m[3]) * 60 + Number(m[2] ?? m[4] ?? 0),
    min: 1, // 0 : nuit pas encore publiée
    max: 1440,
  },
  vfcMs: {
    noms: [/hrv|heart rate variability|average|avg|mean/i],
    exclus: /range|normal|baseline|\bmin|\bmax|lowest|highest|upper|lower|score|status|stress/i,
    valeur: avecUnite("ms"),
    convertir: nombreAvecUnite,
    min: 5,
    max: 300,
  },
  fcRepos: {
    noms: [/rest(?:ing)?[\s_]*(?:heart[\s_]*rate|hr\b|pulse)|\brhr\b/i],
    exclus: /range|normal|baseline|average|avg/i,
    valeur: avecUnite("bpm"),
    convertir: nombreAvecUnite,
    min: 25,
    max: 120,
  },
  recuperation: {
    noms: [/recovery/i],
    exclus: /time|level|hour|average|avg|-\s*$/i, // « -1% » : pas de mesure
    valeur: avecUnite("%"),
    convertir: nombreAvecUnite,
    min: 0,
    max: 100,
  },
};

function extraire(regle: Regle, segment: string, nomme: boolean): number | null {
  const m = regle.valeur.exec(segment);
  if (!m) return null;
  const avant = segment.slice(0, m.index);
  if (nomme ? regle.exclus.test(avant) : /[a-z\d]/i.test(avant)) return null;
  const valeur = regle.convertir(m);
  return valeur >= regle.min && valeur <= regle.max ? valeur : null;
}

const decouper = (texte: string) => texte.split(/[\n,;|()]/);

function lireNommee(cle: CleMesure, texte: string): number | null {
  const regle = REGLES[cle];
  for (const nom of regle.noms) {
    for (const segment of decouper(texte)) {
      const debut = regle.valeur.exec(segment)?.index;
      if (debut === undefined || !nom.test(segment.slice(0, debut))) continue;
      const valeur = extraire(regle, segment, true);
      if (valeur !== null) return valeur;
    }
  }
  return null;
}

/** Texte prêt à lire : une clé par ligne si c'est du JSON, sans précision entre parenthèses. */
export function preparer(brut: string): string {
  let texte = decoder(brut);
  if (/^[[{]/.test(texte)) {
    try {
      texte = JSON.stringify(JSON.parse(texte), null, 1);
    } catch {
      // Pas du JSON : on lit le texte tel quel.
    }
  }
  // « Main Sleep (asleep): 7h » : la précision entre parenthèses fait partie du nom.
  return texte
    .replace(/[^\S\n]*\([^()\n]*\)(?=\s*[:=])/g, "")
    .replace(/[^\S\n]*\((?:ms|bpm|%)\)/gi, "");
}

/**
 * Ligne qui ouvre un jour : « 2026-12-24: … », « 1. Date: 2026-12-24 »,
 * « "happenDay": 20261224 ». Ni une période (« … to … »), ni une heure.
 */
const JOUR =
  /^[^\w\n]*(?:\d{1,2}[.)]\s*)?(?:[a-z -]{0,20}(?:date|day|night)\W{1,4}(?:of )?)?(20\d\d)([-/.]?)(\d\d)\2(\d\d)(?!\d|[T ]*\d\d?:\d\d|\s*(?:to|~|–|—|-|→)\s*\d)/i;
const JOUR_SEMAINE = /^\W*(?:(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\b)?\W*/i;

/** Une valeur par jour. `dediee` : l'outil ne donne que cette mesure, donc
 * « 2026-12-24: 46 bpm » suffit, sans nom. */
export function lireParJour(
  cle: CleMesure,
  brut: string,
  { dediee }: { dediee: boolean },
): Map<string, number> {
  const blocs: { date: string; suite: string; lignes: string[] }[] = [];
  for (const ligne of preparer(brut).split(/\r?\n/)) {
    const m = JOUR.exec(ligne);
    if (m) {
      const suite = ligne.slice(m[0].length);
      blocs.push({ date: `${m[1]}-${m[3]}-${m[4]}`, suite, lignes: [suite] });
    } else {
      blocs.at(-1)?.lignes.push(ligne);
    }
  }
  const valeurs = new Map<string, number>();
  for (const { date, suite, lignes } of blocs) {
    if (valeurs.has(date)) continue;
    const seule = decouper(suite.replace(JOUR_SEMAINE, ""))[0];
    const valeur =
      lireNommee(cle, lignes.join("\n")) ??
      (dediee ? extraire(REGLES[cle], seule, false) : null);
    if (valeur !== null) valeurs.set(date, valeur);
  }
  return valeurs;
}

/** Valeur du moment, dans une réponse sans dates. */
export const lireActuelle = (cle: CleMesure, brut: string) => lireNommee(cle, preparer(brut));
