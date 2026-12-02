// ============================================================
// Njangui — Session & annuaire utilisateurs (côté client)
// ------------------------------------------------------------
// Sécurité : AUCUN identifiant (mot de passe / hash) n'est
// stocké ni exposé dans ce module. L'authentification est
// validée côté serveur via /api/auth/* (cookie httpOnly).
// Ce module ne conserve que le profil public et l'annuaire.
// ============================================================

import { STORAGE_KEYS } from "./storage-keys";

export type UserRole = "tourist" | "agency" | "hotel" | "agence-voyages" | "guide" | "admin";

/** Rôles qu'un visiteur peut choisir à l'inscription. `admin` est volontairement absent. */
export const REGISTERABLE_ROLES: readonly UserRole[] = [
  "tourist",
  "agency",
  "hotel",
  "agence-voyages",
  "guide",
];

export interface DtUser {
  id: string;
  email: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  phone: string;
  avatar?: string;
  // Champs spécifiques selon le rôle
  companyName?: string; // agence, hôtel, transport
  city?: string;
  specialty?: string; // guide
  languages?: string[]; // guide
  guideId?: string; // guide touristique
  plan?: string; // agence
  verified?: boolean;
  accountStatus?: "active" | "suspended";
  createdAt: string;
}

export type AuthErrorCode =
  | "invalid_credentials"
  | "account_suspended"
  | "email_taken"
  | "invalid_role"
  | "invalid_payload"
  | "network_error";

export interface AuthResult {
  user: DtUser | null;
  error: AuthErrorCode | null;
}

export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  companyName?: string;
}

export function isAccountActive(user?: Pick<DtUser, "accountStatus"> | null): boolean {
  return !!user && user.accountStatus !== "suspended";
}

