import { connection } from "next/server";
import { supabaseServeur } from "@/lib/supabase/serveur";

/**
 * Vérifie que l'app tourne et qu'elle joint la base Supabase.
 * Utile après un déploiement : ouvrir /api/etat doit afficher "base": "ok".
 */
export async function GET() {
  await connection();
  try {
    const { error, count } = await supabaseServeur()
      .from("sports")
      .select("id", { count: "exact", head: true });
    if (error) throw new Error(error.message);
    return Response.json({ app: "ok", base: "ok", sports: count });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return Response.json({ app: "ok", base: "erreur", message }, { status: 503 });
  }
}
