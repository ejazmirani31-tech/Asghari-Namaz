import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { isSaveError, saveImage } from "@/lib/uploads";

// Khutbah photo upload. The picture is resized and saved like every other
// admin photo, then the Super Admin saves the returned URL on the khutba.
export async function POST(req: Request) {
  if (!(await requirePermission("manageImages"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const form = await req.formData();
  const file = form.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "no file" }, { status: 400 });
  const slug = String(form.get("slug") || "khutba").replace(/[^a-zA-Z0-9_-]/g, "_");

  const saved = await saveImage(file, `khutba_${slug}`);
  if (isSaveError(saved)) return NextResponse.json({ error: saved.error }, { status: saved.status });
  return NextResponse.json({ url: saved.url });
}
