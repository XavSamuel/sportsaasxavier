import { NextResponse, type NextRequest } from "next/server";
import { NOM_COOKIE_SESSION, sessionValide } from "@/lib/acces/session";

/**
 * Protège toute l'app : sans session valide, on redirige vers /connexion.
 * Restent publics : la page de connexion et ce qu'il faut pour installer
 * l'app sur l'iPhone (manifeste, icônes).
 */
export async function proxy(request: NextRequest) {
  if (await sessionValide(request.cookies.get(NOM_COOKIE_SESSION)?.value)) {
    return NextResponse.next();
  }

  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ erreur: "Non autorisé" }, { status: 401 });
  }

  const url = request.nextUrl.clone();
  url.pathname = "/connexion";
  url.search = "";
  const destination = request.nextUrl.pathname + request.nextUrl.search;
  if (destination !== "/") url.searchParams.set("suite", destination);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/((?!connexion|_next/static|_next/image|manifest.webmanifest|favicon.ico|icons/|apple-icon.png|robots.txt).*)",
  ],
};
