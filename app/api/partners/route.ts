import { NextResponse } from "next/server";
import { authorize } from "@/src/lib/server/auth";
import { isAdmin, ownsAgencyResource, ownsPartner } from "@/src/lib/server/scope";
import { dataFile, readJson, updateJson } from "@/src/lib/server/store";
import {
  idSchema,
  partnerSchema,
  partnerUpdateSchema,
  parseJson,
} from "@/src/lib/server/validation";

const DATA_FILE = dataFile("partners.json");
type Partner = Record<string, unknown> & { id?: string; agencyId?: string };

const forbidden = () => NextResponse.json({ error: "forbidden" }, { status: 403 });
const notFound = () => NextResponse.json({ error: "Partner not found" }, { status: 404 });

/** Annuaire public des partenaires, éventuellement filtré par agence. */
export async function GET(request: Request) {
  const partners = await readJson<Partner[]>(DATA_FILE, []);
  const agencyId = new URL(request.url).searchParams.get("agencyId");
  return NextResponse.json(agencyId ? partners.filter((p) => p.agencyId === agencyId) : partners);
}

export async function POST(request: Request) {
  const { user, response } = await authorize(request, ["agency", "admin"]);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, partnerSchema);
  if (invalid) return invalid;
  const partner = data! as Partner;
  if (!ownsPartner(user!, partner)) return forbidden();
  partner.id = partner.id || `par_${Date.now()}`;

  const result = await updateJson<Partner[]>(DATA_FILE, [], (partners) => {
    if (partners.some((item) => item.id === partner.id)) return null;
    return [partner, ...partners];
  });
  if (!result) return NextResponse.json({ error: "Partner already exists" }, { status: 409 });
  return NextResponse.json(partner, { status: 201 });
}

export async function PUT(request: Request) {
  const { user, response } = await authorize(request, ["agency", "admin"]);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, partnerUpdateSchema);
  if (invalid) return invalid;
  const { id, ...updates } = data! as Partner;

  const result = await updateJson<Partner[]>(DATA_FILE, [], (partners) => {
    const index = partners.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const existing = partners[index];
    if (!ownsPartner(user!, existing)) return undefined;
    if (!isAdmin(user!) && updates.agencyId && !ownsAgencyResource(user!, updates.agencyId)) {
      return undefined;
    }
    const next = [...partners];
    next[index] = { ...existing, ...updates, id };
    return next;
  });
  if (result === undefined) return forbidden();
  if (result === null) return notFound();
  return NextResponse.json(result.find((item) => item.id === id));
}

export async function DELETE(request: Request) {
  const { user, response } = await authorize(request, ["agency", "admin"]);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, idSchema);
  if (invalid) return invalid;

  const result = await updateJson<Partner[]>(DATA_FILE, [], (partners) => {
    const target = partners.find((item) => item.id === data!.id);
    if (!target) return null;
    if (!ownsPartner(user!, target)) return undefined;
    return partners.filter((item) => item.id !== data!.id);
  });
  if (result === undefined) return forbidden();
  if (result === null) return notFound();
  return NextResponse.json({ success: true });
}
