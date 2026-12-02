"use client";
import { useState, useEffect } from "react";
import { loadCustomOffers, subscribeToDataChanges } from "@/src/lib/njangui-data";

/**
 * Charge les offres personnalisées une fois et force un rendu quand le store
 * local change. `setReady` est appelé dans la promesse (hors du corps de
 * l'effet) : pas de cascade de rendus synchrone.
 */
export function useOffersLoader() {
  const [ready, setReady] = useState(false);
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    const unsub = subscribeToDataChanges(() => forceUpdate((n) => n + 1));
    void loadCustomOffers().then(() => setReady(true));
    return unsub;
  }, []);

  return ready;
}
