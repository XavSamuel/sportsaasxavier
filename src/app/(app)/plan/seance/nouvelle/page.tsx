import type { Metadata } from "next";
import { Suspense } from "react";
import { Attente, Entete } from "@/composants/base";
import { Kettlebell } from "@/composants/objets";
import { lireProposition, versSaisie, type SaisiePrevue } from "@/domaines/plans/prevue";
import { lirePrevue } from "@/domaines/plans/prevues";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { dateValide } from "@/lib/dates";
import { INTERVALLES_DEPART } from "@/domaines/entrainements/intervalles";
import { avecProgramme } from "../depart";
import { FormulaireSeance } from "../formulaire";
import { historiqueOuRien } from "../historique";

export const metadata: Metadata = { title: "Nouvelle séance" };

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
  const { date: demandee, copie, genre } = parametres;
  const aujourdhui = await lireAujourdhui();
  const date = typeof demandee === "string" && dateValide(demandee) ? demandee : aujourdhui;
  const [modele, historique] = await Promise.all([
    typeof copie === "string" ? lirePrevue(copie) : null,
    historiqueOuRien(),
  ]);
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
      {modele ? <p className="note">Copie de « {modele.titre} ». Choisis le jour.</p> : null}
      {proposition ? <p className="note">Proposé par ton coach. Change ce que tu veux avant d’ajouter.</p> : null}
      <FormulaireSeance key={`${copie}-${JSON.stringify(depart)}`} depart={depart} historique={historique} retour={`/plan?semaine=${date}`} />
    </div>
  );
}
