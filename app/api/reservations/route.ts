import { NextResponse } from "next/server";
import { authorize } from "@/src/lib/server/auth";
import { isAdmin, ownsReservation } from "@/src/lib/server/scope";
import { dataFile, readJson, updateJson } from "@/src/lib/server/store";
import {
  parseJson,
  refSchema,
  reservationSchema,
  statusOnlySchema,
} from "@/src/lib/server/validation";

const DATA_FILE = dataFile("reservations.json");
type Reservation = Record<string, unknown> & { ref?: string; userId?: string };

const forbidden = () => NextResponse.json({ error: "forbidden" }, { status: 403 });
const notFound = () => NextResponse.json({ error: "not_found" }, { status: 404 });

/** Chaque rôle ne voit que les réservations qui le concernent. */
export async function GET(request: Request) {
  const { user, response } = await authorize(request);
  if (response) return response;
  const store = await readJson<Reservation[]>(DATA_FILE, []);
  return NextResponse.json(store.filter((item) => ownsReservation(user!, item)));
}

export async function POST(request: Request) {
  const { user, response } = await authorize(request);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, reservationSchema);
  if (invalid) return invalid;
  const reservation = data! as Reservation;
  // Seul le touriste concerné (ou l'admin) peut créer une réservation à son nom.
  if (!isAdmin(user!) && reservation.userId !== user!.id) return forbidden();

  const result = await updateJson<Reservation[]>(DATA_FILE, [], (store) => {
    if (store.some((item) => item.ref === reservation.ref)) return null;
    return [reservation, ...store];
  });
  if (!result) return NextResponse.json({ error: "ref_exists" }, { status: 409 });
  return NextResponse.json({ success: true }, { status: 201 });
}

/** Met à jour uniquement le statut : le reste du billet est immuable. */
async function updateStatus(request: Request) {
  const { user, response } = await authorize(request);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, statusOnlySchema);
  if (invalid) return invalid;
  const { ref, status } = data!;
  // Un touriste peut annuler, mais ne peut pas valider une prestation.
  if (user!.role === "tourist" && status !== "Annulée") return forbidden();

  let updated: Reservation | undefined;
  const result = await updateJson<Reservation[]>(DATA_FILE, [], (store) => {
    const index = store.findIndex((item) => item.ref === ref);
    if (index === -1) return null;
    if (!ownsReservation(user!, store[index])) return undefined;
    updated = { ...store[index], status };
    const next = [...store];
    next[index] = updated;
    return next;
  });
  if (result === undefined) return forbidden();
  if (result === null) return notFound();
  return NextResponse.json({ success: true, reservation: updated });
}

export async function PATCH(request: Request) {
  return updateStatus(request);
}

export async function PUT(request: Request) {
  return updateStatus(request);
}

/** Supprime une réservation ; un tombeau conserve la trace de l'effacement. */
export async function DELETE(request: Request) {
  const { user, response } = await authorize(request);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, refSchema);
  if (invalid) return invalid;

  const result = await updateJson<Reservation[]>(DATA_FILE, [], (store) => {
    const target = store.find((item) => item.ref === data!.ref);
    if (!target) return null;
    if (!ownsReservation(user!, target)) return undefined;
    return [
      ...store.filter((item) => item.ref !== data!.ref),
      { ref: data!.ref, _deleted: true },
    ];
  });
  if (result === undefined) return forbidden();
  if (result === null) return notFound();
  return NextResponse.json({ success: true });
}
