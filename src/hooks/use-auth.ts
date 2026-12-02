"use client";

// Point d'entrée unique : l'ancien hook local (source de vérité dupliquée)
// est remplacé par le contexte partagé, qui expose désormais `loading`.
export { useAuth } from "@/src/lib/auth-context";
