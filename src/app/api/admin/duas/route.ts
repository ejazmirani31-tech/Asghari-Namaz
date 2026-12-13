import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAnyPermission } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { filterDuaFields } from "@/lib/adminFilters";

export async function GET() {
  const actor = await requireAnyPermission(["manageContent", "manageAudio"]);
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const items = await prisma.dua.findMany({ orderBy: { order: "asc" } });
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  const actor = await requireAnyPermission(["manageContent", "manageAudio"]);
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const data = filterDuaFields(actor, await req.json());
  if (!data || !Object.keys(data).length) {
    return NextResponse.json({ error: "forbidden fields" }, { status: 403 });
  }
  const item = await prisma.dua.create({ data: data as never });
  await audit(actor, "dua_created", { targetId: item.id, targetEmail: item.titleUr });
  return NextResponse.json(item);
}
