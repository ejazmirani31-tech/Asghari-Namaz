import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/auth";
import { writeFile, mkdir } from "fs/promises";
import { tmpdir } from "os";
import path from "path";

export async function POST(req: Request) {
  if (!(await requireSuperAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const form = await req.formData();
  const file = form.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "no file" }, { status: 400 });
  const ext = path.extname(file.name).toLowerCase();
  const allowed = [".mp3", ".m4a", ".wav", ".ogg", ".oga", ".webm", ".aac", ".mp4"];
  if (!allowed.includes(ext)) return NextResponse.json({ error: "audio only" }, { status: 400 });
  if (file.size > 20 * 1024 * 1024) return NextResponse.json({ error: "too large" }, { status: 400 });
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  // Vercel has a read-only project folder. Keep new files in the temp folder there.
  const onVercel = Boolean(process.env.VERCEL);
  const uploadsDir = onVercel
    ? path.join(tmpdir(), "asghari-uploads")
    : path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadsDir, { recursive: true });
  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const filePath = path.join(uploadsDir, safeName);
  await writeFile(filePath, buffer);
  // Always serve new files through the API route. A production build only
  // knows the public files that existed at build time.
  return NextResponse.json({ url: `/api/uploads/${safeName}` });
}
