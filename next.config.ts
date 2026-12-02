import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      // Avatars agences, guides et voyageurs (i.pravatar.cc/...).
      { protocol: "https", hostname: "i.pravatar.cc", pathname: "/**" },
      // Photos de paysages utilisées en fallback (images.unsplash.com/...).
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      // Marqueurs Leaflet (cdnjs + leaflet-color-markers sur GitHub).
      { protocol: "https", hostname: "cdnjs.cloudflare.com", pathname: "/**" },
      { protocol: "https", hostname: "raw.githubusercontent.com", pathname: "/**" },
      // Tuiles de carte Leaflet : a/b/c.tile.openstreetmap.org.
      { protocol: "https", hostname: "**.tile.openstreetmap.org", pathname: "/**" },
      // Carte intégrée sur la page d'accueil.
      { protocol: "https", hostname: "www.openstreetmap.org", pathname: "/**" },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), interest-group=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
