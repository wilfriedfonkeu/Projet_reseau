import { NextResponse } from "next/server";
import { authenticate, withSession } from "@/src/lib/server/auth";
import { loginSchema, parseJson } from "@/src/lib/server/validation";

export async function POST(request: Request) {
  const { data, response } = await parseJson(request, loginSchema);
  if (response) return response;

  try {
    const user = await authenticate(data!.email, data!.password);
    if (!user) {
      return NextResponse.json({ error: "invalid_credentials" }, { status: 401 });
    }
    if (user.accountStatus === "suspended") {
      return NextResponse.json({ error: "account_suspended" }, { status: 403 });
    }
    return withSession(NextResponse.json({ user }), user.id);
  } catch {
    return NextResponse.json({ error: "network_error" }, { status: 500 });
  }
}
