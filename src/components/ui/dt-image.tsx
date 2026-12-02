"use client";

import Image, { type ImageProps } from "next/image";
import { assetUrl } from "@/src/lib/assets";

type DtImageProps = Omit<ImageProps, "src"> & {
  /** Les données utilisateur peuvent contenir une source vide ou un data/blob URL. */
  src?: string | null;
};

const DEFAULT_SIZES = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw";

/**
 * Remplace les <img> natifs par next/image sans casser les mises en page existantes.
 * - avec width/height : rendu direct (logos, avatars de taille fixe) ;
 * - sinon : conteneur positionné + image en `fill`, équivalent d'un `object-cover` ;
 * - les sources vides rendent un élément neutre au lieu de faire échouer next/image.
 */
export function DtImage({ src, alt, className = "", width, height, sizes, unoptimized, ...props }: DtImageProps) {
  const source = typeof src === "string" ? src.trim() : "";
  if (!source) return <span aria-hidden="true" className={className} />;

  const rawSource = source.startsWith("data:") || source.startsWith("blob:");
  const imageProps = {
    src: assetUrl(source),
    sizes: sizes ?? DEFAULT_SIZES,
    unoptimized: unoptimized || rawSource,
    ...props,
  };

  if (typeof width === "number" && typeof height === "number") {
    return <Image {...imageProps} alt={alt} width={width} height={height} className={className} />;
  }

  return (
    <span className={`relative block overflow-hidden ${className}`}>
      <Image {...imageProps} alt={alt} fill className="object-cover" />
    </span>
  );
}
