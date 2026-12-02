import { NextResponse } from "next/server";
import { findDemoUser, withSession } from "@/src/lib/server/auth";

/**
 * Connexion rapide de démonstration.
 * Le mot de passe n'est jamais transmis au client ; seuls les comptes de démo
 * (`usr_XXX`) sont accessibles ici, y compris le compte admin de démonstration.
 */
export async function POST(request: Request) {
  let body: { userId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }
  if (typeof body.userId !== "string") {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }
  try {
    const user = await findDemoUser(body.userId);
    if (!user) {
      return NextResponse.json({ error: "invalid_credentials" }, { status: 401 });
    }
    return withSession(NextResponse.json({ user }), user.id);
  } catch {
    return NextResponse.json({ error: "network_error" }, { status: 500 });
  }
}
