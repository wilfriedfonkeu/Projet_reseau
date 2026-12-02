/**
 * Utilitaires d'URL pour les médias du dépôt.
 *
 * Certains fichiers versionnés comportent des espaces, des accents ou une
 * apostrophe dans leur nom (`Site touristique d'ebogo 1.jpg`). Les navigateurs
 * et `next/image` attendent une URL encodée : on encode chaque segment du
 * chemin sans toucher aux URL externes ni aux data/blob URL.
 */
export function assetUrl(src: string): string {
  const value = src.trim();
  if (!value || /^(?:[a-z][a-z\d+.-]*:|\/\/|#|\?)/i.test(value)) return src;

  try {
    const url = new URL(value, "https://njangui.local");
    const pathname = url.pathname
      .split("/")
      .map((segment) => {
        try {
          // encodeURIComponent laisse l'apostrophe intacte : on l'encode aussi
          // pour obtenir des URL d'assets entièrement ASCII.
          return encodeURIComponent(decodeURIComponent(segment)).replace(/'/g, "%27");
        } catch {
          return encodeURIComponent(segment).replace(/'/g, "%27");
        }
      })
      .join("/");
    return `${pathname}${url.search}${url.hash}`;
  } catch {
    return src;
  }
}
