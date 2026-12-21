import "server-only";
import { cookies, headers } from "next/headers";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import { supabaseServeur } from "@/lib/supabase/serveur";
import { creerJeton, lireJeton } from "./jeton";

/**
 * Clés d'accès (passkeys, WebAuthn) : entrer avec Face ID ou Touch ID.
 *
 * Une clé d'accès est liée au nom de domaine de l'app : une clé créée sur
 * l'adresse de production ne marche pas sur une adresse d'aperçu Vercel.
 * Les clés publiques sont gardées dans la table `cles_acces`.
 */

const NOM_COOKIE_DEFI = "defi";
const DUREE_DEFI_SECONDES = 5 * 60;
const NOM_APP = "Sport";

/** Domaine (rpID) et origine attendus, d'après la requête en cours. */
async function partieConfiante(): Promise<{ rpID: string; origine: string }> {
  const h = await headers();
  const hote = h.get("x-forwarded-host") ?? h.get("host");
  if (!hote) throw new Error("Hôte de la requête inconnu.");
  const protocole =
    h.get("x-forwarded-proto") ?? (hote.startsWith("localhost") ? "http" : "https");
  return { rpID: hote.split(":")[0], origine: `${protocole}://${hote}` };
}

async function memoriserDefi(defi: string, usage: string): Promise<void> {
  (await cookies()).set(
    NOM_COOKIE_DEFI,
    await creerJeton({ defi, usage }, DUREE_DEFI_SECONDES),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: DUREE_DEFI_SECONDES,
    },
  );
}

/** Lit puis efface le défi en cours : il ne sert qu'une fois. */
async function consommerDefi(usage: string): Promise<string | null> {
  const magasin = await cookies();
  const contenu = await lireJeton(magasin.get(NOM_COOKIE_DEFI)?.value);
  magasin.delete(NOM_COOKIE_DEFI);
  if (contenu?.usage !== usage || typeof contenu.defi !== "string") return null;
  return contenu.defi;
}

type CleStockee = {
  id: string;
  cle_publique: string;
  compteur: number;
  transports: string[] | null;
};

// --- Enregistrement d'une nouvelle clé (session déjà ouverte) ---------------

export async function optionsEnregistrement(): Promise<PublicKeyCredentialCreationOptionsJSON> {
  const { rpID } = await partieConfiante();
  const { data: existantes, error } = await supabaseServeur()
    .from("cles_acces")
    .select("id, transports");
  if (error) throw new Error(error.message);

  const options = await generateRegistrationOptions({
    rpName: NOM_APP,
    rpID,
    userName: "moi",
    userDisplayName: NOM_APP,
    // Identifiant fixe : il n'y a qu'un utilisateur.
    userID: new TextEncoder().encode("utilisateur-unique"),
    attestationType: "none",
    excludeCredentials: (existantes ?? []).map((c) => ({
      id: c.id as string,
      transports: (c.transports as string[] | null) ?? undefined,
    })),
    authenticatorSelection: {
      residentKey: "required",
      userVerification: "required",
    },
  });
  await memoriserDefi(options.challenge, "enregistrement");
  return options;
}

export async function verifierEnregistrement(
  reponse: RegistrationResponseJSON,
  appareil: string,
): Promise<void> {
  const defi = await consommerDefi("enregistrement");
  if (!defi) throw new Error("Défi expiré. Réessaie.");
  const { rpID, origine } = await partieConfiante();

  const verification = await verifyRegistrationResponse({
    response: reponse,
    expectedChallenge: defi,
    expectedOrigin: origine,
    expectedRPID: rpID,
    requireUserVerification: true,
  });
  if (!verification.verified) throw new Error("Clé d’accès refusée.");

  const { credential } = verification.registrationInfo;
  const { error } = await supabaseServeur().from("cles_acces").insert({
    id: credential.id,
    cle_publique: isoBase64URL.fromBuffer(credential.publicKey),
    compteur: credential.counter,
    transports: credential.transports ?? null,
    appareil: appareil.slice(0, 100) || null,
  });
  if (error) throw new Error(error.message);
}

// --- Connexion avec une clé existante ----------------------------------------

export async function optionsAuthentification(): Promise<PublicKeyCredentialRequestOptionsJSON> {
  const { rpID } = await partieConfiante();
  // Liste vide : l'appareil propose lui-même la clé enregistrée pour ce site.
  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: "required",
  });
  await memoriserDefi(options.challenge, "authentification");
  return options;
}

export async function verifierAuthentification(
  reponse: AuthenticationResponseJSON,
): Promise<boolean> {
  const defi = await consommerDefi("authentification");
  if (!defi) return false;
  const { rpID, origine } = await partieConfiante();

  const base = supabaseServeur();
  const { data, error } = await base
    .from("cles_acces")
    .select("id, cle_publique, compteur, transports")
    .eq("id", reponse.id)
    .maybeSingle<CleStockee>();
  if (error) throw new Error(error.message);
  if (!data) return false;

  const verification = await verifyAuthenticationResponse({
    response: reponse,
    expectedChallenge: defi,
    expectedOrigin: origine,
    expectedRPID: rpID,
    requireUserVerification: true,
    credential: {
      id: data.id,
      publicKey: isoBase64URL.toBuffer(data.cle_publique),
      counter: Number(data.compteur),
      transports: data.transports ?? undefined,
    },
  });
  if (!verification.verified) return false;

  await base
    .from("cles_acces")
    .update({
      compteur: verification.authenticationInfo.newCounter,
      utilisee_le: new Date().toISOString(),
    })
    .eq("id", data.id);
  return true;
}
