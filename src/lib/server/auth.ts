// ============================================================
// Njangui — Authentification serveur (Node runtime uniquement)
// ------------------------------------------------------------
// Les mots de passe ne quittent jamais le serveur : ils sont
// hashés avec scrypt + sel aléatoire dans data/users.json.
// La session est un cookie httpOnly signé HMAC-SHA256.
// ============================================================

import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import {
  DEMO_ACCOUNTS,
  REGISTERABLE_ROLES,
  normalizeRole,
  type DtUser,
  type UserRole,
} from "@/src/lib/auth-store";
import { dataFile, readJson, withFileLock, writeJsonAtomic } from "@/src/lib/server/store";
import { profileSchema } from "@/src/lib/server/validation";

const USERS_FILE = path.join(process.cwd(), "data", "users.json");
const SESSION_COOKIE = "njangui_session";
const SESSION_TTL = 60 * 60 * 24 * 7; // 7 jours
const SECRET =
  process.env.AUTH_SECRET ??
  "njangui-dev-secret-a-changer-en-production";

/** Credentials de démonstration : serveur uniquement, jamais importés par le client. */
const DEMO_PASSWORDS: Record<string, string> = {
  "aicha@njangui.cm": "password123",
  "jean@njangui.cm": "password123",
  "sandrine@njangui.cm": "password123",
  "guide.mboma@njangui.cm": "password123",
  "guide.fouda@njangui.cm": "password123",
  "evasion@njangui.cm": "password123",
  "montaventure@njangui.cm": "password123",
  "afriquesauvage@njangui.cm": "password123",
  "lafalaise@njangui.cm": "password123",
  "kribibeach@njangui.cm": "password123",
  "transcam@njangui.cm": "password123",
  "starvoyages@njangui.cm": "password123",
  "admin@njangui.cm": "admin123",
};

interface ServerUser extends DtUser {
  passwordHash: string;
  salt: string;
}

function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  return { salt, passwordHash: scryptSync(password, salt, 64).toString("hex") };
}

function verifyPassword(user: ServerUser, password: string): boolean {
  try {
    const stored = Buffer.from(user.passwordHash, "hex");
    const candidate = scryptSync(password, user.salt, stored.length);
    return stored.length === candidate.length && timingSafeEqual(stored, candidate);
  } catch {
    return false;
  }
}

function toPublic(user: ServerUser): DtUser {
  const profile = { ...user } as Record<string, unknown>;
  delete profile.passwordHash;
  delete profile.salt;
  return profile as unknown as DtUser;
}

function seedUsers(): ServerUser[] {
  return DEMO_ACCOUNTS.map((account) => {
    const password = DEMO_PASSWORDS[account.email] ?? randomBytes(24).toString("hex");
    return {
      ...account,
      accountStatus: account.accountStatus ?? "active",
      ...hashPassword(password),
    };
  });
}

/** Écriture atomique : les lecteurs ne voient jamais un fichier partiellement écrit. */
async function writeUsers(users: ServerUser[]): Promise<void> {
  await writeJsonAtomic(USERS_FILE, users);
}

/**
 * Toute modification de la base utilisateurs est sérialisée : lecture,
 * décision et écriture ont lieu dans le même verrou (plus de perte de mise à jour).
 */
async function mutateUsers<T>(mutate: (users: ServerUser[]) => T | Promise<T>): Promise<T> {
  return withFileLock(USERS_FILE, async () => {
    const users = await readUsers();
    const result = await mutate(users);
    await writeUsers(users);
    return result;
  });
}

async function readUsers(): Promise<ServerUser[]> {
  try {
    const raw = await fs.readFile(USERS_FILE, "utf-8");
    const parsed = JSON.parse(raw) as ServerUser[];
    if (!Array.isArray(parsed)) throw new Error("Format de la base utilisateurs invalide");
    return parsed.map((user) => ({
      ...user,
      role: normalizeRole(user.role),
      email: user.email.endsWith("@dreamtour.cm")
        ? user.email.replace("@dreamtour.cm", "@njangui.cm")
        : user.email,
      accountStatus: user.accountStatus === "suspended" ? "suspended" : "active",
    }));
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== "ENOENT") throw error;
    const seeded = seedUsers();
    await writeUsers(seeded);
    return seeded;
  }
}

