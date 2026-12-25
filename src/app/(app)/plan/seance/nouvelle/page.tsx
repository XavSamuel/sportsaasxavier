import type { Metadata } from "next";
import { Suspense } from "react";
import { Attente, Entete } from "@/composants/base";
import { Kettlebell } from "@/composants/objets";
import { lireProposition, versSaisie, type SaisiePrevue } from "@/domaines/plans/prevue";
import { lirePrevue } from "@/domaines/plans/prevues";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { dateValide } from "@/lib/dates";
import { FormulaireSeance } from "../formulaire";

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
  const { date: demandee, copie } = parametres;
  const aujourdhui = await lireAujourdhui();
  const date = typeof demandee === "string" && dateValide(demandee) ? demandee : aujourdhui;
  const modele = typeof copie === "string" ? await lirePrevue(copie) : null;
  const proposition = modele ? null : lireProposition(parametres, date);
  const depart: SaisiePrevue = modele
    ? { ...versSaisie(modele), date }
    : proposition ?? { sport: "trail", titre: "", date, heures: "", minutes: "", distance: "", denivele: "", details: "" };
  return (
    <div className="ecran-corps ecran-corps--etroit">
      {modele ? <p className="note">Copie de « {modele.titre} ». Choisis le jour.</p> : null}
      {proposition ? <p className="note">Proposé par ton coach. Change ce que tu veux avant d’ajouter.</p> : null}
      <FormulaireSeance key={`${copie}-${JSON.stringify(depart)}`} depart={depart} retour={`/plan?semaine=${date}`} />
    </div>
  );
}
