import Link from "next/link";
import { IconePlus } from "@/composants/icones";
import type { JourCalendrier } from "@/domaines/plans/calendrier";
import { JOURS, dateLongue } from "@/lib/dates";
import { CarteEntree, cleEntree } from "./entree";

/** Sept jours : l'un sous l'autre sur téléphone, en colonnes sur ordinateur. */
export function Semaine({ jours, aujourdhui }: { jours: JourCalendrier[]; aujourdhui: string }) {
  return (
    <ol className="cal-semaine">
      {jours.map(({ date, entrees }, i) => (
        <li
          key={date}
          className={date === aujourdhui ? "cal-jour cal-jour--aujourdhui" : "cal-jour"}
          aria-current={date === aujourdhui ? "date" : undefined}
        >
          <div className="cal-date">
            <span>{JOURS[i].court}</span>
            <span className="chiffre chiffre--s">{Number(date.slice(8))}</span>
          </div>
          <div className="cal-contenu">
            {entrees.map((e) => (
              <CarteEntree key={cleEntree(e)} entree={e} />
            ))}
            <Link
              href={`/plan/seance/nouvelle?date=${date}`}
              className="cal-ajouter"
              aria-label={`Ajouter une séance le ${dateLongue(date)}`}
            >
              <IconePlus />
              {entrees.length === 0 ? "Ajouter" : null}
            </Link>
          </div>
        </li>
      ))}
    </ol>
  );
}