function base64url(value: string): string {
  return Buffer.from(value, "utf-8").toString("base64url");
}

function sign(payload: string): string {
  return createHmac("sha256", SECRET).update(payload).digest("base64url");
}

function createSessionToken(userId: string): string {
  const issuedAt = Date.now();
  const payload = base64url(
    JSON.stringify({ uid: userId, iat: issuedAt, exp: issuedAt + SESSION_TTL * 1000 })
  );
  return `${payload}.${sign(payload)}`;
}

function readSessionToken(request: Request): string | null {
  const cookie = request.headers.get("cookie") ?? "";
  for (const part of cookie.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SESSION_COOKIE) {
      try {
        return decodeURIComponent(rest.join("="));
      } catch {
        return null;
      }
    }
  }
  return null;
}

function verifySessionToken(token: string | null): string | null {
  if (!token) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;
  const expected = Buffer.from(sign(payload));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8")) as {
      uid?: string;
      exp?: number;
    };
    if (typeof decoded.uid !== "string" || typeof decoded.exp !== "number") return null;
    if (decoded.exp <= Date.now()) return null;
    return decoded.uid;
  } catch {
    return null;
  }
}

/**
 * Annuaire public des comptes, source de vérité pour les contacts de la
 * messagerie. Les champs privés (hash, sel) sont retirés ; le statut est
 * conservé pour que les suspensions soient propagées à tous les acteurs.
 */
export async function listPublicUsers(): Promise<DtUser[]> {
  const users = await readUsers();
  return users.map(toPublic);
}

export async function getSessionUser(request: Request): Promise<DtUser | null> {
  const userId = verifySessionToken(readSessionToken(request));
  if (!userId) return null;
  try {
    const users = await readUsers();
    const user = users.find((candidate) => candidate.id === userId);
    if (!user || user.accountStatus === "suspended") return null;
    return toPublic(user);
  } catch {
    return null;
  }
}

/** Garde de route : renvoie une réponse 401/403, ou `null` si la requête est autorisée. */
export async function authorize(
  request: Request,
  roles?: readonly UserRole[]
): Promise<{ user: DtUser | null; response: NextResponse | null }> {
  const user = await getSessionUser(request);
  if (!user) {
    return {
      user: null,
      response: NextResponse.json({ error: "unauthorized" }, { status: 401 }),
    };
  }
  if (roles && !roles.includes(user.role)) {
    return {
      user,
      response: NextResponse.json({ error: "forbidden" }, { status: 403 }),
    };
  }
  return { user, response: null };
}

export function withSession<T extends NextResponse>(response: T, userId: string): T {
  response.cookies.set({
    name: SESSION_COOKIE,
    value: createSessionToken(userId),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL,
  });
  return response;
}

export function withoutSession<T extends NextResponse>(response: T): T {
  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function authenticate(email: string, password: string): Promise<DtUser | null> {
  const users = await readUsers();
  const user = users.find(
    (candidate) => candidate.email.toLowerCase() === email.trim().toLowerCase()
  );
  if (!user || !verifyPassword(user, password)) return null;
  return toPublic(user);
}

export async function registerUser(data: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  companyName?: string;
}): Promise<{ user: DtUser | null; error: "email_taken" | "invalid_role" | "invalid_payload" | null }> {
  if (!REGISTERABLE_ROLES.includes(data.role)) {
    return { user: null, error: "invalid_role" };
  }
  const email = data.email.trim().toLowerCase();
  const required = [data.firstName, data.lastName, data.phone, data.password];
  if (
    !email.includes("@") ||
    required.some((value) => typeof value !== "string" || value.trim().length === 0) ||
    data.password.length < 6
  ) {
    return { user: null, error: "invalid_payload" };
  }
  return mutateUsers((users) => {
    if (users.some((candidate) => candidate.email.toLowerCase() === email)) {
      return { user: null, error: "email_taken" as const };
    }
    const created: ServerUser = {
      id: `usr_${randomBytes(8).toString("hex")}`,
      email,
      role: data.role,
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      phone: data.phone.trim(),
      companyName: data.companyName?.trim() || undefined,
      verified: false,
      accountStatus: "active",
      createdAt: new Date().toISOString().slice(0, 10),
      ...hashPassword(data.password),
    };
    users.push(created);
    return { user: toPublic(created), error: null };
  });
}

