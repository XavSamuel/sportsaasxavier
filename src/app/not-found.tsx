import Introuvable from "./(app)/not-found";

/** Adresse inconnue : hors du cadre de l'app, donc sans barre d'onglets. */
export default function AdresseInconnue() {
  return (
    <main className="ecran">
      <Introuvable />
    </main>
  );
}
