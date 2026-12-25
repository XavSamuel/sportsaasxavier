import { Jauge } from "@/composants/base";
import { Colonnes } from "@/composants/graphiques";
import type { Seance } from "@/domaines/entrainements/seance";
import { tempsParSport, volumeParSemaine } from "@/domaines/entrainements/semaine";
import { NOMS_SPORT, TONS_SPORT } from "@/domaines/entrainements/sports";
import { dateCourte } from "@/lib/dates";
import { heuresLongues } from "@/lib/formats";
import { proportion } from "@/lib/geometrie";

const duree = (secondes: number) => heuresLongues(secondes / 60);

export function CarteVolume({ seances, aujourdhui }: { seances: Seance[]; aujourdhui: string }) {
  const semaines = volumeParSemaine(seances, aujourdhui, 8);
  const max = Math.max(...semaines.map((s) => s.dureeS));
  if (max === 0) return null;
  const enCours = semaines[semaines.length - 1];
  const quatre = semaines.slice(-5, -1);
  const moyenne = quatre.reduce((total, s) => total + s.dureeS, 0) / quatre.length;
  return (
    <section className="carte">
      <div className="rangee">
        <h2 className="etiquette">Volume d’entraînement</h2>
        <span className="discret">8 semaines</span>
      </div>
      <span className="chiffre">
        {duree(enCours.dureeS)}
        <small> cette semaine</small>
      </span>
      <strong className="discret">
        Moyenne des 4 semaines d’avant : {duree(moyenne)}
      </strong>
      <Colonnes
        description={`Temps d’entraînement par semaine. ${semaines
          .map((s) => `${dateCourte(s.lundi)} : ${duree(s.dureeS)}`)
          .join(" ; ")}`}
        colonnes={semaines.map((s) => ({
          cle: s.lundi,
          etiquette: String(Number(s.lundi.slice(8))),
          hauteur: proportion(s.dureeS, max),
          ton: s === enCours ? "valeur" : "repere",
          fantome: s.dureeS === 0,
          active: s === enCours,
        }))}
      />
      <p className="discret">Chaque chiffre est le lundi de la semaine.</p>
    </section>
  );
}

export function CarteSports({ seances, aujourdhui }: { seances: Seance[]; aujourdhui: string }) {
  const sports = tempsParSport(seances, aujourdhui, 28);
  if (sports.length === 0) return null;
  return (
    <section className="carte">
      <div className="rangee">
        <h2 className="etiquette">Tes sports</h2>
        <span className="discret">28 jours</span>
      </div>
      {sports.map(({ sport, dureeS, nombre }) => (
        <div key={sport} className="barre">
          <div className="barre-textes">
            <span>{NOMS_SPORT[sport]}</span>
            <span className="discret">
              {duree(dureeS)} · {nombre} séance{nombre > 1 ? "s" : ""}
            </span>
          </div>
          <Jauge part={proportion(dureeS, sports[0].dureeS) * 100} ton={TONS_SPORT[sport]} />
        </div>
      ))}
    </section>
  );
}
