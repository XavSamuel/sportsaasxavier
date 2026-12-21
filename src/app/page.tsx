import { ActiverCle } from "./activer-cle";
import { seDeconnecter } from "./connexion/actions";

/**
 * Page d'accueil provisoire. Les vrais écrans viendront de l'agent Design
 * (maquettes) puis de l'agent Interface.
 */
export default function Accueil() {
  return (
    <main className="page-centree">
      <h1>Sport</h1>
      <p>Les fondations sont en place. Les écrans arrivent bientôt.</p>
      <ActiverCle />
      <form action={seDeconnecter}>
        <button type="submit">Se déconnecter</button>
      </form>
    </main>
  );
}
