import { NextResponse } from "next/server";
import { authorize, updateProfileForUser } from "@/src/lib/server/auth";
import { parseJson, profileSchema } from "@/src/lib/server/validation";

/** Mise à jour du profil : schéma strict, le reste est rejeté explicitement. */
export async function PUT(request: Request) {
  const { user, response } = await authorize(request);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, profileSchema);
  if (invalid) return invalid;

  try {
    const updated = await updateProfileForUser(user!.id, data as Record<string, unknown>);
    if (!updated.user) {
      const status =
        updated.error === "unauthorized" ? 401 : updated.error === "forbidden" ? 403 : 400;
      return NextResponse.json({ error: updated.error }, { status });
    }
    return NextResponse.json({ user: updated.user });
  } catch {
    return NextResponse.json({ error: "network_error" }, { status: 500 });
  }
}
