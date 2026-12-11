import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import { tmpdir } from "os";
import path from "path";

const TYPES: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".oga": "audio/ogg",
  ".webm": "audio/webm",
  ".aac": "audio/aac",
  ".mp4": "audio/mp4",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

// Serves files that were uploaded to the writable temp folder on Vercel.
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[a-zA-Z0-9._-]+$/.test(name) || name.includes("..")) {
    return NextResponse.json({ error: "bad name" }, { status: 400 });
  }
  try {
    const file = await readFile(path.join(tmpdir(), "asghari-uploads", name));
    const type = TYPES[path.extname(name).toLowerCase()] ?? "application/octet-stream";
    return new Response(new Uint8Array(file), {
      headers: { "Content-Type": type, "Cache-Control": "public, max-age=3600" },
    });
  } catch {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
}
