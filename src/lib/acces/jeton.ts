/**
 * Jetons signés (HMAC-SHA256 avec SESSION_SECRET) pour les cookies d'accès.
 *
 * Format : "<contenu en base64url>.<signature hex>". Le contenu est un objet
 * JSON qui porte toujours une date d'expiration (exp, en secondes).
 *
 * N'utilise que Web Crypto : fonctionne dans le proxy comme dans les actions
 * serveur.
 */

const encodeur = new TextEncoder();

export function secret(): string {
  const valeur = process.env.SESSION_SECRET;
  if (!valeur || valeur.length < 32) {
    throw new Error(
      "SESSION_SECRET manquant ou trop court (32 caractères minimum). Voir le README.",
    );
  }
  return valeur;
}

function enHex(octets: ArrayBuffer): string {
  return Array.from(new Uint8Array(octets), (o) =>
    o.toString(16).padStart(2, "0"),
  ).join("");
}

function versBase64Url(texte: string): string {
  return btoa(String.fromCharCode(...encodeur.encode(texte)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function depuisBase64Url(valeur: string): string {
  const b64 = valeur.replace(/-/g, "+").replace(/_/g, "/");
  const binaire = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(binaire, (c) => c.charCodeAt(0)));
}

async function signer(message: string): Promise<string> {
  const cle = await crypto.subtle.importKey(
    "raw",
    encodeur.encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return enHex(await crypto.subtle.sign("HMAC", cle, encodeur.encode(message)));
}

/** Comparaison à temps constant de deux chaînes. */
export function egalSur(a: string, b: string): boolean {
  const octetsA = encodeur.encode(a);
  const octetsB = encodeur.encode(b);
  let diff = octetsA.length ^ octetsB.length;
  for (let i = 0; i < Math.max(octetsA.length, octetsB.length); i++) {
    diff |= (octetsA[i] ?? 0) ^ (octetsB[i] ?? 0);
  }
  return diff === 0;
}

/** Crée un jeton signé qui expire dans `dureeSecondes`. */
export async function creerJeton(
  contenu: Record<string, string>,
  dureeSecondes: number,
  maintenant = Date.now(),
): Promise<string> {
  const exp = Math.floor(maintenant / 1000) + dureeSecondes;
  const corps = versBase64Url(JSON.stringify({ ...contenu, exp }));
  return `${corps}.${await signer(corps)}`;
}

/** Renvoie le contenu du jeton s'il est bien signé et pas expiré, sinon null. */
export async function lireJeton(
  jeton: string | undefined,
  maintenant = Date.now(),
): Promise<Record<string, unknown> | null> {
  if (!jeton) return null;
  const [corps, signature, ...reste] = jeton.split(".");
  if (!corps || !signature || reste.length > 0) return null;
  if (!egalSur(signature, await signer(corps))) return null;
  try {
    const contenu = JSON.parse(depuisBase64Url(corps)) as Record<string, unknown>;
    if (typeof contenu.exp !== "number" || contenu.exp * 1000 <= maintenant) {
      return null;
    }
    return contenu;
  } catch {
    return null;
  }
}
