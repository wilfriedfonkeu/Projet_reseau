import { NextResponse } from "next/server";
import { authorize, listPublicUsers } from "@/src/lib/server/auth";

/**
 * Annuaire des comptes pour la messagerie. Réservé aux sessions authentifiées :
 * un visiteur non connecté ne peut pas énumérer les membres de la plateforme.
 */
export async function GET(request: Request) {
  const { response } = await authorize(request);
  if (response) return response;

  const users = await listPublicUsers();
  return NextResponse.json(
    { users },
    { headers: { "Cache-Control": "no-store" } }
  );
}
