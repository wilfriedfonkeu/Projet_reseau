import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { authorize } from "@/src/lib/server/auth";

const MAX_SIZE = 5 * 1024 * 1024; // 5 Mo

/** Extensions dérivées du MIME déclaré (jamais du nom fourni par le client). */
const ALLOWED: Record<string, { ext: string; signature: (buffer: Buffer) => boolean }> = {
  "image/jpeg": {
    ext: "jpg",
    signature: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  "image/png": {
    ext: "png",
    signature: (b) =>
      b.length > 8 &&
      b[0] === 0x89 && b.toString("ascii", 1, 4) === "PNG" &&
      b.toString("ascii", 4, 8) === "\r\n\x1a\n",
  },
  "image/webp": {
    ext: "webp",
    signature: (b) => b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP",
  },
  "image/gif": {
    ext: "gif",
    signature: (b) => b.length > 6 && ["GIF87a", "GIF89a"].includes(b.toString("ascii", 0, 6)),
  },
};

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function POST(request: Request) {
  const { user, response } = await authorize(request);
  if (response) return response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  if (file.size === 0 || file.size > MAX_SIZE) {
    return NextResponse.json({ error: "Fichier trop volumineux (5 Mo maximum)" }, { status: 413 });
  }

  const type = ALLOWED[file.type];
  if (!type) {
    return NextResponse.json(
      { error: "Format non autorisé (JPEG, PNG, WebP ou GIF uniquement)" },
      { status: 415 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!type.signature(buffer)) {
    return NextResponse.json({ error: "Le contenu du fichier ne correspond pas à son type" }, { status: 415 });
  }

  // Le dossier de destination est déduit de la session serveur, jamais du formulaire :
  // un utilisateur ne peut pas écrire dans l'espace d'une autre agence.
  const isPartner = ["agency", "hotel", "agence-voyages"].includes(user!.role);
  const slug = (isPartner ? slugify(user!.companyName ?? "") : "") || "avatars";

  const baseDir = path.resolve(process.cwd(), "public", "images", "agency-uploads");
  const dir = path.resolve(baseDir, slug);
  if (dir !== baseDir && !dir.startsWith(baseDir + path.sep)) {
    return NextResponse.json({ error: "Chemin de destination invalide" }, { status: 400 });
  }

  const filename = `${randomUUID()}.${type.ext}`;
  const filepath = path.resolve(dir, filename);
  if (!filepath.startsWith(dir + path.sep)) {
    return NextResponse.json({ error: "Chemin de destination invalide" }, { status: 400 });
  }

  try {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(filepath, buffer, { flag: "wx" });
  } catch {
    return NextResponse.json({ error: "Écriture impossible" }, { status: 500 });
  }

  return NextResponse.json({ url: `/images/agency-uploads/${slug}/${filename}` });
}
