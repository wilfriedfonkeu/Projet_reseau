import { NextResponse } from "next/server";
import { getSessionUser } from "@/src/lib/server/auth";

/** Renvoie toujours 200 : l'absence de session est un état normal, pas une erreur. */
export async function GET(request: Request) {
  return NextResponse.json(
    { user: await getSessionUser(request) },
    { headers: { "Cache-Control": "no-store" } }
  );
}
