import { NextResponse } from "next/server";
import { authorize } from "@/src/lib/server/auth";
import { isAdmin, ownsAgencyResource, ownsGuide } from "@/src/lib/server/scope";
import { dataFile, readJson, updateJson } from "@/src/lib/server/store";
import {
  guideSchema,
  guideUpdateSchema,
  idSchema,
  parseJson,
} from "@/src/lib/server/validation";

const DATA_FILE = dataFile("guides.json");

export interface IdDocument {
  type: "cni" | "passport";
  number: string;
  fileUrl: string;
}

export interface GuideData {
  id: string;
  name: string;
  specialty: string;
  bio: string;
  promise: string;
  image: string;
  city: string;
  agencyId: string;
  idDocument?: IdDocument | null;
  photo?: string;
  paymentMethod?: string;
  commission?: number;
  price?: number;
  userId?: string;
}

type Guide = Record<string, unknown> & { id?: string; agencyId?: string };

const forbidden = () => NextResponse.json({ error: "forbidden" }, { status: 403 });
const notFound = () => NextResponse.json({ error: "Guide not found" }, { status: 404 });

/** Annuaire public des guides, éventuellement filtré par agence. */
export async function GET(request: Request) {
  const guides = await readJson<Guide[]>(DATA_FILE, []);
  const agencyId = new URL(request.url).searchParams.get("agencyId");
  return NextResponse.json(agencyId ? guides.filter((g) => g.agencyId === agencyId) : guides);
}

export async function POST(request: Request) {
  const { user, response } = await authorize(request, ["agency", "admin"]);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, guideSchema);
  if (invalid) return invalid;
  const guide = data! as Guide;
  if (!ownsAgencyResource(user!, guide.agencyId)) return forbidden();
  guide.id = guide.id || `g_${Date.now()}`;

  const result = await updateJson<Guide[]>(DATA_FILE, [], (guides) => {
    if (guides.some((item) => item.id === guide.id)) return null;
    return [...guides, guide];
  });
  if (!result) return NextResponse.json({ error: "Guide already exists" }, { status: 409 });
  return NextResponse.json(guide, { status: 201 });
}

export async function PUT(request: Request) {
  const { user, response } = await authorize(request, ["agency", "admin"]);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, guideUpdateSchema);
  if (invalid) return invalid;
  const { id, ...updates } = data! as Guide;

  const result = await updateJson<Guide[]>(DATA_FILE, [], (guides) => {
    const index = guides.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const existing = guides[index];
    if (!ownsGuide(user!, existing)) return undefined;
    // Un guide ne peut pas être transféré vers une autre agence sans l'admin.
    if (!isAdmin(user!) && updates.agencyId && !ownsAgencyResource(user!, updates.agencyId)) {
      return undefined;
    }
    const next = [...guides];
    next[index] = { ...existing, ...updates, id };
    return next;
  });
  if (result === undefined) return forbidden();
  if (result === null) return notFound();
  const index = result.findIndex((item) => item.id === id);
  return NextResponse.json(result[index]);
}

export async function DELETE(request: Request) {
  const { user, response } = await authorize(request, ["agency", "admin"]);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, idSchema);
  if (invalid) return invalid;

  const result = await updateJson<Guide[]>(DATA_FILE, [], (guides) => {
    const target = guides.find((item) => item.id === data!.id);
    if (!target) return null;
    if (!ownsGuide(user!, target)) return undefined;
    return guides.filter((item) => item.id !== data!.id);
  });
  if (result === undefined) return forbidden();
  if (result === null) return notFound();
  return NextResponse.json({ success: true });
}
