// ============================================================
// Njangui — Validation des entrées API (zod)
// ============================================================

import { NextResponse } from "next/server";
import { z } from "zod";

const text = z.string().trim().min(1).max(200);
const longText = z.string().trim().max(5000);
const email = z.string().trim().email().max(200);
const imageUrl = z.string().trim().max(1000).refine(
  (value) => value === "" || value.startsWith("/images/") || /^https:\/\//i.test(value),
  "URL d'image invalide"
);
const positiveInt = z.coerce.number().int().positive();
const nonNegative = z.coerce.number().nonnegative();

export const loginSchema = z.object({
  email,
  password: z.string().min(6).max(200),
});

export const registerSchema = z.object({
  firstName: text,
  lastName: text,
  email,
  phone: text,
  password: z.string().min(6).max(200),
  role: z.enum(["tourist", "agency", "hotel", "agence-voyages", "guide"]),
  companyName: text.optional(),
});

/** Strict : `verified`, `role`, `accountStatus`, etc. sont rejetés explicitement. */
export const profileSchema = z
  .object({
    firstName: text.optional(),
    lastName: text.optional(),
    phone: text.optional(),
    avatar: imageUrl.optional(),
    city: text.optional(),
    companyName: text.optional(),
    specialty: text.optional(),
    languages: z.array(text).max(10).optional(),
    plan: text.optional(),
  })
  .strict();

export const statusSchema = z.object({ status: z.enum(["active", "suspended"]) });
export const idSchema = z.object({ id: text });
export const refSchema = z.object({ ref: text });
export const statusOnlySchema = z.object({
  ref: text,
  status: z.enum(["Confirmée", "En attente", "Terminée", "Annulée"]),
});

export const customOfferSchema = z
  .object({
    id: text.optional(),
    agencyId: text,
    name: text,
    category: text,
    duration: text,
    desc: longText,
    image: imageUrl,
    images: z.array(imageUrl).max(30).optional(),
    location: text.optional(),
    lat: z.coerce.number().optional(),
    lng: z.coerce.number().optional(),
    price: nonNegative.optional(),
    guideIds: z.array(text).max(50).optional(),
    hotelPartnerIds: z.array(text).max(50).optional(),
    transportPartnerIds: z.array(text).max(50).optional(),
    places: z.coerce.number().int().positive().default(1),
    agencyMargin: nonNegative.default(0),
  })
  .passthrough();

export const customOfferUpdateSchema = customOfferSchema.partial().extend({
  id: text,
  hidden: z.boolean().optional(),
});

const idDocumentSchema = z
  .object({
    type: z.enum(["cni", "passport"]),
    number: text,
    fileUrl: imageUrl,
  })
  .passthrough();

export const guideSchema = z
  .object({
    id: text.optional(),
    name: text,
    specialty: text,
    bio: longText.default("Guide expérimenté"),
    promise: z.string().trim().max(500).optional(),
    image: imageUrl,
    photo: imageUrl.optional(),
    city: text,
    agencyId: text,
    idDocument: idDocumentSchema.nullable().optional(),
    paymentMethod: z.string().trim().max(200).optional(),
    commission: z.coerce.number().int().min(0).max(100).default(0),
    price: nonNegative.default(0),
    userId: text.optional(),
  })
  .passthrough();

export const guideUpdateSchema = guideSchema.partial().extend({ id: text });

const contractSchema = z
  .object({
    commissionRate: z.coerce.number().min(0).max(100).default(0),
    paymentDelay: z.coerce.number().int().min(0).default(0),
    durationMonths: z.coerce.number().int().min(0).default(0),
    startDate: z.string().trim().max(20).default(""),
    notes: z.string().trim().max(2000).default(""),
    roomPrice: nonNegative.optional(),
    roomType: z.string().trim().max(100).optional(),
    tripPrice: nonNegative.optional(),
    tripLabel: z.string().trim().max(200).optional(),
  })
  .passthrough();

export const partnerSchema = z
  .object({
    id: text.optional(),
    agencyId: text,
    name: text,
    type: z.enum(["hotelier", "agence-voyages"]),
    city: text,
    contact: text,
    email: z.string().trim().max(200),
    phone: z.string().trim().max(40),
    status: z.enum(["Actif", "En attente", "Suspendu"]),
    contract: contractSchema,
    createdAt: z.string().trim().max(40).optional(),
    userId: text.optional(),
  })
  .passthrough();

export const partnerUpdateSchema = partnerSchema.partial().extend({ id: text });

export const reservationSchema = z
  .object({
    ref: text,
    packId: text,
    packName: text,
    userId: text,
    dates: text,
    status: z.enum(["Confirmée", "En attente", "Terminée", "Annulée"]),
    participants: positiveInt,
    days: positiveInt,
    totalPrice: nonNegative,
    createdAt: z.string().trim().max(40),
    hotelName: text.optional(),
    hotelPrice: nonNegative.optional(),
    transportLabel: text.optional(),
    transportPrice: nonNegative.optional(),
    transportAgency: text.optional(),
    guideId: text.optional(),
    guideIds: z.array(text).max(50).optional(),
    guideName: text.optional(),
    agencyId: text.optional(),
    cityDetails: z.array(z.record(z.string(), z.unknown())).max(50).optional(),
  })
  .passthrough();

export const reviewSchema = z
  .object({
    id: text,
    packId: text,
    userId: text,
    name: text,
    avatar: imageUrl.optional(),
    rating: z.coerce.number().int().min(1).max(5),
    text: longText,
    createdAt: z.string().trim().max(40),
    guideId: text.optional(),
  })
  .passthrough();

export const planSchema = z
  .object({
    id: text.optional(),
    label: text,
    price: nonNegative,
    period: text,
    publications: z.coerce.number().int().min(0),
    popular: z.boolean().default(false),
    save: z.string().trim().max(100).nullable().optional(),
    published: z.boolean().default(true),
  })
  .passthrough();

export const planUpdateSchema = planSchema.partial().extend({ id: text });

export const tripSchema = z
  .object({
    id: text.optional(),
    from: text,
    to: text,
    date: text,
    time: text,
    vehicle: text,
    price: z.coerce.number().positive(),
    company: text,
    createdAt: z.string().trim().max(60).optional(),
  })
  .passthrough();

export const vehicleSchema = z
  .object({
    plate: text,
    type: text,
    capacity: positiveInt,
    company: text,
  })
  .passthrough();

export const vehicleUpdateSchema = z.object({
  id: text,
  updates: z.object({ status: z.string().trim().min(1).max(40) }).passthrough(),
});

export const tripDeleteSchema = z.object({ index: z.coerce.number().int().nonnegative() });

export const messageSchema = z
  .object({
    id: text,
    senderId: text,
    receiverId: text,
    text: z.string().trim().min(1).max(5000),
    createdAt: z.string().trim().max(60).optional(),
    read: z.boolean().optional(),
  })
  .passthrough();

export const conversationSchema = z.object({ userId: text, otherId: text });

/** Analyse un corps JSON et renvoie une réponse 400 normalisée en cas d'erreur. */
export async function parseJson<T extends z.ZodType>(
  request: Request,
  schema: T
): Promise<{ data: z.infer<T> | null; response: NextResponse | null }> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { data: null, response: NextResponse.json({ error: "invalid_payload" }, { status: 400 }) };
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    return { data: null, response: NextResponse.json({ error: "invalid_payload" }, { status: 400 }) };
  }
  return { data: result.data, response: null };
}
