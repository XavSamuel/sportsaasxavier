import type { Metadata } from "next";
import { Suspense } from "react";
import { seDeconnecter } from "@/app/connexion/actions";
import { Entete } from "@/composants/base";
import { BoutonEnvoi } from "@/composants/bouton-envoi";
import { Bidon } from "@/composants/objets";
import { ActiverCle } from "./activer-cle";
import { CarteCoros } from "./carte-coros";

export const metadata: Metadata = { title: "Réglages" };

export default function PageReglages({ searchParams }: PageProps<"/reglages">) {
  return (
    <>
      <Entete titre="Réglages" objet={<Bidon />} exemple={false} />
      <div className="ecran-corps ecran-corps--etroit">
        <section className="carte">
          <h2 className="titre-section">Montre COROS</h2>
          <Suspense fallback={<p className="discret">Chargement…</p>}>
            <CarteCoros searchParams={searchParams} />
          </Suspense>
        </section>
        <section className="carte">
          <h2 className="titre-section">Accès</h2>
          <p>Active Face ID ou Touch ID pour entrer sans taper ton code sur cet appareil.</p>
          <ActiverCle />
        </section>
        <form action={seDeconnecter} className="actions">
          <BoutonEnvoi className="bouton bouton--second bouton--discret">Se déconnecter</BoutonEnvoi>
        </form>
      </div>
    </>
  );
}
