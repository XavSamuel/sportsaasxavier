import "server-only";
import { cacheLife } from "next/cache";
import { dateDuJour } from "./dates";

/**
 * Date du jour pour l'utilisateur. Le cache privé attend une vraie requête, sinon
 * la date du build serait figée dans la page : à appeler sous un <Suspense>.
 */
export async function lireAujourdhui(): Promise<string> {
  "use cache: private";
  cacheLife("ecran");
  return dateDuJour(new Date());
}
