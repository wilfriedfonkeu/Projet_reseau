import { NextResponse } from "next/server";
import { authorize } from "@/src/lib/server/auth";
import { ownsTransportResource } from "@/src/lib/server/scope";
import { dataFile, readJson, updateJson } from "@/src/lib/server/store";
import {
  idSchema,
  parseJson,
  vehicleSchema,
  vehicleUpdateSchema,
} from "@/src/lib/server/validation";

const DATA_FILE = dataFile("vehicles.json");
type Vehicle = Record<string, unknown> & { id?: string; company?: string };

const forbidden = () => NextResponse.json({ error: "forbidden" }, { status: 403 });
const notFound = () => NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });

function nextVehicleId(vehicles: Vehicle[]): string {
  const max = vehicles.reduce((acc, v) => {
    const match = /^V-(\d+)$/.exec(v.id ?? "");
    return match ? Math.max(acc, Number(match[1])) : acc;
  }, 0);
  return `V-${String(max + 1).padStart(3, "0")}`;
}

/** Catalogue public des véhicules. */
export async function GET() {
  return NextResponse.json(await readJson<Vehicle[]>(DATA_FILE, []));
}

export async function POST(request: Request) {
  const { user, response } = await authorize(request, ["agence-voyages", "admin"]);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, vehicleSchema);
  if (invalid) return invalid;
  const input = data! as Vehicle;
  if (!ownsTransportResource(user!, input.company)) return forbidden();

  let vehicle: Vehicle | undefined;
  await updateJson<Vehicle[]>(DATA_FILE, [], (vehicles) => {
    vehicle = {
      ...input,
      plate: String(input.plate).trim().toUpperCase(),
      id: nextVehicleId(vehicles),
      status: "Disponible",
      createdAt: new Date().toISOString(),
    };
    return [...vehicles, vehicle];
  });
  return NextResponse.json(vehicle, { status: 201 });
}

export async function PUT(request: Request) {
  const { user, response } = await authorize(request, ["agence-voyages", "admin"]);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, vehicleUpdateSchema);
  if (invalid) return invalid;
  const { id, updates } = data!;

  let updated: Vehicle | undefined;
  const result = await updateJson<Vehicle[]>(DATA_FILE, [], (vehicles) => {
    const index = vehicles.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const existing = vehicles[index];
    if (!ownsTransportResource(user!, existing.company)) return undefined;
    if (updates.company !== undefined && !ownsTransportResource(user!, updates.company)) {
      return undefined;
    }
    updated = { ...existing, ...updates, id };
    const next = [...vehicles];
    next[index] = updated;
    return next;
  });
  if (result === undefined) return forbidden();
  if (result === null) return notFound();
  return NextResponse.json(updated);
}

export async function DELETE(request: Request) {
  const { user, response } = await authorize(request, ["agence-voyages", "admin"]);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, idSchema);
  if (invalid) return invalid;

  const result = await updateJson<Vehicle[]>(DATA_FILE, [], (vehicles) => {
    const target = vehicles.find((item) => item.id === data!.id);
    if (!target) return null;
    if (!ownsTransportResource(user!, target.company)) return undefined;
    return vehicles.filter((item) => item.id !== data!.id);
  });
  if (result === undefined) return forbidden();
  if (result === null) return notFound();
  return NextResponse.json({ success: true });
}
