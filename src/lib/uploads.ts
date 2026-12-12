// Shared file storage for admin uploads.
// Locally the file goes to public/uploads. On a serverless host the project
// folder is read-only, so the file goes to the temp folder and is served by
// /api/uploads/[name].

import { mkdir, writeFile } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import sharp from "sharp";

export const AUDIO_EXT = [".mp3", ".wav", ".m4a", ".ogg", ".oga", ".webm", ".aac", ".mp4"];
export const IMAGE_EXT = [".jpg", ".jpeg", ".png", ".webp", ".gif", ".webp"];
export const MAX_AUDIO_BYTES = 40 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

export type SavedFile = { url: string; name: string };
export type SaveError = { error: string; status: number };

export function isSaveError(value: SavedFile | SaveError): value is SaveError {
  return "error" in value;
}

function folder() {
  return process.env.VERCEL
    ? path.join(tmpdir(), "asghari-uploads")
    : path.join(process.cwd(), "public", "uploads");
}

async function write(name: string, data: Buffer): Promise<SavedFile> {
  const dir = folder();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), data);
  // Always serve new files through the API route: a production build only
  // knows the public files that existed at build time.
  return { url: `/api/uploads/${name}`, name };
}

export async function saveAudio(file: File): Promise<SavedFile | SaveError> {
  const ext = path.extname(file.name).toLowerCase();
  if (!AUDIO_EXT.includes(ext)) return { error: "audio only (mp3 or wav)", status: 400 };
  if (file.size > MAX_AUDIO_BYTES) return { error: "file is too large", status: 400 };
  const base = path.basename(file.name, ext).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 60) || "audio";
  const name = `${Date.now()}-${base}${ext}`;
  return write(name, Buffer.from(await file.arrayBuffer()));
}

export async function saveImage(file: File, poseKey: string): Promise<SavedFile | SaveError> {
  const ext = path.extname(file.name).toLowerCase();
  if (!IMAGE_EXT.includes(ext)) return { error: "image only", status: 400 };
  if (file.size > MAX_IMAGE_BYTES) return { error: "file is too large", status: 400 };
  let webp: Buffer;
  try {
    webp = await sharp(Buffer.from(await file.arrayBuffer()))
      .resize(1600, 1000, { fit: "cover", position: "center" })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    return { error: "image only", status: 400 };
  }
  const safePose = poseKey.replace(/[^a-zA-Z0-9_-]/g, "_") || "photo";
  return write(`${Date.now()}-${safePose}.webp`, webp);
}
