import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAnyPermission, requirePermission } from "@/lib/auth";
import { isSaveError, saveImage } from "@/lib/uploads";

export async function GET() {
  if (!(await requireAnyPermission(["manageImages", "manageContent"]))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const media = await prisma.media.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json(media);
}

export async function POST(req: Request) {
  if (!(await requirePermission("manageImages"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const form = await req.formData();
  const file = form.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "no file" }, { status: 400 });
  const poseKey = String(form.get("poseKey") || "");
  const fiqh = String(form.get("fiqh") || "hanafi");
  const altUr = String(form.get("altUr") || "");

  const saved = await saveImage(file, poseKey);
  if (isSaveError(saved)) return NextResponse.json({ error: saved.error }, { status: saved.status });

  const media = await prisma.media.create({
    data: {
      url: saved.url,
      kind: "photo",
      poseKey: poseKey || null,
      fiqh,
      altUr,
    },
  });
  return NextResponse.json(media);
}
