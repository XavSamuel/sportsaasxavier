/**
 * Chiffrement (AES-256-GCM) de ce qu'on range en base et qui ouvre un compte
 * externe. La clé vient de SESSION_SECRET : une copie de la base seule ne donne
 * accès à rien. Changer SESSION_SECRET oblige donc à reconnecter la montre.
 */
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { secret } from "./jeton";

const ALGO = "aes-256-gcm";
const TAILLE_IV = 12;
const TAILLE_SCEAU = 16;

const cle = () => Buffer.from(hkdfSync("sha256", secret(), "", "coffre", 32));

export function chiffrer(texte: string): string {
  const iv = randomBytes(TAILLE_IV);
  const chiffreur = createCipheriv(ALGO, cle(), iv);
  const corps = Buffer.concat([chiffreur.update(texte, "utf8"), chiffreur.final()]);
  return Buffer.concat([iv, chiffreur.getAuthTag(), corps]).toString("base64url");
}

/** Lève une erreur si la valeur a été modifiée ou si SESSION_SECRET a changé. */
export function dechiffrer(valeur: string): string {
  const octets = Buffer.from(valeur, "base64url");
  const debut = TAILLE_IV + TAILLE_SCEAU;
  const dechiffreur = createDecipheriv(ALGO, cle(), octets.subarray(0, TAILLE_IV), {
    authTagLength: TAILLE_SCEAU,
  });
  dechiffreur.setAuthTag(octets.subarray(TAILLE_IV, debut));
  return Buffer.concat([dechiffreur.update(octets.subarray(debut)), dechiffreur.final()]).toString(
    "utf8",
  );
}
