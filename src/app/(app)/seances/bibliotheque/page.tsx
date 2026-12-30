import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Attente, Entete } from "@/composants/base";
import { Haltere } from "@/composants/objets";
import { NOMS_SPORT, TONS_SPORT, type CodeSport } from "@/domaines/entrainements/sports";
import type { SeanceModele } from "@/domaines/plans/modele";
import { lireModeles } from "@/domaines/plans/modeles";
import { resumer } from "@/domaines/plans/prevue";
import { programmeDe, resumerProgramme } from "@/domaines/plans/programme";
import { noterPanne } from "@/lib/donnees";

export const metadata: Metadata = { title: "Ma bibliothèque" };

export default function PageBibliotheque() {
  return (
    <>
      <Entete surtitre="Tes séances à reprendre" titre="Bibliothèque" objet={<Haltere />} exemple={false} />
      <Suspense fallback={<Attente />}>
        <Contenu />
      </Suspense>
    </>
  );
}

async function Contenu() {
  let modeles: SeanceModele[] | null;
  try {
    modeles = await lireModeles();
  } catch (e) {
    await noterPanne("Bibliothèque", e);
    return <Message>La base de données ne répond pas. Réessaie dans un instant.</Message>;
  }
  if (modeles === null) {
    await connection();
    return <Message>Ta bibliothèque n’est pas encore activée : il reste une étape à faire dans Supabase.</Message>;
  }
  const sports = (Object.keys(NOMS_SPORT) as CodeSport[]).filter((s) => modeles.some((m) => m.sport === s));
  return (
    <div className="ecran-corps">
      {modeles.length === 0 ? (
        <section className="carte large">
          <h2 className="titre-section">Rien de gardé pour l’instant</h2>
          <p>Crée une séance ici, ou ouvre une séance de ton calendrier et touche « Garder dans ma bibliothèque ».</p>
        </section>
      ) : null}
      <div className="actions large">
        <Link href="/seances/bibliotheque/nouvelle" className="bouton">Créer une séance</Link>
      </div>
      {sports.map((sport) => (
        <section key={sport} className="pile">
          <h2 className="titre-section">{NOMS_SPORT[sport]}</h2>
          {modeles.filter((m) => m.sport === sport).map((m) => <LigneModele key={m.id} modele={m} />)}
        </section>
      ))}
    </div>
  );
}

function LigneModele({ modele }: { modele: SeanceModele }) {
  const programme = programmeDe(modele);
  const contenu = programme ? resumerProgramme(programme) : modele.details;
  return (
    <Link href={`/seances/bibliotheque/${modele.id}`} className="jour">
      <span className={`jour-bande fond-${TONS_SPORT[modele.sport]}`} aria-hidden="true" />
      <span className="jour-corps">
        <span className="jour-textes">
          <strong>{modele.titre}</strong>
          <span className="discret">{resumer(modele)}</span>
          {contenu ? <span className="discret cal-seance-details">{contenu}</span> : null}
        </span>
      </span>
    </Link>
  );
}

function Message({ children }: { children: string }) {
  return (
    <div className="ecran-corps">
      <p className="note">{children}</p>
    </div>
  );
}
