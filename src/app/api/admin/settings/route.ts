import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { audit } from "@/lib/audit";

const DEFAULTS: Record<string, string> = {
  appName: "اصغری نماز",
  supportEmail: "ejazmirani31@gmail.com",
  allowRegistration: "true",
};

async function readSettings() {
  const rows = await prisma.setting.findMany({
    where: { key: { in: Object.keys(DEFAULTS) } },
  });
  const out = { ...DEFAULTS };
  for (const row of rows) out[row.key] = row.value;
  return out;
}

export async function GET() {
  const actor = await requirePermission("manageSettings");
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(await readSettings());
}

export async function PUT(req: Request) {
  const actor = await requirePermission("manageSettings");
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json();
  const appName = String(body.appName ?? "").trim();
  const supportEmail = String(body.supportEmail ?? "").trim().toLowerCase();
  const allowRegistration = body.allowRegistration === true || body.allowRegistration === "true";

  if (appName.length < 2 || appName.length > 80) {
    return NextResponse.json({ error: "bad app name" }, { status: 400 });
  }
  if (supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) {
    return NextResponse.json({ error: "bad email" }, { status: 400 });
  }

  const values = {
    appName,
    supportEmail,
    allowRegistration: allowRegistration ? "true" : "false",
  };
  await prisma.$transaction(
    Object.entries(values).map(([key, value]) =>
      prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } }),
    ),
  );
  await audit(actor, "settings_changed", { detail: `allowRegistration=${values.allowRegistration}` });
  return NextResponse.json({ ok: true, ...values });
}
