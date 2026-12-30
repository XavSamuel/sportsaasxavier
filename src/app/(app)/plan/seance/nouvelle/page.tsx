import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { modelesOuRien } from "@/app/(app)/seances/bibliotheque/lecture";
import { Attente, Entete } from "@/composants/base";
import { Kettlebell } from "@/composants/objets";
import { placer } from "@/domaines/plans/modele";
import { lireProposition, versSaisie, type SaisiePrevue } from "@/domaines/plans/prevue";
import { lirePrevue } from "@/domaines/plans/prevues";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { dateValide } from "@/lib/dates";
import { INTERVALLES_DEPART } from "@/domaines/entrainements/intervalles";
import { avecProgramme } from "../depart";
import { FormulaireSeance } from "../formulaire";
import { historiqueOuRien } from "../historique";

export const metadata: Metadata = { title: "Nouvelle séance" };

/** Au-delà, la liste cacherait le formulaire. */
const MAX_RACCOURCIS = 6;

type Parametres = PageProps<"/plan/seance/nouvelle">["searchParams"];

export default function PageNouvelleSeance({ searchParams }: { searchParams: Parametres }) {
  return (
    <>
      <Entete surtitre="Ton calendrier" titre="Nouvelle séance" objet={<Kettlebell />} exemple={false} />
      <Suspense fallback={<Attente />}>
        <Contenu searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Contenu({ searchParams }: { searchParams: Parametres }) {
  const parametres = await searchParams;
  const { date: demandee, copie, modele: choisi, genre } = parametres;
  const aujourdhui = await lireAujourdhui();
  const date = typeof demandee === "string" && dateValide(demandee) ? demandee : aujourdhui;
  const [copiee, historique, modeles] = await Promise.all([
    typeof copie === "string" ? lirePrevue(copie) : null,
    historiqueOuRien(),
    modelesOuRien(),
  ]);
  const gardee = modeles?.find((m) => m.id === choisi);
  const modele = copiee ?? (gardee ? placer(gardee, date) : null);
  const proposition = modele ? null : lireProposition(parametres, date);
  const depart: SaisiePrevue = modele
    ? { ...versSaisie(avecProgramme(modele, historique)), date }
    : proposition ?? {
        sport: genre === "muscu" ? "muscu" : genre === "intervalles" ? "course" : "trail",
        titre: "", date, heures: "", minutes: "", distance: "", denivele: "", details: "",
        ...(genre === "intervalles"
          ? { programme: { genre: "intervalles" as const, reglages: INTERVALLES_DEPART } }
          : {}),
      };
  return (
    <div className="ecran-corps ecran-corps--etroit">
      {copiee ? <p className="note">Copie de « {copiee.titre} ». Choisis le jour.</p> : null}
      {!copiee && gardee ? (
        <p className="note">« {gardee.titre} », de ta bibliothèque. Tes changements ici n’y touchent pas.</p>
      ) : null}
      {!modele && !proposition && modeles && modeles.length > 0 ? (
        <div className="champ">
          <span className="etiquette">Reprendre de ma bibliothèque</span>
          <div className="puces">
            {modeles.slice(0, MAX_RACCOURCIS).map((m) => (
              <Link key={m.id} replace href={`/plan/seance/nouvelle?modele=${m.id}&date=${date}`} className="puce-choix puce-lien">
                {m.titre}
              </Link>
            ))}
            {modeles.length > MAX_RACCOURCIS ? (
              <Link href="/seances/bibliotheque" className="puce-choix puce-choix--ajout puce-lien">Tout voir</Link>
            ) : null}
          </div>
        </div>
      ) : null}
      {proposition ? <p className="note">Proposé par ton coach. Change ce que tu veux avant d’ajouter.</p> : null}
      <FormulaireSeance key={`${copie}-${choisi}-${JSON.stringify(depart)}`} depart={depart} historique={historique} retour={`/plan?semaine=${date}`} garder={modeles !== null} />
    </div>
  );
}
