
// ============================================================
// src/app/api/auth/set-role/route.ts
// ============================================================
import { auth } from "@/server/better-auth/config";
import { db } from "@/server/db";
import { user } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { role } = await req.json() as { role?: string };
  if (!role || !["owner","accountant","admin"].includes(role)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }
  await db.update(user).set({ role: role as any }).where(eq(user.id, session.user.id));
  return NextResponse.json({ ok: true });
}
