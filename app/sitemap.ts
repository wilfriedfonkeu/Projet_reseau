import type { MetadataRoute } from "next";
import customOffersData from "@/data/custom-offers.json";
import { getAllPacks, HOTELS_NEARBY, type PackItem } from "@/src/lib/njangui-data";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://njangui.cm").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const store = customOffersData as unknown as { custom?: PackItem[]; hidden?: string[] };
  const hiddenIds = new Set(store.hidden ?? []);
  const customPacks = store.custom ?? [];

  // Pages publiques statiques. /home (redirection), /auth, /messages,
  // /reservation et les tableaux de bord sont volontairement exclus.
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/search`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/pricing`, lastModified, changeFrequency: "monthly", priority: 0.6 },
  ];

  const offers: MetadataRoute.Sitemap = [...customPacks, ...getAllPacks()]
    .filter((pack) => !hiddenIds.has(pack.id))
    .filter((pack, index, all) => all.findIndex((item) => item.id === pack.id) === index)
    .map((pack) => ({
      url: `${siteUrl}/offers/${encodeURIComponent(pack.id)}`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

  const hotels: MetadataRoute.Sitemap = HOTELS_NEARBY.map((hotel) => ({
    url: `${siteUrl}/hotel/${encodeURIComponent(hotel.id)}`,
    lastModified,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...staticRoutes, ...offers, ...hotels];
}
