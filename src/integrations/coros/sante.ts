/**
 * Synchro des mesures de santé. COROS renomme ses outils (17 décembre 2026) :
 * on lui demande sa liste et on essaie les noms connus.
 */
import { ajouterJours, dateDuJour } from "@/lib/dates";
import type { ClientMcp, Outil } from "./mcp";
import { lireActuelle, lireParJour, type CleMesure } from "./reponses-sante";

/** Maximum accepté par COROS pour la VFC : au-delà, on demande par tranches. */
const TRANCHE = 7;
const MAX_TEXTE = 3000;

type Essai = {
  outil: string;
  section?: string;
  /** Valeur cherchée dans la liste du paramètre `metric`, si l'outil en a un. */
  mesure?: RegExp;
  /** « dediee » : que cette mesure ; « resume » : plusieurs ; « actuelle » : sans dates. */
  forme: "dediee" | "resume" | "actuelle";
};

const resume = (mesure: RegExp): Essai => ({
  outil: "queryDailyHealthData",
  mesure,
  forme: "resume",
});

const SOURCES: { nom: string; cle: CleMesure; essais: Essai[] }[] = [
  {
    nom: "Sommeil",
    cle: "sommeilMin",
    essais: [
      { outil: "querySleepOverview", forme: "dediee" },
      { outil: "querySleepData", forme: "dediee" },
      resume(/sleep/i),
    ],
  },
  { nom: "VFC", cle: "vfcMs", essais: [{ outil: "querySleepHrv", forme: "dediee" }] },
  {
    nom: "FC repos",
    cle: "fcRepos",
    essais: [
      { outil: "queryRestingHeartRate", forme: "dediee" },
      resume(/heart/i),
      { outil: "queryEvoLab", section: "overview", forme: "actuelle" },
    ],
  },
  {
    nom: "Récupération",
    cle: "recuperation",
    essais: [
      { outil: "queryEvoLab", section: "recovery", forme: "actuelle" },
      { outil: "queryRecoveryStatus", forme: "actuelle" },
      { outil: "queryEvoLab", section: "overview", forme: "actuelle" },
    ],
  },
];

/** Réponses montrées dans les réglages, pour savoir quoi ajouter ensuite. */
const A_DECOUVRIR: { nom: string; essai: Essai }[] = [
  { nom: "Forme (pas encore utilisé)", essai: { outil: "queryEvoLab", section: "overview", forme: "actuelle" } },
  { nom: "Charge (pas encore utilisé)", essai: { outil: "queryEvoLab", section: "trainingLoad", forme: "actuelle" } },
  { nom: "Journée (pas encore utilisé)", essai: { outil: "queryDailyHealthData", forme: "resume" } },
];

export type MesuresJour = { date: string } & Partial<Record<CleMesure, number>>;

export type DepotSante = {
  /** Complète les jours déjà connus, sans effacer une mesure absente. */
  enregistrer(jours: MesuresJour[]): Promise<void>;
};

export type BilanSante = {
  /** Une ligne par mesure, avec le texte de COROS pour comprendre un oubli. */
  mesures: { nom: string; jours: number; reponse: string }[];
  autres: { nom: string; reponse: string }[];
};

/** Première valeur permise de `metric` qui convient ; undefined si aucune. */
function choisirMesure(outil: Outil, mesure?: RegExp): unknown {
  const schema = outil.inputSchema?.properties?.metric as
    | { enum?: unknown[]; items?: { enum?: unknown[] } }
    | undefined;
  const trouver = (valeurs?: unknown[]) =>
    valeurs?.find((v) => typeof v === "string" && mesure?.test(v));
  const dansListe = trouver(schema?.items?.enum);
  return trouver(schema?.enum) ?? (dansListe ? [dansListe] : undefined);
}

