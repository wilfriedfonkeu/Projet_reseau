import { NextResponse } from "next/server";
import { authorize } from "@/src/lib/server/auth";
import { agencyIdFor, builtInPack, isAdmin, ownsPack } from "@/src/lib/server/scope";
import { dataFile, readJson, updateJson } from "@/src/lib/server/store";
import {
  customOfferSchema,
  customOfferUpdateSchema,
  idSchema,
  parseJson,
} from "@/src/lib/server/validation";

const DATA_FILE = dataFile("custom-offers.json");

type Offer = Record<string, unknown> & { id?: string; agencyId?: string };
type Store = { custom: Offer[]; hidden: string[] };

async function readStore(): Promise<Store> {
  const parsed = await readJson<Store | Offer[]>(DATA_FILE, { custom: [], hidden: [] });
  if (Array.isArray(parsed)) return { custom: parsed, hidden: [] };
  return { custom: Array.isArray(parsed?.custom) ? parsed.custom : [], hidden: Array.isArray(parsed?.hidden) ? parsed.hidden : [] };
}

const forbidden = () => NextResponse.json({ error: "forbidden" }, { status: 403 });
const notFound = () => NextResponse.json({ error: "Offer not found" }, { status: 404 });

/** Catalogue public : les offres masquées sont revenues au client avec la liste `hidden`. */
export async function GET() {
  return NextResponse.json(await readStore());
}

export async function POST(request: Request) {
  const { user, response } = await authorize(request, ["agency", "admin"]);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, customOfferSchema);
  if (invalid) return invalid;

  const offer = data! as Offer;
  // Une agence ne peut publier que dans son propre espace.
  if (!isAdmin(user!) && (!agencyIdFor(user!) || !ownsPack(user!, offer))) return forbidden();
  offer.id = offer.id || `off_${Date.now()}`;

  const result = await updateJson<Store>(DATA_FILE, { custom: [], hidden: [] }, (store) => {
    if (store.custom.some((item) => item.id === offer.id)) return null;
    return { ...store, custom: [offer, ...store.custom] };
  });
  if (!result) return NextResponse.json({ error: "Offer already exists" }, { status: 409 });
  return NextResponse.json({ success: true }, { status: 201 });
}

export async function DELETE(request: Request) {
  const { user, response } = await authorize(request, ["agency", "admin"]);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, idSchema);
  if (invalid) return invalid;

  const result = await updateJson<Store>(DATA_FILE, { custom: [], hidden: [] }, (store) => {
    const target = store.custom.find((item) => item.id === data!.id);
    if (!target) return null;
    if (!ownsPack(user!, target)) return undefined;
    return {
      ...store,
      custom: store.custom.filter((item) => item.id !== data!.id),
      hidden: store.hidden.filter((id) => id !== data!.id),
    };
  });
  if (result === undefined) return forbidden();
  if (result === null) return notFound();
  return NextResponse.json({ success: true });
}

export async function PUT(request: Request) {
  const { user, response } = await authorize(request, ["agency", "admin"]);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, customOfferUpdateSchema);
  if (invalid) return invalid;
  const { id, hidden, ...updates } = data! as Offer & { hidden?: boolean };

  const outcome = await updateJson<Store>(
    DATA_FILE,
    { custom: [], hidden: [] },
    (store): Store | undefined | null => {
      const custom = store.custom.find((item) => item.id === id);
      const builtIn = custom ? undefined : builtInPack(id!);
      const target = custom ?? builtIn;
      if (!target) return null;
      if (!ownsPack(user!, target)) return undefined;
      // Un changement de propriétaire est réservé à l'administrateur.
      if (custom && updates.agencyId && updates.agencyId !== custom.agencyId && !isAdmin(user!)) {
        return undefined;
      }

      let nextHidden = store.hidden;
      if (hidden !== undefined) {
        nextHidden = hidden
          ? store.hidden.includes(id!) ? store.hidden : [...store.hidden, id!]
          : store.hidden.filter((value) => value !== id!);
      }
      // Les champs d'une offre intégrée ne sont pas persistés : seul son masquage change.
      const nextCustom = custom
        ? store.custom.map((item) => (item.id === id ? { ...item, ...updates } : item))
        : store.custom;
      return { custom: nextCustom, hidden: nextHidden };
    }
  );
  if (outcome === undefined) return forbidden();
  if (outcome === null) return notFound();
  return NextResponse.json({ success: true });
}
