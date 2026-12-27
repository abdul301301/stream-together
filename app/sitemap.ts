import type { MetadataRoute } from "next";
import { getSiteUrl } from "../src/helpers/siteUrl";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${getSiteUrl()}/`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