/** N'envoie que les paramètres que l'outil annonce. */
function parametres(outil: Outil, essai: Essai, debut: string, fin: string, jours: number) {
  const { properties = {}, required = [] } = outil.inputSchema ?? {};
  const possibles = {
    days: jours,
    startDate: debut.replaceAll("-", ""),
    endDate: fin.replaceAll("-", ""),
    metric: choisirMesure(outil, essai.mesure),
    section: essai.section,
  };
  return Object.fromEntries(
    Object.entries(possibles).filter(
      ([nom, v]) =>
        v !== undefined &&
        nom in properties &&
        // Chaque section a ses propres paramètres et peut refuser les autres.
        (!essai.section || nom === "section" || required.includes(nom)),
    ),
  );
}

export async function synchroniserSante(
  client: ClientMcp,
  depot: DepotSante,
  { jours, decouvrir = false }: { jours: number; decouvrir?: boolean },
  maintenant = () => Date.now(),
): Promise<BilanSante> {
  const fin = dateDuJour(new Date(maintenant()));
  const debut = ajouterJours(fin, 1 - jours);
  const outils = new Map((await client.listerOutils()).map((o) => [o.name, o]));
  const parDate = new Map<string, MesuresJour>();

  /** Texte de COROS, ou son refus. Null : outil absent. */
  async function interroger(essai: Essai): Promise<{ texte: string; refus: boolean } | null> {
    const outil = outils.get(essai.outil);
    if (!outil) return null;
    const demander = (d: string, f: string, n: number) =>
      client.appeler(outil.name, parametres(outil, essai, d, f, n));
    try {
      if (essai.outil !== "querySleepHrv" || jours <= TRANCHE) {
        try {
          return { texte: await demander(debut, fin, jours), refus: false };
        } catch (e) {
          if (jours <= TRANCHE || essai.section) throw e;
          // Peut-être trop de jours d'un coup.
          const texte = await demander(ajouterJours(fin, 1 - TRANCHE), fin, TRANCHE);
          return { texte, refus: false };
        }
      }
      const tranches = Array.from({ length: Math.ceil(jours / TRANCHE) }, (_, i) =>
        ajouterJours(fin, -i * TRANCHE),
      );
      const [recente, ...anciennes] = await Promise.allSettled(
        tranches.map((f) => demander(ajouterJours(f, 1 - TRANCHE), f, TRANCHE)),
      );
      if (recente.status === "rejected") throw recente.reason;
      const textes = anciennes.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
      return { texte: [recente.value, ...textes].join("\n\n"), refus: false };
    } catch (e) {
      return { texte: e instanceof Error ? e.message : String(e), refus: true };
    }
  }

  const etiqueter = ({ outil, section }: Essai, texte: string) =>
    `[${outil}${section ? ` ${section}` : ""}] ${texte.slice(0, MAX_TEXTE)}`;

  async function chercher({ nom, cle, essais }: (typeof SOURCES)[number]) {
    const reponses: string[] = [];
    for (const essai of essais) {
      const reponse = await interroger(essai);
      if (!reponse) continue;
      reponses.push(etiqueter(essai, reponse.texte));
      if (reponse.refus) continue;

      const lues =
        essai.forme === "actuelle"
          ? new Map([[fin, lireActuelle(cle, reponse.texte)]])
          : lireParJour(cle, reponse.texte, { dediee: essai.forme === "dediee" });
      const valides = [...lues].filter(([date, v]) => v !== null && date >= debut && date <= fin);
      if (valides.length === 0) continue;
      for (const [date, valeur] of valides) {
        parDate.set(date, { ...(parDate.get(date) ?? { date }), [cle]: valeur });
      }
      return { nom, jours: valides.length, reponse: reponses.at(-1) ?? "" };
    }
    const reponse =
      reponses.join("\n\n") ||
      `Aucun outil connu. COROS propose : ${[...outils.keys()].join(", ")}`;
    return { nom, jours: 0, reponse };
  }

  const [mesures, autres] = await Promise.all([
    Promise.all(SOURCES.map(chercher)),
    Promise.all(
      (decouvrir ? A_DECOUVRIR : []).map(async ({ nom, essai }) => {
        const reponse = await interroger(essai);
        return { nom, reponse: reponse ? etiqueter(essai, reponse.texte) : "Outil absent." };
      }),
    ),
  ]);

  if (parDate.size > 0) await depot.enregistrer([...parDate.values()]);
  return { mesures, autres };
}
