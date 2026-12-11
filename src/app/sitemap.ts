import type { MetadataRoute } from "next";
import { getLocalities } from "@/data/access";

const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://rentcheck-pune.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/rent/pune`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/estimate`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/contribute`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/how-it-works`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.2 },
  ];

  const localityPages: MetadataRoute.Sitemap = getLocalities().map((l) => ({
    url: `${base}/rent/pune/${l.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  return [...staticPages, ...localityPages];
}
