"use client";

import { useSyncExternalStore } from "react";
import { browserSupportsWebAuthn } from "@simplewebauthn/browser";

const sAbonner = () => () => {};

/** Vrai si le navigateur gère les clés d'accès (Face ID, Touch ID...). */
export function useCleAccesDisponible(): boolean {
  return useSyncExternalStore(sAbonner, browserSupportsWebAuthn, () => false);
}
