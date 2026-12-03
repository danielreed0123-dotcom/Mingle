import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mingle — Campus Dating & Social",
    short_name: "Mingle",
    description:
      "Meet, match, and chat with verified university students on your campus.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FFFBF7",
    theme_color: "#E84A5F",
    categories: ["social", "lifestyle"],
    icons: [
      {
        src: "/icons/mingle-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/mingle-icon.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
