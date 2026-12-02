import type { Metadata } from "next";

// /home redirige vers / : on évite une page dupliquée dans l'index.
export const metadata: Metadata = {
  title: "Accueil",
  description: "Plateforme camerounaise de tourisme : packs, circuits et réservations en ligne.",
  alternates: { canonical: "/" },
  robots: { index: false, follow: true },
};

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
