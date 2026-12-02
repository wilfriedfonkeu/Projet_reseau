import { NextResponse } from "next/server";
import { authorize } from "@/src/lib/server/auth";
import { ownsTransportResource } from "@/src/lib/server/scope";
import { dataFile, readJson, updateJson } from "@/src/lib/server/store";
import { parseJson, tripDeleteSchema, tripSchema } from "@/src/lib/server/validation";

const DATA_FILE = dataFile("trips.json");
type Trip = Record<string, unknown> & { id?: string; company?: string };

const forbidden = () => NextResponse.json({ error: "forbidden" }, { status: 403 });

/** Catalogue public des trajets. */
export async function GET() {
  return NextResponse.json(await readJson<Trip[]>(DATA_FILE, []));
}

export async function POST(request: Request) {
  const { user, response } = await authorize(request, ["agence-voyages", "admin"]);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, tripSchema);
  if (invalid) return invalid;
  const trip = data! as Trip;
  if (!ownsTransportResource(user!, trip.company)) return forbidden();
  trip.id = trip.id || `trip_${Date.now()}`;
  trip.createdAt = trip.createdAt || new Date().toISOString();

  const result = await updateJson<Trip[]>(DATA_FILE, [], (trips) => {
    if (trips.some((item) => item.id === trip.id)) return null;
    return [...trips, trip];
  });
  if (!result) return NextResponse.json({ error: "Trip already exists" }, { status: 409 });
  return NextResponse.json(trip, { status: 201 });
}

export async function DELETE(request: Request) {
  const { user, response } = await authorize(request, ["agence-voyages", "admin"]);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, tripDeleteSchema);
  if (invalid) return invalid;

  const result = await updateJson<Trip[]>(DATA_FILE, [], (trips) => {
    const index = data!.index;
    if (index >= trips.length) return null;
    if (!ownsTransportResource(user!, trips[index].company)) return undefined;
    return trips.filter((_, position) => position !== index);
  });
  if (result === undefined) return forbidden();
  if (result === null) return NextResponse.json({ error: "Trip not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}
