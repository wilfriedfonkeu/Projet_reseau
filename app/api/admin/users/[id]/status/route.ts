import { NextResponse } from "next/server";
import { authorize, setAccountStatus } from "@/src/lib/server/auth";
import { parseJson, statusSchema } from "@/src/lib/server/validation";

/** Suspension / réactivation d'un compte partenaire, réservée aux administrateurs. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, response } = await authorize(request, ["admin"]);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, statusSchema);
  if (invalid) return invalid;

  const { id } = await params;
  try {
    const result = await setAccountStatus(id, data!.status, user!.id);
    if (!result.user) {
      const status = result.error === "user_not_found" ? 404 : 403;
      return NextResponse.json({ error: result.error }, { status });
    }
    return NextResponse.json({ user: result.user });
  } catch {
    return NextResponse.json({ error: "network_error" }, { status: 500 });
  }
}
