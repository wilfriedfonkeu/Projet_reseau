/**
 * Clés de stockage local — point d'entrée unique.
 *
 * Centraliser ces chaînes évite les divergences entre le module de session,
 * le contexte de langue, le thème et le portefeuille. Les données de session
 * ne sont qu'un cache public : l'autorité reste le cookie serveur signé.
 */
export const STORAGE_KEYS = {
  /** Profil public de l'utilisateur connecté (cache client). */
  currentUser: "dt_current_user",
  /** Annuaire local des profils publics (cache client). */
  users: "dt_users_db",
  /** Langue choisie : `fr` ou `en`. */
  lang: "njangui_lang",
  /** Thème choisi : `light` ou `dark`. */
  theme: "dt_theme",
  /** Historique du portefeuille, par utilisateur. */
  wallet: (userId: string) => `njangui_wallet_${userId}`,
} as const;
