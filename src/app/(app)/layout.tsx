import { Suspense, type ReactNode } from "react";
import { BarreOnglets, Navigation } from "@/composants/navigation";

/** Cadre des écrans protégés : barre d'onglets et zone de contenu. */
export default function CadreApp({ children }: { children: ReactNode }) {
  return (
    <div className="app">
      <Suspense fallback={<BarreOnglets />}>
        <Navigation />
      </Suspense>
      <main className="ecran">{children}</main>
    </div>
  );
}
