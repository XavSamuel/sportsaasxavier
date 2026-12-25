import "server-only";
import { connection } from "next/server";
import { dateDuJour } from "./dates";

/**
 * Date du jour pour l'utilisateur. Attend une vraie requête, sinon la date du
 * build serait figée dans la page : à appeler sous un <Suspense>.
 */
export async function lireAujourdhui(): Promise<string> {
  await connection();
  return dateDuJour(new Date());
}
