import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sport",
    short_name: "Sport",
    description: "Entraînements, plans et nutrition, pour usage personnel.",
    lang: "fr-CA",
    start_url: "/",
    display: "standalone",
    background_color: "#F4EAD5",
    theme_color: "#F4EAD5",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
