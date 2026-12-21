import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Sport", template: "%s · Sport" },
  description: "Entraînements, plans et nutrition, pour usage personnel.",
  applicationName: "Sport",
  appleWebApp: { capable: true, title: "Sport", statusBarStyle: "default" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#111111",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr-CA">
      <body>{children}</body>
    </html>
  );
}
