import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CricSric — Live Cricket Scoring",
    short_name: "CricSric",
    description: "Real-time cricket tournament scoring, OBS overlays, and commentary.",
    start_url: "/",
    display: "standalone",
    background_color: "#090d16",
    theme_color: "#10b981",
  };
}
