import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Rechercher un voyage au Cameroun",
  description:
    "Filtrez les packs touristiques Njangui par destination, catégorie, agence et budget pour préparer votre voyage au Cameroun.",
  alternates: { canonical: "/search" },
  openGraph: {
    type: "website",
    title: "Rechercher un voyage au Cameroun | Njangui",
    description:
      "Trouvez le circuit, la plage ou le safari idéal au Cameroun parmi les offres des agences partenaires Njangui.",
    url: "/search",
  },
};

export default function SearchLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
