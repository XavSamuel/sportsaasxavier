import { z } from "zod";
import { minutesSecondes } from "@/lib/formats";

export type SportIntervalles = "trail" | "course" | "velo" | "natation";

/** Ce qu'on règle avant de partir. 0 = étape sautée. */
export type ReglagesIntervalles = {
  echauffementS: number;
  fois: number;
  /** 0 : l'effort se compte en distance, on passe à la suite soi-même. */
  effortS: number;
  /** « 400 m » ; vide pour un effort au temps. */
  effortDistance: string;
  recupS: number;
  retourS: number;
  nomEffort: string;
};

export const INTERVALLES_DEPART: ReglagesIntervalles = {
  echauffementS: 600, fois: 6, effortS: 60, effortDistance: "", recupS: 60, retourS: 300, nomEffort: "Vite",
};

const DUREE = /(\d{1,2}):(\d{2})\b|(\d{1,3})\s*(?:min(?:utes?)?\b|['’′])\s*(\d{2}(?!\d|\s*(?:min|[x×*'’])))?|(\d{1,3})\s*(?:s(?:ec(?:ondes?)?)?\b|["″])/gi;

function durees(texte: string): number[] {
  return [...texte.matchAll(DUREE)].map((m) =>
    m[1] ? Number(m[1]) * 60 + Number(m[2]) : m[3] ? Number(m[3]) * 60 + Number(m[4] ?? 0) : Number(m[5]),
  );
}

const somme = (n: number[]) => n.reduce((a, b) => a + b, 0);

function nommer(texte: string): string {
  if (/c[ôo]te|mont[ée]e/i.test(texte)) return "Côte";
  if (/soutenu|seuil|tempo/i.test(texte)) return "Soutenu";
  return "Vite";
}

/**
 * Trouve les intervalles dans les détails écrits d'une séance : « 15 min facile ·
 * 6 × 3 min en côte, 3 min facile · 10 min facile ». Null s'il n'y en a pas. Le
 * texte est libre : l'écran montre toujours le résultat avant de partir.
 */
export function lireIntervalles(details: string): ReglagesIntervalles | null {
  const bloc = /\b(\d{1,2})\s*[x×*]\s*/i.exec(details);
  if (!bloc) return null;
  const suite = details.slice(bloc.index + bloc[0].length);
  const distance = /^(\d+(?:[.,]\d+)?)\s*(km|m)\b/i.exec(suite);
  const [premiere] = suite.matchAll(DUREE);
  const auTemps = premiere?.index === 0;
  if (!distance && !auTemps) return null;

  const effortS = auTemps ? durees(premiere[0])[0] : 0;
  const apres = suite.slice(auTemps ? premiere[0].length : distance![0].length);
  const restes = durees(apres);
  // Une seule durée après l'effort : une récup si elle est courte, sinon le retour au calme.
  const recupSeule = restes.length === 1 && restes[0] <= Math.min(299, Math.max(180, effortS));
  const recupS =
    restes.length > 1 || recupSeule ? restes[0] : Math.min(300, Math.max(120, effortS));
  return {
    echauffementS: somme(durees(details.slice(0, bloc.index))),
    fois: Math.min(40, Math.max(1, Number(bloc[1]))),
    effortS,
    effortDistance: auTemps ? "" : `${distance![1]} ${distance![2].toLowerCase()}`,
    recupS,
    retourS: restes.length > 1 ? somme(restes.slice(1)) : recupSeule ? 0 : somme(restes),
    nomEffort: nommer(suite.split(/[,;·\n]/)[0]),
  };
}

export type Etape = {
  genre: "echauffement" | "effort" | "recup" | "retour";
  nom: string;
  /** null : pas de minuterie, on appuie sur « Suivant ». */
  dureeS: number | null;
  /** « 3 / 6 » pendant les efforts et les récups. */
  rang: string;
};

/** Suite des étapes. Pas de récup après le dernier effort : la fin est déjà facile. */
export function etapes(r: ReglagesIntervalles): Etape[] {
  const liste: Etape[] = [];
  if (r.echauffementS > 0) {
    liste.push({ genre: "echauffement", nom: "Échauffement", dureeS: r.echauffementS, rang: "" });
  }
  for (let i = 1; i <= r.fois; i++) {
    const rang = `${i} / ${r.fois}`;
    liste.push({
      genre: "effort",
      nom: r.effortS > 0 ? r.nomEffort : r.effortDistance,
      dureeS: r.effortS > 0 ? r.effortS : null,
      rang,
    });
    if (i < r.fois && r.recupS > 0) liste.push({ genre: "recup", nom: "Récup", dureeS: r.recupS, rang });
  }
  if (r.retourS > 0) liste.push({ genre: "retour", nom: "Retour au calme", dureeS: r.retourS, rang: "" });
  return liste;
}

export type Avancement = {
  etape: number;
  /** Heure de départ de l'étape, en millisecondes. */
  depuis: number;
  /** Heure de la pause en cours. */
  pauseA: number | null;
  /** Temps des étapes déjà finies, sans les pauses. */
  ecouleMs: number;
};

/**
 * Passe les étapes dont le temps est écoulé. Tout part de l'heure : après un
 * écran verrouillé, on retombe sur la bonne étape, à la bonne seconde.
 */
export function avancer(a: Avancement, liste: Etape[], maintenant: number): Avancement {
  if (a.pauseA !== null) return a;
  let { etape, depuis, ecouleMs } = a;
  while (etape < liste.length) {
    const { dureeS } = liste[etape];
    if (dureeS === null || maintenant - depuis < dureeS * 1000) break;
    depuis += dureeS * 1000;
    ecouleMs += dureeS * 1000;
    etape++;
  }
  return etape === a.etape ? a : { ...a, etape, depuis, ecouleMs };
}

export const passer = (a: Avancement, maintenant: number): Avancement => ({
  etape: a.etape + 1,
  depuis: maintenant,
  pauseA: null,
  ecouleMs: a.ecouleMs + (a.pauseA ?? maintenant) - a.depuis,
});

export const basculerPause = (a: Avancement, maintenant: number): Avancement =>
  a.pauseA === null
    ? { ...a, pauseA: maintenant }
    : { ...a, pauseA: null, depuis: a.depuis + maintenant - a.pauseA };

/** Secondes à afficher : ce qui reste, ou le temps passé sans minuterie. */
export function secondesAffichees(a: Avancement, etape: Etape, maintenant: number): number {
  const passe = Math.max(0, (a.pauseA ?? maintenant) - a.depuis) / 1000;
  return etape.dureeS === null ? Math.floor(passe) : Math.max(0, Math.ceil(etape.dureeS - passe));
}

/** « 6 × 3:00 · récup 2:00 » */
export function resumerIntervalles(r: ReglagesIntervalles): string {
  const effort = r.effortS > 0 ? minutesSecondes(r.effortS) : r.effortDistance;
  return `${r.fois} × ${effort}${r.recupS > 0 && r.fois > 1 ? ` · récup ${minutesSecondes(r.recupS)}` : ""}`;
}

/** Où commencer une séance prévue ; null si l'app ne peut pas la guider. */
export function lienDepart(sport: string, details: string): string | null {
  if (sport === "muscu") return "/seances/muscu";
  const guidee = ["trail", "course", "velo", "natation"].includes(sport) && lireIntervalles(details);
  return guidee ? "/seances/intervalles" : null;
}

const SAISIE = z.object({
  cle: z.uuid(),
  sport: z.enum(["trail", "course", "velo", "natation"]),
  titre: z.string().trim().max(120),
  debut: z.iso.datetime(),
  dureeS: z.number().int().min(1).max(6 * 3600),
  resume: z.string().trim().max(200),
});
export type SaisieIntervalles = z.infer<typeof SAISIE>;

export function validerIntervalles(brut: unknown, maintenant: Date): SaisieIntervalles | null {
  const lu = SAISIE.safeParse(brut);
  if (!lu.success || Date.parse(lu.data.debut) > maintenant.getTime() + 5 * 60_000) return null;
  return lu.data;
}
