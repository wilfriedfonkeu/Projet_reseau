import { NextResponse } from "next/server";
import { registerUser, withSession } from "@/src/lib/server/auth";
import { parseJson, registerSchema } from "@/src/lib/server/validation";

export async function POST(request: Request) {
  const { data, response } = await parseJson(request, registerSchema);
  if (response) return response;

  try {
    const { user, error } = await registerUser(data!);
    if (!user) {
      const status = error === "email_taken" ? 409 : 400;
      return NextResponse.json({ error: error ?? "invalid_payload" }, { status });
    }
    return withSession(NextResponse.json({ user }, { status: 201 }), user.id);
  } catch {
    return NextResponse.json({ error: "network_error" }, { status: 500 });
  }
}
