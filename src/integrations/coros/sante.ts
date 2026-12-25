/**
 * Synchro des mesures de santé des 7 derniers jours. COROS renomme ses outils
 * (17 décembre 2026) : on lui demande sa liste et on essaie les noms connus.
 */
import { ajouterJours, dateDuJour } from "@/lib/dates";
import type { ClientMcp, Outil } from "./mcp";
import { lireActuelle, lireParJour, type CleMesure } from "./reponses-sante";

const JOURS = 7; // maximum accepté par COROS pour la VFC
const MAX_TEXTE = 3000;

type Essai = {
  outil: string;
  section?: string;
  /** « dediee » : que cette mesure ; « resume » : plusieurs ; « actuelle » : sans dates. */
  forme: "dediee" | "resume" | "actuelle";
};

const RESUME: Essai = { outil: "queryDailyHealthData", forme: "resume" };

const SOURCES: { nom: string; cle: CleMesure; essais: Essai[] }[] = [
  {
    nom: "Sommeil",
    cle: "sommeilMin",
    essais: [
      { outil: "querySleepOverview", forme: "dediee" },
      { outil: "querySleepData", forme: "dediee" },
      RESUME,
    ],
  },
  { nom: "VFC", cle: "vfcMs", essais: [{ outil: "querySleepHrv", forme: "dediee" }] },
  {
    nom: "FC repos",
    cle: "fcRepos",
    essais: [
      { outil: "queryRestingHeartRate", forme: "dediee" },
      RESUME,
      { outil: "queryEvoLab", section: "overview", forme: "actuelle" },
    ],
  },
  {
    nom: "Récupération",
    cle: "recuperation",
    essais: [
      { outil: "queryEvoLab", section: "recovery", forme: "actuelle" },
      { outil: "queryRecoveryStatus", forme: "actuelle" },
    ],
  },
];

export type MesuresJour = { date: string } & Partial<Record<CleMesure, number>>;

export type DepotSante = {
  /** Complète les jours déjà connus, sans effacer une mesure absente. */
  enregistrer(jours: MesuresJour[]): Promise<void>;
};

export type BilanSante = {
  /** Une ligne par mesure, avec le texte de COROS pour comprendre un oubli. */
  mesures: { nom: string; jours: number; reponse: string }[];
};

/** N'envoie que les paramètres que l'outil annonce. */
function parametres(outil: Outil, essai: Essai, debut: string, fin: string): object {
  const possibles = {
    days: JOURS,
    startDate: debut.replaceAll("-", ""),
    endDate: fin.replaceAll("-", ""),
    section: essai.section,
  };
  const annonces = outil.inputSchema?.properties ?? {};
  return Object.fromEntries(
    Object.entries(possibles).filter(([nom, v]) => v !== undefined && nom in annonces),
  );
}

export async function synchroniserSante(
  client: ClientMcp,
  depot: DepotSante,
  maintenant = () => Date.now(),
): Promise<BilanSante> {
  const fin = dateDuJour(new Date(maintenant()));
  const debut = ajouterJours(fin, 1 - JOURS);
  const outils = new Map((await client.listerOutils()).map((o) => [o.name, o]));
  const parDate = new Map<string, MesuresJour>();

  const mesures = await Promise.all(
    SOURCES.map(async ({ nom, cle, essais }) => {
      const reponses: string[] = [];
      for (const essai of essais) {
        const outil = outils.get(essai.outil);
        if (!outil) continue;
        let texte: string;
        try {
          texte = await client.appeler(outil.name, parametres(outil, essai, debut, fin));
        } catch (e) {
          reponses.push(`[${outil.name}] ${e instanceof Error ? e.message : String(e)}`);
          continue;
        }
        reponses.push(`[${outil.name}] ${texte.slice(0, MAX_TEXTE)}`);

        const lues =
          essai.forme === "actuelle"
            ? new Map([[fin, lireActuelle(cle, texte)]])
            : lireParJour(cle, texte, { dediee: essai.forme === "dediee" });
        const valides = [...lues].filter(([date, v]) => v !== null && date >= debut && date <= fin);
        if (valides.length === 0) continue;
        for (const [date, valeur] of valides) {
          parDate.set(date, { ...(parDate.get(date) ?? { date }), [cle]: valeur });
        }
        return { nom, jours: valides.length, reponse: reponses.at(-1) ?? "" };
      }
      return {
        nom,
        jours: 0,
        reponse:
          reponses.join("\n\n") ||
          `Aucun outil connu. COROS propose : ${[...outils.keys()].join(", ")}`,
      };
    }),
  );

  if (parDate.size > 0) await depot.enregistrer([...parDate.values()]);
  return { mesures };
}
