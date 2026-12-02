import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tarifs et abonnements",
  description:
    "Découvrez les abonnements Njangui pour les agences : publications d'offres, visibilité et commissions transparentes.",
  alternates: { canonical: "/pricing" },
  openGraph: {
    type: "website",
    title: "Tarifs et abonnements | Njangui",
    description:
      "Découvrez les abonnements Njangui pour publier vos offres et développer votre activité touristique au Cameroun.",
    url: "/pricing",
  },
};

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
