import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  cacheLife: {
    // Un écran déjà lu ou préchargé s'ouvre sans attendre pendant 15 minutes. En
    // dessous de 5 minutes, Next ne préchargerait plus les données.
    ecran: { stale: 15 * 60, revalidate: 15 * 60, expire: 60 * 60 },
  },
};

export default nextConfig;
