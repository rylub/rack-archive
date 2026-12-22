import type { MetadataRoute } from "next";

/** Lets phones install Rack Archive to the home screen like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Rack Archive",
    short_name: "Rack Archive",
    description: "Rank the brands you wear, log the pieces you own and what you wear each day.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f0e8",
    theme_color: "#f4f0e8",
    icons: [
      { src: "/app-icon/192?v=2", sizes: "192x192", type: "image/png" },
      { src: "/app-icon/512?v=2", sizes: "512x512", type: "image/png" },
      { src: "/app-icon/512?v=2", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Your collection", url: "/collection" },
      { name: "Browse brands", url: "/brands" },
    ],
  };
}
