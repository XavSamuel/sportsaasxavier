/**
 * Connexion OAuth 2.0 au MCP officiel COROS : enregistrement automatique de
 * l'app, code d'autorisation avec PKCE, puis jetons renouvelables.
 *
 * Adresses et paramètres repris du client officiel (paquet npm `coros-mcp`).
 */

export const EMETTEUR_COROS = "https://mcp.coros.com";
const PORTEES = "openid offline_access mcp.tools";
const NOM_APP = "Sport (app perso)";
const DELAI_MS = 15_000;

export type Jetons = {
  emetteur: string;
  clientId: string;
  acces: string;
  renouvellement: string;
  expireLe: Date;
};

/** COROS refuse l'autorisation : il faut se reconnecter depuis les réglages. */
export class AutorisationRefusee extends Error {}

export const adresseMcp = (emetteur: string) => `${emetteur}/mcp`;

/** N'accepte que les serveurs de COROS : on leur envoie les jetons. */
export function emetteurValide(adresse: unknown): adresse is string {
  if (typeof adresse !== "string" || !URL.canParse(adresse)) return false;
  const { protocol, hostname } = new URL(adresse);
  return protocol === "https:" && hostname.endsWith(".coros.com");
}

/** Le serveur mondial indique quel serveur régional utiliser. */
export async function trouverEmetteur(): Promise<string> {
  const reponse = await fetch(`${EMETTEUR_COROS}/.well-known/openid-configuration`, {
    signal: AbortSignal.timeout(DELAI_MS),
  });
  if (!reponse.ok) return EMETTEUR_COROS;
  const { issuer } = (await reponse.json()) as { issuer?: unknown };
  return emetteurValide(issuer) ? issuer.replace(/\/+$/, "") : EMETTEUR_COROS;
}

export async function enregistrerApp(emetteur: string, retour: string): Promise<string> {
  const reponse = await fetch(`${emetteur}/connect/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_name: NOM_APP,
      redirect_uris: [retour],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      scope: PORTEES,
      token_endpoint_auth_method: "none",
    }),
    signal: AbortSignal.timeout(DELAI_MS),
  });
  if (!reponse.ok) {
    throw new Error(`COROS refuse l'enregistrement de l'app (${reponse.status}).`);
  }
  const { client_id: clientId } = (await reponse.json()) as { client_id?: unknown };
  if (typeof clientId !== "string" || !clientId) {
    throw new Error("COROS n'a pas donné d'identifiant à l'app.");
  }
  return clientId;
}

const base64Url = (octets: Uint8Array) => Buffer.from(octets).toString("base64url");

export const chaineAleatoire = () =>
  base64Url(crypto.getRandomValues(new Uint8Array(32)));

/** Page de COROS où l'utilisateur donne son accord. */
export async function adresseAutorisation(demande: {
  emetteur: string;
  clientId: string;
  retour: string;
  etat: string;
  verificateur: string;
}): Promise<string> {
  const empreinte = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(demande.verificateur),
  );
  const parametres = new URLSearchParams({
    response_type: "code",
    client_id: demande.clientId,
    redirect_uri: demande.retour,
    scope: PORTEES,
    code_challenge: base64Url(new Uint8Array(empreinte)),
    code_challenge_method: "S256",
    resource: adresseMcp(demande.emetteur),
    state: demande.etat,
  });
  return `${demande.emetteur}/oauth2/authorize?${parametres}`;
}

async function demanderJetons(
  emetteur: string,
  clientId: string,
  champs: Record<string, string>,
): Promise<Jetons> {
  const reponse = await fetch(`${emetteur}/oauth2/token`, {
    method: "POST",
    body: new URLSearchParams({ client_id: clientId, ...champs }),
    signal: AbortSignal.timeout(DELAI_MS),
  });
  if (reponse.status === 400 || reponse.status === 401) {
    throw new AutorisationRefusee("COROS demande de te reconnecter.");
  }
  if (!reponse.ok) throw new Error(`COROS ne répond pas bien (${reponse.status}).`);
  const jetons = (await reponse.json()) as Record<string, unknown>;
  const { access_token: acces, refresh_token: renouvellement } = jetons;
  if (typeof acces !== "string" || typeof renouvellement !== "string") {
    throw new Error("Réponse de COROS sans jetons.");
  }
  const dureeS = Number(jetons.expires_in ?? 3600);
  return {
    emetteur,
    clientId,
    acces,
    renouvellement,
    expireLe: new Date(Date.now() + dureeS * 1000),
  };
}

export function echangerCode(demande: {
  emetteur: string;
  clientId: string;
  retour: string;
  verificateur: string;
  code: string;
}): Promise<Jetons> {
  return demanderJetons(demande.emetteur, demande.clientId, {
    grant_type: "authorization_code",
    code: demande.code,
    redirect_uri: demande.retour,
    code_verifier: demande.verificateur,
  });
}

export function renouveler(jetons: Jetons): Promise<Jetons> {
  return demanderJetons(jetons.emetteur, jetons.clientId, {
    grant_type: "refresh_token",
    refresh_token: jetons.renouvellement,
  });
}
