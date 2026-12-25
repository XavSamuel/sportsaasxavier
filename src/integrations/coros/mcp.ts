/** Appels aux outils du MCP COROS (JSON-RPC sur HTTP, sans session). */
import { AutorisationRefusee, adresseMcp } from "./oauth";

const VERSION_PROTOCOLE = "2025-06-18";
const DELAI_MS = 30_000;

/** COROS a répondu, mais par une erreur (quota atteint, activité sans fichier…). */
export class ErreurOutil extends Error {}

export type AppelerOutil = (nom: string, parametres: object) => Promise<string>;

export type Outil = {
  name: string;
  inputSchema?: { properties?: Record<string, unknown>; required?: string[] };
};

export type ClientMcp = { appeler: AppelerOutil; listerOutils: () => Promise<Outil[]> };

type ReponseRpc = {
  id?: number;
  error?: { message?: string };
  result?: {
    isError?: boolean;
    content?: { type: string; text?: string }[];
    tools?: Outil[];
    nextCursor?: string;
  };
};

/** La réponse est du JSON simple ou un flux d'évènements qui le contient. */
export function lireReponseRpc(corps: string, typeMime: string, id: number): ReponseRpc {
  if (!typeMime.includes("text/event-stream")) return JSON.parse(corps) as ReponseRpc;
  const messages = corps
    .split(/\r?\n\r?\n/)
    .map((evenement) =>
      evenement
        .split(/\r?\n/)
        .filter((ligne) => ligne.startsWith("data:"))
        .map((ligne) => ligne.slice(5).trimStart())
        .join("\n"),
    )
    .filter(Boolean)
    .map((donnees) => JSON.parse(donnees) as ReponseRpc);
  const reponse = messages.find((m) => m.id === id);
  if (!reponse) throw new Error("Réponse de COROS vide.");
  return reponse;
}

export function clientMcp(emetteur: string, jetonAcces: string): ClientMcp {
  let dernierId = 0;

  async function envoyer(methode: string, params: object): Promise<ReponseRpc> {
    const id = ++dernierId;
    const reponse = await fetch(adresseMcp(emetteur), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${jetonAcces}`,
        Accept: "application/json, text/event-stream",
        "Content-Type": "application/json",
        "MCP-Protocol-Version": VERSION_PROTOCOLE,
      },
      body: JSON.stringify({ jsonrpc: "2.0", id, method: methode, params }),
      signal: AbortSignal.timeout(DELAI_MS),
    });
    if (reponse.status === 401) {
      throw new AutorisationRefusee("COROS demande de te reconnecter.");
    }
    if (!reponse.ok) throw new Error(`COROS ne répond pas bien (${reponse.status}).`);
    const type = reponse.headers.get("content-type") ?? "";
    const message = lireReponseRpc(await reponse.text(), type, id);
    if (message.error) throw new Error(`COROS : ${message.error.message ?? "erreur"}`);
    return message;
  }

  let ouverture: Promise<unknown> | undefined;

  const ouvrir = () =>
    (ouverture ??= envoyer("initialize", {
      protocolVersion: VERSION_PROTOCOLE,
      capabilities: {},
      clientInfo: { name: "sport-app-perso", version: "1.0.0" },
    }));

  async function appeler(nom: string, parametres: object): Promise<string> {
    await ouvrir();
    const { result } = await envoyer("tools/call", { name: nom, arguments: parametres });
    const texte = (result?.content ?? []).map((c) => c.text ?? "").join("\n");
    if (result?.isError) throw new ErreurOutil(texte.slice(0, 300) || "Erreur COROS.");
    return texte;
  }

  async function listerOutils(): Promise<Outil[]> {
    await ouvrir();
    const outils: Outil[] = [];
    let cursor: string | undefined;
    do {
      const { result } = await envoyer("tools/list", cursor ? { cursor } : {});
      outils.push(...(result?.tools ?? []));
      cursor = result?.nextCursor;
    } while (cursor && outils.length < 500);
    return outils;
  }

  return { appeler, listerOutils };
}