// ─── Comptes de démonstration (données PUBLICS, sans mot de passe) ──────────
export const DEMO_ACCOUNTS: DtUser[] = [
  // ── TOURISTES ────────────────────────────────────────────────
  {
    id: "usr_001",
    email: "aicha@njangui.cm",
    role: "tourist",
    firstName: "Aïcha",
    lastName: "Nkomo",
    phone: "+237 6 99 00 00 01",
    avatar: "https://i.pravatar.cc/80?img=5",
    city: "Douala",
    verified: true,
    createdAt: "2025-11-10",
  },
  {
    id: "usr_002",
    email: "jean@njangui.cm",
    role: "tourist",
    firstName: "Jean-Marc",
    lastName: "Beti",
    phone: "+237 6 77 11 22 33",
    avatar: "https://i.pravatar.cc/80?img=6",
    city: "Yaoundé",
    verified: true,
    createdAt: "2025-12-05",
  },
  {
    id: "usr_003",
    email: "sandrine@njangui.cm",
    role: "tourist",
    firstName: "Sandrine",
    lastName: "Kameni",
    phone: "+237 6 55 44 33 22",
    avatar: "https://i.pravatar.cc/80?img=7",
    city: "Bafoussam",
    verified: true,
    createdAt: "2026-01-15",
  },

  // ── GUIDES TOURISTIQUES ──────────────────────────────────────
  {
    id: "usr_010",
    email: "guide.mboma@njangui.cm",
    role: "guide",
    firstName: "Paul",
    lastName: "Mboma",
    phone: "+237 6 88 00 11 22",
    avatar: "https://i.pravatar.cc/80?img=12",
    city: "Kribi",
    specialty: "Eco-tourisme & Randonnée",
    languages: ["Français", "Anglais", "Bassa"],
    guideId: "g11",
    verified: true,
    createdAt: "2025-10-01",
  },
  {
    id: "usr_011",
    email: "guide.fouda@njangui.cm",
    role: "guide",
    firstName: "Marie",
    lastName: "Fouda",
    phone: "+237 6 66 77 88 99",
    avatar: "https://i.pravatar.cc/80?img=9",
    city: "Yaoundé",
    specialty: "Patrimoine culturel & Histoire",
    languages: ["Français", "Anglais", "Ewondo"],
    guideId: "g4",
    verified: true,
    createdAt: "2025-09-20",
  },

  // ── AGENCES TOURISTIQUES (Tenants) ───────────────────────────
  {
    id: "usr_020",
    email: "evasion@njangui.cm",
    role: "agency",
    firstName: "Directeur",
    lastName: "Évasion Cameroun",
    phone: "+237 6 99 00 00 00",
    avatar: "https://i.pravatar.cc/80?img=1",
    companyName: "Évasion Cameroun",
    city: "Douala",
    plan: "semester",
    verified: true,
    createdAt: "2025-08-15",
  },
  {
    id: "usr_021",
    email: "montaventure@njangui.cm",
    role: "agency",
    firstName: "Gérant",
    lastName: "Mont Aventure",
    phone: "+237 6 88 99 00 11",
    avatar: "https://i.pravatar.cc/80?img=2",
    companyName: "Mont Aventure",
    city: "Yaoundé",
    plan: "yearly",
    verified: true,
    createdAt: "2025-07-01",
  },
  {
    id: "usr_022",
    email: "afriquesauvage@njangui.cm",
    role: "agency",
    firstName: "Responsable",
    lastName: "Afrique Sauvage",
    phone: "+237 6 77 00 11 22",
    avatar: "https://i.pravatar.cc/80?img=4",
    companyName: "Afrique Sauvage",
    city: "Garoua",
    plan: "monthly",
    verified: true,
    createdAt: "2026-01-10",
  },

  // ── HÔTELIERS (Tenants) ──────────────────────────────────────
  {
    id: "usr_030",
    email: "lafalaise@njangui.cm",
    role: "hotel",
    firstName: "Manager",
    lastName: "La Falaise",
    phone: "+237 6 55 00 11 22",
    avatar: "https://i.pravatar.cc/80?img=15",
    companyName: "Hôtel La Falaise",
    city: "Douala",
    verified: true,
    createdAt: "2025-09-10",
  },
  {
    id: "usr_031",
    email: "kribibeach@njangui.cm",
    role: "hotel",
    firstName: "Directrice",
    lastName: "Kribi Beach",
    phone: "+237 6 44 55 66 77",
    avatar: "https://i.pravatar.cc/80?img=16",
    companyName: "Kribi Beach Hotel",
    city: "Kribi",
    verified: true,
    createdAt: "2025-11-01",
  },

  // ── AGENCES DE VOYAGES (Tenants) ───────────────────────────
  {
    id: "usr_040",
    email: "transcam@njangui.cm",
    role: "agence-voyages",
    firstName: "Directeur",
    lastName: "Trans-Cameroun",
    phone: "+237 6 33 44 55 66",
    avatar: "https://i.pravatar.cc/80?img=20",
    companyName: "Trans-Cameroun",
    city: "Bafoussam",
    verified: true,
    createdAt: "2025-10-15",
  },
  {
    id: "usr_041",
    email: "starvoyages@njangui.cm",
    role: "agence-voyages",
    firstName: "Manager",
    lastName: "Star Voyages",
    phone: "+237 6 22 33 44 55",
    avatar: "https://i.pravatar.cc/80?img=21",
    companyName: "Star Voyages",
    city: "Yaoundé",
    verified: true,
    createdAt: "2025-08-20",
  },

  // ── ADMIN NJANGUI ──────────────────────────────────────────
  {
    id: "usr_099",
    email: "admin@njangui.cm",
    role: "admin",
    firstName: "Super",
    lastName: "Admin",
    phone: "+237 6 00 00 00 00",
    avatar: "https://i.pravatar.cc/80?img=33",
    verified: true,
    createdAt: "2025-01-01",
  },
];

const STORAGE_KEY = STORAGE_KEYS.currentUser;
const USERS_KEY = STORAGE_KEYS.users;

const AUTH_EVENT = "dt-auth-change";
/** Émis uniquement quand l'annuaire serveur change (évite les boucles avec `dt-auth-change`). */
export const USERS_CHANGE_EVENT = "njangui:users-change";

/**
 * Snapshot stable pour `useSyncExternalStore` : `getCurrentUser()` reconstruit un
 * nouvel objet à chaque appel, ce qui provoquerait une boucle de rendu. On ne
 * recalcule donc que lorsque la chaîne brute du localStorage change.
 */
