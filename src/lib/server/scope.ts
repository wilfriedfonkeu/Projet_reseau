// ============================================================
// Njangui — périmètre de propriété des ressources (côté serveur)
// ============================================================

import type { DtUser } from "@/src/lib/auth-store";
import { AGENCIES, PACKS } from "@/src/lib/njangui-data";

type Record_ = Record<string, unknown>;

const agencies = AGENCIES as Array<{
  id?: string;
  userId?: string;
  name?: string;
  slug?: string;
}>;

function normalize(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

export function isAdmin(user: DtUser): boolean {
  return user.role === "admin";
}

/** Même logique que le dashboard agence : entrée AGENCIES ou `agency_<userId>`. */
export function agencyIdFor(user: DtUser): string | null {
  if (user.role !== "agency") {
    return agencies.find((agency) => agency.userId === user.id)?.id ?? null;
  }
  const byUser = agencies.find((agency) => agency.userId === user.id);
  if (byUser?.id) return byUser.id;
  const byName = agencies.find(
    (agency) => agency.name && normalize(agency.name) === normalize(user.companyName ?? "")
  );
  return byName?.id ?? `agency_${user.id}`;
}

function companyMatches(user: DtUser, value: unknown): boolean {
  const company = normalize(user.companyName);
  return !!company && company === normalize(value);
}

export function ownsAgencyResource(user: DtUser, agencyId: unknown): boolean {
  if (isAdmin(user)) return true;
  if (typeof agencyId !== "string" || !agencyId) return false;
  return agencyIdFor(user) === agencyId;
}

export function ownsPartner(user: DtUser, partner: Record_): boolean {
  if (isAdmin(user)) return true;
  if (typeof partner.userId === "string" && partner.userId === user.id) return true;
  if (["hotel", "agence-voyages"].includes(user.role) && companyMatches(user, partner.name)) {
    return true;
  }
  return ownsAgencyResource(user, partner.agencyId);
}

export function ownsGuide(user: DtUser, guide: Record_): boolean {
  if (isAdmin(user)) return true;
  if (user.role === "guide") {
    if (typeof guide.userId === "string" && guide.userId === user.id) return true;
    if (user.guideId && (guide.id === user.guideId || guide.guideId === user.guideId)) return true;
  }
  return ownsAgencyResource(user, guide.agencyId);
}

export function ownsReservation(user: DtUser, reservation: Record_): boolean {
  if (isAdmin(user)) return true;
  if (typeof reservation.userId === "string" && reservation.userId === user.id) return true;
  if (ownsAgencyResource(user, reservation.agencyId)) return true;

  if (user.role === "hotel" && companyMatches(user, reservation.hotelName)) return true;
  if (user.role === "agence-voyages" && companyMatches(user, reservation.transportAgency)) {
    return true;
  }
  if (user.role === "guide") {
    if (
      user.guideId &&
      (reservation.guideId === user.guideId ||
        (Array.isArray(reservation.guideIds) && reservation.guideIds.includes(user.guideId)))
    ) {
      return true;
    }
    if (normalize(`${user.firstName} ${user.lastName}`) === normalize(reservation.guideName)) {
      return true;
    }
  }
  return false;
}

export function ownsReview(user: DtUser, review: Record_): boolean {
  return isAdmin(user) || review.userId === user.id;
}

export function ownsTransportResource(user: DtUser, company: unknown): boolean {
  if (isAdmin(user)) return true;
  return user.role === "agence-voyages" && companyMatches(user, company);
}

export function ownsPack(user: DtUser, pack: Record_): boolean {
  return isAdmin(user) || ownsAgencyResource(user, pack.agencyId);
}

export function builtInPack(id: string): Record_ | undefined {
  return (PACKS as unknown as Record_[]).find((pack) => pack.id === id);
}
