// The web app manifest (M6b, lead decision 2): served at /manifest.webmanifest, outside the sign-in
// gate (the proxy's matcher skips .webmanifest, tests/unit/proxy.test.ts). iPhone and iPad only
// deliver push notifications to a Home Screen app that opens standalone, which needs this file.
// Colours: the light theme's page colour (globals.css --page, also the light theme-color in
// app/layout.tsx) and the brand teal of the icon (--accent).
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FDE Journey",
    short_name: "FDE Journey",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f3f6f5",
    theme_color: "#0b7a68",
    icons: [
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
