import type { Metadata } from "next";
import { HOTELS_NEARBY } from "@/src/lib/njangui-data";
import { assetUrl } from "@/src/lib/assets";

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
};

function summarize(text: string | undefined, maxLength = 160): string {
  const normalized = (text ?? "").trim().replace(/\s+/g, " ");
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 1).trimEnd()}…`;
}

export async function generateMetadata({ params }: LayoutProps): Promise<Metadata> {
  const { id } = await params;
  const hotel = HOTELS_NEARBY.find((item) => item.id === id);

  if (!hotel) {
    return {
      title: "Hôtel introuvable",
      description: "Cet établissement n'est pas disponible sur Njangui.",
      robots: { index: false, follow: true },
    };
  }

  const title = `${hotel.name} — ${hotel.city}`;
  const description = summarize(
    `${hotel.desc} À partir de ${hotel.pricePerNight} FCFA la nuit.`
  );

  return {
    title,
    description,
    alternates: { canonical: `/hotel/${hotel.id}` },
    openGraph: {
      type: "website",
      title: `${title} | Njangui`,
      description,
      url: `/hotel/${hotel.id}`,
      images: [{ url: assetUrl(hotel.image), alt: hotel.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: hotel.image }],
    },
  };
}

export default function HotelLayout({ children }: LayoutProps) {
  return <>{children}</>;
}
