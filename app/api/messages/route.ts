import { NextResponse } from "next/server";
import { authorize } from "@/src/lib/server/auth";
import { AGENCIES } from "@/src/lib/njangui-data";
import type { DtUser } from "@/src/lib/auth-store";
import { dataFile, readJson, updateJson } from "@/src/lib/server/store";
import { conversationSchema, messageSchema, parseJson } from "@/src/lib/server/validation";

const DATA_FILE = dataFile("messages.json");

interface StoredMessage {
  id?: string;
  senderId?: string;
  receiverId?: string;
  text?: string;
  read?: boolean;
}

/** Reproduit côté serveur les alias utilisés par la messagerie (agences, guides, partenaires). */
async function aliasesFor(user: DtUser): Promise<Set<string>> {
  const aliases = new Set<string>([user.id]);

  const agencies = AGENCIES as Array<{ id?: string; userId?: string }>;
  for (const agency of agencies) {
    if (agency.userId === user.id) {
      if (agency.id) aliases.add(agency.id);
      if (agency.userId) aliases.add(agency.userId);
    }
  }
  for (const guide of await readJson<Array<Record<string, unknown>>>(dataFile("guides.json"), [])) {
    const guideId = String(guide.id ?? "");
    if (
      guide.userId === user.id ||
      guideId === user.guideId ||
      String(guide.name ?? "").toLowerCase() === `${user.firstName} ${user.lastName}`.toLowerCase()
    ) {
      aliases.add(guideId);
      aliases.add(`guide_${guideId}`);
      aliases.add(`g_${guideId}`);
      if (typeof guide.userId === "string") aliases.add(guide.userId);
    }
  }
  for (const partner of await readJson<Array<Record<string, unknown>>>(dataFile("partners.json"), [])) {
    if (partner.userId === user.id) {
      const partnerId = String(partner.id ?? "");
      aliases.add(partnerId);
      aliases.add(`partner_${partnerId}`);
      aliases.add(user.id);
    }
  }
  return aliases;
}

export async function GET(request: Request) {
  const { user, response } = await authorize(request);
  if (response) return response;
  const store = await readJson<StoredMessage[]>(DATA_FILE, []);
  if (user?.role === "admin") return NextResponse.json(store);
  const aliases = await aliasesFor(user!);
  return NextResponse.json(
    store.filter(
      (message) =>
        !!message.senderId &&
        !!message.receiverId &&
        (aliases.has(message.senderId) || aliases.has(message.receiverId))
    )
  );
}

export async function POST(request: Request) {
  const { user, response } = await authorize(request);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, messageSchema);
  if (invalid) return invalid;
  const msg = data! as StoredMessage;
  const aliases = await aliasesFor(user!);
  if (!aliases.has(msg.senderId!)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const result = await updateJson<StoredMessage[]>(DATA_FILE, [], (store) => {
    if (store.some((item) => item.id === msg.id)) return null;
    return [...store, { ...msg, text: msg.text!.trim() }];
  });
  if (!result) return NextResponse.json({ error: "Duplicate message" }, { status: 409 });
  return NextResponse.json({ success: true }, { status: 201 });
}

export async function PUT(request: Request) {
  const { user, response } = await authorize(request);
  if (response) return response;

  const { data, response: invalid } = await parseJson(request, conversationSchema);
  if (invalid) return invalid;
  const { userId, otherId } = data!;
  const aliases = await aliasesFor(user!);
  if (!aliases.has(userId)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  await updateJson<StoredMessage[]>(DATA_FILE, [], (store) =>
    store.map((message) =>
      message.receiverId === userId && message.senderId === otherId && !message.read
        ? { ...message, read: true }
        : message
    )
  );
  return NextResponse.json({ success: true });
}
