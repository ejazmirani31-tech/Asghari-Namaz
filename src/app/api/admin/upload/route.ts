import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { isSaveError, saveAudio } from "@/lib/uploads";

// Male voice recordings for any prayer action, dua, tasbeeh or surah.
// MP3 and WAV are accepted, and the older formats keep working.
export async function POST(req: Request) {
  if (!(await requirePermission("manageAudio"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const form = await req.formData();
  const file = form.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "no file" }, { status: 400 });

  const saved = await saveAudio(file);
  if (isSaveError(saved)) return NextResponse.json({ error: saved.error }, { status: saved.status });
  return NextResponse.json({ url: saved.url });
}
