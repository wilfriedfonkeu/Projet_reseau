import type { Metadata } from "next";
import customOffersData from "@/data/custom-offers.json";
import { getAllPacks, type PackItem } from "@/src/lib/njangui-data";
import { assetUrl } from "@/src/lib/assets";

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
};

// Les offres créées par les agences sont persistées dans data/custom-offers.json.
const store = customOffersData as unknown as { custom?: PackItem[]; hidden?: string[] };
const customPacks = store.custom ?? [];
const hiddenIds = new Set(store.hidden ?? []);

function summarize(text: string | undefined, maxLength = 160): string {
  const normalized = (text ?? "").trim().replace(/\s+/g, " ");
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 1).trimEnd()}…`;
}

function findPack(id: string): PackItem | undefined {
  return [...customPacks, ...getAllPacks()].find((pack) => pack.id === id);
}

export async function generateMetadata({ params }: LayoutProps): Promise<Metadata> {
  const { id } = await params;
  const pack = findPack(id);

  if (!pack || hiddenIds.has(pack.id)) {
    return {
      title: "Offre indisponible",
      description: "Cette offre n'est plus disponible sur Njangui.",
      robots: { index: false, follow: true },
    };
  }

  const title = `${pack.name} — ${pack.location}`;
  const description = summarize(`${pack.desc} · ${pack.duration}`.trim());

  return {
    title,
    description,
    alternates: { canonical: `/offers/${pack.id}` },
    openGraph: {
      type: "website",
      title: `${title} | Njangui`,
      description,
      url: `/offers/${pack.id}`,
      images: pack.image ? [{ url: assetUrl(pack.image), alt: pack.name }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: pack.image ? [{ url: pack.image }] : undefined,
    },
  };
}

export default function OffersLayout({ children }: LayoutProps) {
  return <>{children}</>;
}
