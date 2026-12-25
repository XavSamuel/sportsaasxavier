import { Chiffre, Legende } from "@/composants/base";
import { Colonnes } from "@/composants/graphiques";
import { totaux, type JourFait } from "@/domaines/entrainements/semaine";
import { NOMS_SPORT, TONS_SPORT } from "@/domaines/entrainements/sports";
import { JOURS } from "@/lib/dates";
import { heuresMinutes, nombre } from "@/lib/formats";
import { proportion } from "@/lib/geometrie";

/** `avant` : la semaine d'avant, écrite sous chaque chiffre. */
export function TotauxSemaine({ jours, avant }: { jours: JourFait[]; avant?: JourFait[] }) {
  const { distanceM, dureeS, deniveleM } = totaux(jours);
  const a = avant && totaux(avant);
  return (
    <div className="trio">
      <Chiffre taille="s" valeur={nombre(distanceM / 1000, 1)} unite="km" etiquette="Distance" />
      <Chiffre taille="s" valeur={heuresMinutes(dureeS)} etiquette="Temps" />
      <Chiffre taille="s" valeur={nombre(deniveleM)} unite="m" etiquette="D+" />
      {a ? (
        <>
          <span className="discret">Avant : {nombre(a.distanceM / 1000, 1)} km</span>
          <span className="discret">Avant : {heuresMinutes(a.dureeS)}</span>
          <span className="discret">Avant : {nombre(a.deniveleM)} m</span>
        </>
      ) : null}
    </div>
  );
}

/** Temps d'entraînement réel, jour par jour. */
export function ColonnesSemaine({ jours, aujourdhui }: { jours: JourFait[]; aujourdhui: string }) {
  const max = Math.max(...jours.map((j) => j.dureeS));
  const sports = [...new Set(jours.flatMap((j) => j.sport ?? []))];
  const description = jours
    .map((j, i) =>
      j.sport
        ? `${JOURS[i].nom} : ${NOMS_SPORT[j.sport]} ${heuresMinutes(j.dureeS)}`
        : `${JOURS[i].nom} : rien`,
    )
    .join(" ; ");
  return (
    <>
      <Colonnes
        description={`Temps d’entraînement par jour. ${description}`}
        colonnes={jours.map((j, i) => ({
          cle: j.date,
          etiquette: JOURS[i].initiale,
          hauteur: proportion(j.dureeS, max),
          ton: j.sport ? TONS_SPORT[j.sport] : "creme",
          fantome: !j.sport,
          active: j.date === aujourdhui,
        }))}
      />
      <Legende entrees={sports.map((s) => ({ nom: NOMS_SPORT[s], ton: TONS_SPORT[s] }))} />
    </>
  );
}
