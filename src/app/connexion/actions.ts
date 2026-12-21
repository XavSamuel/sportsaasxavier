"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/server";
import {
  NOM_COOKIE_SESSION,
  OPTIONS_COOKIE_SESSION,
  codeCorrect,
  creerJetonSession,
  sessionValide,
} from "@/lib/acces/session";
import {
  optionsAuthentification,
  optionsEnregistrement,
  verifierAuthentification,
  verifierEnregistrement,
} from "@/lib/acces/cles";

// Ces actions sont appelables depuis la page /connexion, qui est publique :
// celles qui demandent d'être déjà connecté le vérifient elles-mêmes.

export type EtatConnexion = { erreur?: string };

/** N'accepte que des chemins internes, pour éviter les redirections ouvertes. */
function destinationSure(suite: unknown): string {
  if (typeof suite !== "string") return "/";
  if (!suite.startsWith("/") || suite.startsWith("//") || suite.includes("\\")) {
    return "/";
  }
  return suite;
}

async function ouvrirSession(): Promise<void> {
  (await cookies()).set(
    NOM_COOKIE_SESSION,
    await creerJetonSession(),
    OPTIONS_COOKIE_SESSION,
  );
}

async function exigerSession(): Promise<void> {
  const jeton = (await cookies()).get(NOM_COOKIE_SESSION)?.value;
  if (!(await sessionValide(jeton))) throw new Error("Non autorisé");
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Connexion avec le code d'accès. */
export async function seConnecter(
  _etat: EtatConnexion,
  formData: FormData,
): Promise<EtatConnexion> {
  const code = formData.get("code");
  if (typeof code !== "string" || !codeCorrect(code)) {
    await pause(1000); // ralentit les essais en rafale
    return { erreur: "Code incorrect." };
  }
  await ouvrirSession();
  redirect(destinationSure(formData.get("suite")));
}

/** Étape 1 de la connexion Face ID / Touch ID. */
export async function debuterConnexionCle(): Promise<PublicKeyCredentialRequestOptionsJSON> {
  return optionsAuthentification();
}

/** Étape 2 de la connexion Face ID / Touch ID. */
export async function terminerConnexionCle(
  reponse: AuthenticationResponseJSON,
  suite?: string,
): Promise<EtatConnexion> {
  let valide = false;
  try {
    valide = await verifierAuthentification(reponse);
  } catch (e) {
    console.error("Connexion par clé d'accès :", e);
  }
  if (!valide) {
    await pause(1000);
    return { erreur: "Face ID / Touch ID refusé. Utilise le code." };
  }
  await ouvrirSession();
  redirect(destinationSure(suite));
}

/** Étape 1 de l'activation de Face ID / Touch ID (déjà connecté). */
export async function debuterEnregistrementCle(): Promise<PublicKeyCredentialCreationOptionsJSON> {
  await exigerSession();
  return optionsEnregistrement();
}

/** Étape 2 de l'activation de Face ID / Touch ID (déjà connecté). */
export async function terminerEnregistrementCle(
  reponse: RegistrationResponseJSON,
  appareil: string,
): Promise<EtatConnexion> {
  await exigerSession();
  try {
    await verifierEnregistrement(reponse, appareil);
    return {};
  } catch (e) {
    console.error("Enregistrement de clé d'accès :", e);
    return { erreur: "Impossible d’activer Face ID / Touch ID." };
  }
}

export async function seDeconnecter(): Promise<void> {
  (await cookies()).delete(NOM_COOKIE_SESSION);
  redirect("/connexion");
}
