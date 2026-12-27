import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Chickky Family Farm",
    short_name: "Chickky",
    description: "Private poultry farm expense tracker",
    start_url: "/",
    display: "standalone",
    background_color: "#fff9e8",
    theme_color: "#fff4c7",
    icons: []
  };
}
