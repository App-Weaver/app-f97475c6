import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Stock Market Game '70",
    short_name: "Stock '70",
    description:
      "Play Avalon Hill's 1970 Stock Market Game solo against up to 11 configurable CPUs or online with up to 12 players.",
    start_url: "/",
    display: "standalone",
    background_color: "#081116",
    theme_color: "#065f46",
    icons: [
      {
        src: "/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
