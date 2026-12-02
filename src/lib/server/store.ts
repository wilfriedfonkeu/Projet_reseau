// ============================================================
// Njangui — Écritures de fichiers JSON sûres et atomiques
// ------------------------------------------------------------
// Une file d'attente par fichier sérialise les opérations
// read → modify → write dans un même processus, ce qui évite
// les pertes de mises à jour concurrentes. L'écriture passe
// par un fichier temporaire + rename atomique.
// ============================================================

import { randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

const chains = new Map<string, Promise<void>>();

/** Exécute `task` sans concurrence pour un même fichier. */
export async function withFileLock<T>(file: string, task: () => Promise<T>): Promise<T> {
  const previous = chains.get(file) ?? Promise.resolve();
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chain = previous.then(() => gate);
  chains.set(file, chain);

  await previous;
  try {
    return await task();
  } finally {
    release();
    void chain.then(() => {
      if (chains.get(file) === chain) chains.delete(file);
    });
  }
}

export async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(file, "utf-8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function readJsonStrict<T>(file: string): Promise<T> {
  const raw = await fs.readFile(file, "utf-8");
  return JSON.parse(raw) as T;
}

/** Écrit en JSON de façon atomique (rename) dans le même dossier. */
export async function writeJsonAtomic(file: string, value: unknown): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = path.join(
    path.dirname(file),
    `.${path.basename(file)}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`
  );
  await fs.writeFile(tmp, JSON.stringify(value, null, 2), "utf-8");
  await fs.rename(tmp, file);
}

/**
 * Lit, modifie puis écrit un fichier JSON sous verrou.
 * `mutate` peut renvoyer `null` ou `undefined` pour annuler l'écriture
 * (ex. ressource introuvable / accès refusé).
 */
export async function updateJson<T>(
  file: string,
  fallback: T,
  mutate: (current: T) => T | null | undefined | Promise<T | null | undefined>
): Promise<T | null | undefined> {
  return withFileLock(file, async () => {
    const current = await readJson(file, fallback);
    const next = await mutate(current);
    if (next === null || next === undefined) return next;
    await writeJsonAtomic(file, next);
    return next;
  });
}

export function dataFile(name: string): string {
  return path.join(process.cwd(), "data", name);
}
