"use client";

import * as React from "react";
import { STORAGE_KEYS } from "@/src/lib/storage-keys";

const subscribe = () => () => {};

/**
 * Émet le script anti-flash uniquement pendant le rendu serveur et l'hydratation.
 * Après hydratation, React 19 avertit si un <script> est créé côté client
 * (il n'est jamais exécuté) ; on le retire donc du DOM une fois la classe
 * déjà appliquée sur <html>.
 */
function useIsServerRender() {
  return React.useSyncExternalStore(
    subscribe,
    () => false,
    () => true,
  );
}

const THEME_BOOT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(STORAGE_KEYS.theme)});var d=t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})();`;

export function ThemeInitScript() {
  const isServerRender = useIsServerRender();
  if (!isServerRender) {
    return null;
  }
  return <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />;
}
