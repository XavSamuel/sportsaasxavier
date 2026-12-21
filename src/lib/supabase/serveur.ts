import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Client Supabase côté serveur uniquement.
 *
 * Comme il n'y a pas de comptes utilisateurs, le navigateur ne parle jamais
 * directement à Supabase : toutes les lectures et écritures passent par le
 * serveur Next.js, avec la clé secrète. La sécurité au niveau des lignes (RLS)
 * est activée sur toutes les tables sans aucune règle : la clé publique ne
 * donne donc accès à rien.
 */
export function supabaseServeur() {
  const url = process.env.SUPABASE_URL;
  const cle = process.env.SUPABASE_SECRET_KEY;
  if (!url || !cle) {
    throw new Error(
      "SUPABASE_URL ou SUPABASE_SECRET_KEY manquant. Voir le README.",
    );
  }
  return createClient(url, cle, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
