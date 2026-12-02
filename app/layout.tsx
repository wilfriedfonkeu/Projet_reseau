import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/src/components/ui/sonner";
import { LangProvider } from "@/src/lib/lang";
import { AuthProvider } from "@/src/lib/auth-context";
import { ThemeProvider } from "@/src/lib/theme";
import { ThemeInitScript } from "@/src/components/theme-init-script";
import { assetUrl } from "@/src/lib/assets";

const siteTitle = "Njangui — Des souvenirs, au-delà des frontières";
const siteDescription =
  "Plateforme camerounaise de tourisme : packs, circuits, hébergements et réservations en ligne.";
// Domaine public par défaut, surchargeable en production (ex. NEXT_PUBLIC_SITE_URL=https://exemple.cm).
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://njangui.cm";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteTitle,
    template: "%s | Njangui",
  },
  description: siteDescription,
  applicationName: "Njangui",
  keywords: [
    "Njangui",
    "tourisme Cameroun",
    "voyage Cameroun",
    "packs touristiques",
    "circuits",
    "hôtels",
    "réservation en ligne",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "fr_CM",
    url: "/",
    siteName: "Njangui",
    title: siteTitle,
    description: siteDescription,
    images: [
      {
        url: assetUrl("/images/plages/grand-batanga/grand-batanga-1.jpg"),
        width: 1200,
        height: 630,
        alt: "Plage de Grand Batanga au Cameroun",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: [assetUrl("/images/plages/grand-batanga/grand-batanga-1.jpg")],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        {/* Applique le thème avant l'hydratation pour éviter tout flash clair/sombre. */}
        <ThemeInitScript />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- police globale du layout racine App Router */}
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Nunito:wght@300;400;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <ThemeProvider>
          <LangProvider>
            <AuthProvider>
              {children}
            </AuthProvider>
          </LangProvider>
        </ThemeProvider>
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
