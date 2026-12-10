import type { NextConfig } from "next";

// GitHub Pages project site:
//   https://parkeekey.github.io/jinglebrewjam_terminal_sixory/
// The export is committed to /docs on main ("Deploy from branch").
// basePath MUST match the repository name exactly, or every /_next/* asset 404s
// and the site renders blank.
const BASE_PATH = "/jinglebrewjam_terminal_sixory";

const nextConfig: NextConfig = {
  output: "export",
  basePath: BASE_PATH,
  assetPrefix: BASE_PATH,
  trailingSlash: true,
  images: { unoptimized: true },
  // Dev-only: a phone on the tailnet opens the dev server by its 100.x IP, which
  // Next treats as cross-origin and blocks (HMR + dev runtime never start).
  // Listing the host here keeps `next dev` usable from the phone.
  allowedDevOrigins: ["100.87.136.79"],
};

export default nextConfig;
