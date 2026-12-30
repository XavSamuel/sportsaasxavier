import type { Metadata, Viewport } from "next";
import { Archivo, Shrikhand } from "next/font/google";
import { Reactions } from "@/composants/reactions";
import "./globals.css";
import "./sections.css";
import "./mouvement.css";

const titre = Shrikhand({
  subsets: ["latin", "latin-ext"],
  weight: "400",
  variable: "--police-titre",
});

const texte = Archivo({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"], // l'axe de largeur sert aux étiquettes et aux chiffres
  variable: "--police-texte",
});

export const metadata: Metadata = {
  title: { default: "Sport", template: "%s · Sport" },
  description: "Entraînements, plans et nutrition, pour usage personnel.",
  applicationName: "Sport",
  appleWebApp: { capable: true, title: "Sport", statusBarStyle: "default" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#F4EAD5",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr-CA" className={`${titre.variable} ${texte.variable}`}>
      <body>
        {children}
        <Reactions />
      </body>
    </html>
  );
}
