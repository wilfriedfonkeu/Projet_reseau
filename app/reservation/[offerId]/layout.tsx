import type { Metadata } from "next";
import customOffersData from "@/data/custom-offers.json";
import { getAllPacks, type PackItem } from "@/src/lib/njangui-data";

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ offerId: string }>;
};

const store = customOffersData as unknown as { custom?: PackItem[] };
const customPacks = store.custom ?? [];

function summarize(text: string | undefined, maxLength = 160): string {
  const normalized = (text ?? "").trim().replace(/\s+/g, " ");
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 1).trimEnd()}…`;
}

function findPack(id: string): PackItem | undefined {
  return [...customPacks, ...getAllPacks()].find((pack) => pack.id === id);
}

export async function generateMetadata({ params }: LayoutProps): Promise<Metadata> {
  const { offerId } = await params;
  const pack = findPack(offerId);

  // Parcours de réservation : page transactionnelle, inutile dans l'indexation.
  return {
    title: pack ? `Réserver ${pack.name}` : "Réservation",
    description: pack
      ? summarize(
          `Réservez en ligne ${pack.name} à ${pack.location} sur Njangui : ${pack.desc}`
        )
      : "Finalisez votre réservation de voyage sur Njangui.",
    robots: { index: false, follow: true },
  };
}

export default function ReservationLayout({ children }: LayoutProps) {
  return <>{children}</>;
}
