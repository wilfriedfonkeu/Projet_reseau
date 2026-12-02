import { NextResponse } from "next/server";
import { authorize } from "@/src/lib/server/auth";
import { ownsReview } from "@/src/lib/server/scope";
import { dataFile, readJson, updateJson } from "@/src/lib/server/store";
import { parseJson, reviewSchema } from "@/src/lib/server/validation";

const DATA_FILE = dataFile("reviews.json");
type Review = Record<string, unknown> & { id?: string; userId?: string };

/** Les avis sont publics en lecture. */
export async function GET() {
  return NextResponse.json(await readJson<Review[]>(DATA_FILE, []));
}

export async function POST(request: Request) {
  const { user, response } = await authorize(request);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, reviewSchema);
  if (invalid) return invalid;
  const review = data! as Review;
  // On ne publie un avis que sous sa propre identité.
  if (!ownsReview(user!, review)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const result = await updateJson<Review[]>(DATA_FILE, [], (store) => {
    if (store.some((item) => item.id === review.id)) return null;
    return [review, ...store];
  });
  if (!result) return NextResponse.json({ error: "Duplicate review" }, { status: 409 });
  return NextResponse.json({ success: true }, { status: 201 });
}
