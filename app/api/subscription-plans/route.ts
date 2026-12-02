import { NextResponse } from "next/server";
import { authorize } from "@/src/lib/server/auth";
import { dataFile, readJson, updateJson } from "@/src/lib/server/store";
import {
  idSchema,
  parseJson,
  planSchema,
  planUpdateSchema,
} from "@/src/lib/server/validation";

export interface SubscriptionPlan {
  id: string;
  label: string;
  price: number;
  period: string;
  publications: number;
  popular: boolean;
  save: string | null;
  published: boolean;
}

const DATA_FILE = dataFile("subscription-plans.json");

const DEFAULT_PLANS: SubscriptionPlan[] = [
  { id: "monthly", label: "Mensuel", price: 25000, period: "mois", publications: 5, popular: false, save: null, published: true },
  { id: "semester", label: "Semestriel", price: 120000, period: "6 mois", publications: 15, popular: true, save: "30 000 FCFA", published: true },
  { id: "yearly", label: "Annuel", price: 200000, period: "an", publications: 50, popular: false, save: "100 000 FCFA", published: true },
];

function normalizePlan(raw: unknown, fallbackId?: string): SubscriptionPlan {
  const parsed = planSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      id: fallbackId ?? `plan_${Date.now()}`,
      label: "",
      price: 0,
      period: "",
      publications: 0,
      popular: false,
      save: null,
      published: true,
    };
  }
  const plan = parsed.data;
  return {
    id: plan.id ?? fallbackId ?? `plan_${Date.now()}`,
    label: plan.label,
    price: plan.price ?? 0,
    period: plan.period,
    publications: plan.publications ?? 0,
    popular: plan.popular ?? false,
    save: plan.save ?? null,
    published: plan.published ?? true,
  };
}

async function readPlans(): Promise<SubscriptionPlan[]> {
  const data = await readJson<unknown[]>(DATA_FILE, DEFAULT_PLANS);
  if (!Array.isArray(data) || data.length === 0) return DEFAULT_PLANS;
  return data.map((plan) => normalizePlan(plan));
}

/** Catalogue public des abonnements. */
export async function GET() {
  return NextResponse.json(await readPlans());
}

export async function POST(request: Request) {
  const { response } = await authorize(request, ["admin"]);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, planSchema);
  if (invalid) return invalid;
  const plan = normalizePlan(data!, data!.id);

  const result = await updateJson<SubscriptionPlan[]>(DATA_FILE, DEFAULT_PLANS, (plans) => {
    if (plans.some((item) => item.id === plan.id)) return null;
    return [plan, ...plans];
  });
  if (!result) return NextResponse.json({ error: "Plan already exists" }, { status: 409 });
  return NextResponse.json(plan, { status: 201 });
}

export async function PUT(request: Request) {
  const { response } = await authorize(request, ["admin"]);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, planUpdateSchema);
  if (invalid) return invalid;
  const { id, ...updates } = data!;

  let updated: SubscriptionPlan | undefined;
  const result = await updateJson<SubscriptionPlan[]>(DATA_FILE, DEFAULT_PLANS, (plans) => {
    const index = plans.findIndex((item) => item.id === id);
    if (index === -1) return null;
    updated = { ...plans[index], ...updates, id };
    const next = [...plans];
    next[index] = updated;
    return next;
  });
  if (!result) return NextResponse.json({ error: "Plan not found" }, { status: 404 });
  return NextResponse.json(updated);
}

export async function DELETE(request: Request) {
  const { response } = await authorize(request, ["admin"]);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, idSchema);
  if (invalid) return invalid;

  const result = await updateJson<SubscriptionPlan[]>(DATA_FILE, DEFAULT_PLANS, (plans) => {
    if (!plans.some((item) => item.id === data!.id)) return null;
    return plans.filter((item) => item.id !== data!.id);
  });
  if (!result) return NextResponse.json({ error: "Plan not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}
