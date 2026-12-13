import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requirePermission } from "@/lib/auth";
import { audit } from "@/lib/audit";

const MIN_PASSWORD = 8;

export async function GET() {
  const actor = await requirePermission("manageUsers");
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      status: true,
      permissions: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(users);
}

// A new account always gets the USER role. An admin cannot create another
// Super Admin by sending a role in the request.
export async function POST(req: Request) {
  const actor = await requirePermission("manageUsers");
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json();
  const email = String(body.email || "").trim().toLowerCase();
  const name = String(body.name || "").trim();
  const password = String(body.password || "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "bad email" }, { status: 400 });
  }
  if (password.length < MIN_PASSWORD) {
    return NextResponse.json({ error: "weak password" }, { status: 400 });
  }
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return NextResponse.json({ error: "email exists" }, { status: 409 });

  const user = await prisma.user.create({
    data: {
      email,
      name: name || null,
      passwordHash: await hashPassword(password),
      role: "USER",
      status: "ACTIVE",
      permissions: "{}",
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      status: true,
      permissions: true,
      createdAt: true,
    },
  });
  await audit(actor, "user_created", { targetId: user.id, targetEmail: user.email });
  return NextResponse.json(user);
}
