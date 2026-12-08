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
};

export default nextConfig;