let authSnapshotCache: { raw: string | null; user: DtUser | null } | null = null;

export function invalidateAuthSnapshot() {
  authSnapshotCache = null;
}

function notifyAuthChange() {
  invalidateAuthSnapshot();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(AUTH_EVENT));
  }
}

/** Lecture du profil public pour le hook React (jamais de valeur côté serveur). */
export function getAuthSnapshot(): DtUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(STORAGE_KEY);
  if (authSnapshotCache && authSnapshotCache.raw === raw) {
    return authSnapshotCache.user;
  }
  const user = getCurrentUser();
  authSnapshotCache = { raw, user };
  return user;
}

/** Champs que l'utilisateur peut modifier lui-même (élération de privilèges bloquée). */
const PROFILE_FIELDS: readonly (keyof DtUser)[] = [
  "firstName",
  "lastName",
  "phone",
  "avatar",
  "city",
  "companyName",
  "specialty",
  "languages",
  "plan",
];

/**
 * Champs cosmétiques conservés depuis un ancien localStorage quand le serveur
 * ne les connaît pas encore. `plan` est exclu : décision serveur uniquement.
 */
const LOCAL_FALLBACK_FIELDS: readonly (keyof DtUser)[] = PROFILE_FIELDS.filter(
  (field) => field !== "plan"
);

/** Migration explicite des anciens rôles : valeur inconnue => tourist (jamais transporteur). */
const LEGACY_ROLES: Record<string, UserRole> = {
  touriste: "tourist",
  tourist: "tourist",
  visiteur: "tourist",
  agence: "agency",
  "agence-touristique": "agency",
  agency: "agency",
  hotelier: "hotel",
  "hôtelier": "hotel",
  hotel: "hotel",
  "agence-voyages": "agence-voyages",
  "agence de voyages": "agence-voyages",
  "travel-agency": "agence-voyages",
  transporteur: "agence-voyages",
  guide: "guide",
  "guide-touristique": "guide",
  admin: "admin",
  administrateur: "admin",
};

export function normalizeRole(value: unknown): UserRole {
  return LEGACY_ROLES[String(value ?? "").toLowerCase().trim()] ?? "tourist";
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

/** Supprime toute trace de credential, y compris dans un ancien localStorage contaminé. */
function publicUser<T extends Record<string, unknown>>(value: T): DtUser {
  const clean = { ...value } as Record<string, unknown>;
  delete clean.password;
  delete clean.passwordHash;
  delete clean.salt;
  return clean as unknown as DtUser;
}

function withDefaults(user: DtUser): DtUser {
  const cleaned = publicUser(user as unknown as Record<string, unknown>);
  return {
    ...cleaned,
    email: cleaned.email.endsWith("@dreamtour.cm")
      ? cleaned.email.replace("@dreamtour.cm", "@njangui.cm")
      : cleaned.email,
    role: normalizeRole(cleaned.role),
    accountStatus: cleaned.accountStatus === "suspended" ? "suspended" : "active",
  };
}

// ─── Initialise l'annuaire public si vide ──────────────────────────────────
function initUsersDb() {
  if (typeof window === "undefined") return;
  const existing = safeParse<DtUser[]>(localStorage.getItem(USERS_KEY), []);
  let users = Array.isArray(existing) ? existing.map(withDefaults) : [];
  const ids = new Set(users.map((u) => u.id));
  const missing = DEMO_ACCOUNTS.filter((d) => !ids.has(d.id)).map((u) => withDefaults(u));
  if (missing.length > 0 || users.length !== existing.length) {
    users = [...users, ...missing];
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }
}

// ─── Récupère tous les utilisateurs publics ────────────────────────────────
function getUsers(): DtUser[] {
  if (typeof window === "undefined") return [];
  initUsersDb();
  const users = safeParse<DtUser[]>(localStorage.getItem(USERS_KEY), []);
  return (Array.isArray(users) ? users : []).map(withDefaults);
}

function persistSession(user: DtUser) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(publicUser(user as unknown as Record<string, unknown>)));
  notifyAuthChange();
}

function clearSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
  notifyAuthChange();
}

async function postAuth(path: string, body: unknown): Promise<AuthResult> {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(body),
    });
    const data = (await response.json().catch(() => ({}))) as {
      user?: DtUser;
      error?: AuthErrorCode;
    };
    if (!response.ok || !data.user) {
      return { user: null, error: data.error ?? "network_error" };
    }
    return { user: withDefaults(data.user), error: null };
  } catch {
    return { user: null, error: "network_error" };
  }
}

// ─── Connexion (validée serveur, cookie httpOnly) ──────────────────────────
export async function login(email: string, password: string): Promise<AuthResult> {
  const result = await postAuth("/api/auth/login", { email, password });
  if (result.user) persistSession(result.user);
  return result;
}

/** Connexion démo sans mot de passe côté client (comptes non-admin uniquement). */
export async function loginDemo(userId: string): Promise<AuthResult> {
  const result = await postAuth("/api/auth/demo-login", { userId });
  if (result.user) persistSession(result.user);
  return result;
}

// ─── Inscription (rôle validé côté client ET serveur) ──────────────────────
export async function register(data: RegisterData): Promise<AuthResult> {
  if (!REGISTERABLE_ROLES.includes(data.role)) {
    return { user: null, error: "invalid_role" };
  }
  const result = await postAuth("/api/auth/register", data);
  if (!result.user) return result;
  const users = getUsers();
  if (!users.some((u) => u.id === result.user?.id)) {
    users.push(result.user);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }
  persistSession(result.user);
  return result;
}

// ─── Récupérer l'utilisateur courant (profil public uniquement) ────────────
export function getCurrentUser(): DtUser | null {
  if (typeof window === "undefined") return null;
  const raw = safeParse<Record<string, unknown>>(localStorage.getItem(STORAGE_KEY), {} as Record<string, unknown>);
  if (!raw || typeof raw.id !== "string") return null;
  const session = withDefaults(publicUser(raw));
  const fresh = getUserById(session.id);
  if (!fresh || !isAccountActive(fresh)) {
    clearSession();
    return null;
  }
  return fresh;
}

/**
 * Reconcile le profil local avec la session serveur : identité, rôle, statut,
 * `verified` et `plan` font autorité côté serveur. Seuls les champs cosmétiques
 * absents côté serveur sont repris du cache local (migration des anciens comptes).
 */
export function syncSessionWithServer(serverUser: DtUser): DtUser | null {
  if (typeof window === "undefined") return null;
  const server = withDefaults(publicUser(serverUser as unknown as Record<string, unknown>));
  if (!isAccountActive(server)) {
    clearSession();
    return null;
  }
  const local = getCurrentUser();
  const merged: DtUser = { ...server };
  if (local?.id === server.id) {
    for (const field of LOCAL_FALLBACK_FIELDS) {
      if (merged[field] === undefined && local[field] !== undefined) {
        (merged as unknown as Record<string, unknown>)[field] = local[field];
      }
    }
  }
  const updated = applyServerUser(merged);
  // Le cookie serveur fait autorité : on persiste la session même si le cache
  // local était vide (ex. localStorage vidé mais cookie encore valide).
  persistSession(merged);
  notifyAuthChange();
  return updated;
}

// ─── Déconnexion ───────────────────────────────────────────────────────────
export function logout() {
  clearSession();
  if (typeof window !== "undefined") {
    void fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }).catch(() => undefined);
  }
}

// ─── Allowlists de mise à jour ────────────────────────────────────────────
function pickAllowlisted(
  source: Partial<DtUser>,
  fields: readonly (keyof DtUser)[]
): Partial<DtUser> {
  const picked: Partial<DtUser> = {};
  for (const field of fields) {
    if (source[field] !== undefined) {
      (picked as Record<string, unknown>)[field] = source[field];
    }
  }
  return picked;
}

/**
 * Mise à jour du profil via le serveur. Sa réponse est la seule source de vérité :
 * en cas d'échec (réseau, champ interdit, plan invalide), rien n'est appliqué localement.
 */