/**
 * Connexion rapide de démonstration. Seuls les comptes de démo (`usr_XXX`)
 * sont acceptés : les comptes inscrits en production ont un id plus long et
 * restent protégés par leur mot de passe. Le compte admin de démo est inclus.
 */
export async function findDemoUser(userId: string): Promise<DtUser | null> {
  if (typeof userId !== "string" || !/^usr_\d{3}$/.test(userId)) return null;
  const demo = DEMO_ACCOUNTS.find((account) => account.id === userId);
  if (!demo) return null;
  const users = await readUsers();
  const stored = users.find((candidate) => candidate.id === userId);
  if (!stored || stored.accountStatus === "suspended") return null;
  return toPublic(stored);
}

// ============================================================
// LOT B — Profil et statut de compte (source de vérité serveur)
// ============================================================

type ProfileError = "invalid_payload" | "invalid_plan" | "forbidden" | "unauthorized";

async function publishedPlanIds(): Promise<string[]> {
  const parsed = await readJson<Array<{ id?: unknown; published?: unknown }>>(
    dataFile("subscription-plans.json"),
    []
  );
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter((plan) => typeof plan.id === "string" && plan.published !== false)
    .map((plan) => plan.id as string);
}

export async function updateProfileForUser(
  userId: string,
  updates: Record<string, unknown>
): Promise<{ user: DtUser | null; error: ProfileError | null }> {
  // `profileSchema` est strict : `verified`, `role`, `email`, `accountStatus`
  // et tout mot de passe sont rejetés avant toute écriture.
  const parsed = profileSchema.safeParse(updates);
  if (!parsed.success) return { user: null, error: "invalid_payload" };

  const cleaned: Record<string, unknown> = { ...parsed.data };
  if (cleaned.plan !== undefined) {
    const published = await publishedPlanIds();
    if (cleaned.plan !== undefined && !published.includes(cleaned.plan as string)) {
      return { user: null, error: "invalid_plan" };
    }
  }

  return mutateUsers((users) => {
    const index = users.findIndex((candidate) => candidate.id === userId);
    if (index === -1 || users[index].accountStatus === "suspended") {
      return { user: null, error: "unauthorized" as const };
    }
    if (cleaned.plan !== undefined && users[index].role !== "agency") {
      return { user: null, error: "forbidden" as const };
    }

    // `verified` est décerné côté serveur après activation d'un plan publié.
    if (cleaned.plan !== undefined) cleaned.verified = true;

    const updated: ServerUser = {
      ...users[index],
      ...cleaned,
      // Identité et privilèges restent sous contrôle serveur.
      id: users[index].id,
      email: users[index].email,
      role: users[index].role,
      accountStatus: users[index].accountStatus,
    };
    users[index] = updated;
    return { user: toPublic(updated), error: null };
  });
}

/** Un admin peut suspendre/réactiver un compte non-admin, jamais le sien. */
export async function setAccountStatus(
  userId: string,
  status: "active" | "suspended",
  adminId: string
): Promise<{ user: DtUser | null; error: "cannot_suspend_self" | "forbidden" | "user_not_found" | null }> {
  if (userId === adminId) return { user: null, error: "cannot_suspend_self" };

  return mutateUsers((users) => {
    const index = users.findIndex((candidate) => candidate.id === userId);
    if (index === -1) return { user: null, error: "user_not_found" as const };
    if (users[index].role === "admin") return { user: null, error: "forbidden" as const };

    users[index] = { ...users[index], accountStatus: status };
    return { user: toPublic(users[index]), error: null };
  });
}
