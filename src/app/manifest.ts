import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Openlearn — Learn by doing",
    short_name: "Openlearn",
    description:
      "Learn practical skills, build real projects, and unlock opportunities. Works offline and on low-end phones.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f8f8f5",
    theme_color: "#345d48",
    lang: "en",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
