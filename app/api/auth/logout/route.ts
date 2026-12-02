import { NextResponse } from "next/server";
import { withoutSession } from "@/src/lib/server/auth";

export async function POST() {
  return withoutSession(NextResponse.json({ success: true }));
}