export async function updateProfile(updates: Partial<DtUser>): Promise<DtUser | null> {
  const current = getCurrentUser();
  if (!current) return null;
  const allowed = pickAllowlisted(updates, PROFILE_FIELDS);
  if (Object.keys(allowed).length === 0) return current;
  try {
    const response = await fetch("/api/auth/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(allowed),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { user?: DtUser };
    if (!data.user || data.user.id !== current.id) return null;
    return applyServerUser(data.user);
  } catch {
    return null;
  }
}

/** Applique un profil validé par le serveur au cache local (annuaire + session). */
export function applyServerUser(serverUser: DtUser): DtUser {
  const clean = withDefaults(publicUser(serverUser as unknown as Record<string, unknown>));
  const users = getUsers();
  const index = users.findIndex((candidate) => candidate.id === clean.id);
  if (index === -1) users.push(clean);
  else users[index] = { ...users[index], ...clean };
  localStorage.setItem(USERS_KEY, JSON.stringify(users));

  const current = getCurrentUser();
  if (current?.id === clean.id) {
    if (!isAccountActive(clean)) clearSession();
    else persistSession(clean);
  }
  notifyAuthChange();
  return clean;
}

// ─── Récupérer tous les utilisateurs publics ──────────────────────────────
export function getAllUsers(): DtUser[] {
  return getUsers();
}

export function getUserById(id: string): DtUser | undefined {
  return getUsers().find((u) => u.id === id);
}

/**
 * Synchronise l'annuaire local avec la base serveur (`data/users.json`).
 * Sans ce chargement, une inscription faite sur un autre navigateur resterait
 * invisible dans la messagerie des autres acteurs : le répertoire local ne
 * connaissait que les comptes de démonstration figés dans le bundle.
 *
 * - une seule requête en vol (appelée par l'AuthProvider ET par la messagerie) ;
 * - écriture et événement uniquement si les données changent réellement, pour
 *   éviter une boucle refresh → event → refresh ;
 * - fusion avec le cache local afin de conserver les champs cosmétiques déjà
 *   présents, tout en laissant le serveur faire autorité sur le profil public.
 */
let usersSyncInFlight: Promise<void> | null = null;

export function loadUsersFromServer(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (usersSyncInFlight) return usersSyncInFlight;

  usersSyncInFlight = (async () => {
    try {
      const response = await fetch("/api/users", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!response.ok) return;
      const data = (await response.json().catch(() => null)) as { users?: DtUser[] } | null;
      if (!data || !Array.isArray(data.users)) return;

      const byId = new Map<string, DtUser>();
      for (const user of getUsers()) byId.set(user.id, user);
      for (const raw of data.users) {
        const user = withDefaults(publicUser(raw as unknown as Record<string, unknown>));
        if (!user.id) continue;
        const previous = byId.get(user.id);
        byId.set(user.id, previous ? { ...previous, ...user } : user);
      }

      const merged = JSON.stringify([...byId.values()]);
      if (localStorage.getItem(USERS_KEY) === merged) return;
      localStorage.setItem(USERS_KEY, merged);
      window.dispatchEvent(new Event(USERS_CHANGE_EVENT));
    } catch {
      // Serveur momentanément indisponible : on conserve l'annuaire en cache.
    } finally {
      usersSyncInFlight = null;
    }
  })();

  return usersSyncInFlight;
}

// Les modifications administratives (statut de compte) passent exclusivement
// par PATCH /api/admin/users/[id]/status, puis par applyServerUser() côté client.

// ─── Comptes enregistrés par rôle (hôteliers, agences de voyages, ...) ────
export function getUsersByRoles(roles: UserRole[], options?: { includeInactive?: boolean }): DtUser[] {
  return getUsers().filter(
    (u) => roles.includes(u.role) && (options?.includeInactive || isAccountActive(u))
  );
}

// ─── Redirection selon le rôle ────────────────────────────────────────────
export const ROLE_REDIRECT: Record<UserRole, string> = {
  tourist: "/dashboard/tourist",
  agency: "/dashboard/agency",
  hotel: "/dashboard/hotel",
  "agence-voyages": "/dashboard/agence-voyages",
  guide: "/dashboard/guide",
  admin: "/dashboard/admin",
};
