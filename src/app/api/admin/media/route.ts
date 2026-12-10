import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import sharp from "sharp";

export async function GET() {
  if (!(await requireSuperAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const media = await prisma.media.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json(media);
}

export async function POST(req: Request) {
  if (!(await requireSuperAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const form = await req.formData();
  const file = form.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "no file" }, { status: 400 });
  const poseKey = String(form.get("poseKey") || "");
  const fiqh = String(form.get("fiqh") || "hanafi");
  const altUr = String(form.get("altUr") || "");

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  const width = 1600;
  const height = 1000;
  const webpBuffer = await sharp(buffer)
    .resize(width, height, { fit: "cover", position: "center" })
    .webp({ quality: 82 })
    .toBuffer();

  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadsDir, { recursive: true });
  const safeName = `${Date.now()}-${poseKey || "photo"}.webp`.replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = path.join(uploadsDir, safeName);
  await writeFile(filePath, webpBuffer);

  const media = await prisma.media.create({
    data: { url: `/uploads/${safeName}`, kind: "photo", poseKey: poseKey || null, fiqh, altUr },
  });
  return NextResponse.json(media);
}