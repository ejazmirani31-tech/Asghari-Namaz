// Shared file storage for admin uploads.
//
// The file is stored in the database, not in a temp folder. The database is
// the same store that holds every step and audio URL, so an upload stays there
// after a restart, and a serverless host with a read-only project folder can
// still save it. Each upload gets a new id, so replacing one file never changes
// another action.

import path from "path";
import sharp from "sharp";
import { prisma } from "./prisma";

export const AUDIO_EXT = [".mp3", ".wav", ".m4a", ".ogg", ".oga", ".webm", ".aac", ".mp4"];
export const IMAGE_EXT = [".jpg", ".jpeg", ".png", ".webp", ".gif"];
export const MAX_AUDIO_BYTES = 40 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

export type SavedFile = { url: string; name: string; id: string };
export type SaveError = { error: string; status: number };

export function isSaveError(value: SavedFile | SaveError): value is SaveError {
  return "error" in value;
}

const AUDIO_MIME: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".oga": "audio/ogg",
  ".webm": "audio/webm",
  ".aac": "audio/aac",
  ".mp4": "audio/mp4",
};

async function write(
  name: string,
  data: Buffer,
  mime: string,
  kind: "image" | "audio",
): Promise<SavedFile> {
  const file = await prisma.storedFile.create({
    data: { name, mime, kind, size: data.length, data: new Uint8Array(data) },
  });
  // New files are served by /api/files/[id]. The URL contains the id, so a
  // browser cache can never show an old file after a replacement.
  return { url: `/api/files/${file.id}`, name, id: file.id };
}

export async function saveAudio(file: File): Promise<SavedFile | SaveError> {
  const ext = path.extname(file.name).toLowerCase();
  if (!AUDIO_EXT.includes(ext)) return { error: "audio only (mp3 or wav)", status: 400 };
  if (file.size > MAX_AUDIO_BYTES) return { error: "file is too large", status: 400 };
  const base = path.basename(file.name, ext).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 60) || "audio";
  const name = `${Date.now()}-${base}${ext}`;
  return write(name, Buffer.from(await file.arrayBuffer()), AUDIO_MIME[ext] ?? "audio/mpeg", "audio");
}

// Removes an uploaded file when no content row points at it any more. A file
// can be shared (for example one photo used by all three methods), so call
// this after the row that used it is changed or deleted.
export async function removeStoredFileIfUnused(url: string | null | undefined): Promise<void> {
  if (!url || !url.startsWith("/api/files/")) return;
  const id = url.slice("/api/files/".length).split(/[?#]/)[0];
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) return;
  const canonical = `/api/files/${id}`;
  const [media, step, khutba, dua, azkar, tasbeeh] = await Promise.all([
    prisma.media.findFirst({ where: { url: canonical }, select: { id: true } }),
    prisma.step.findFirst({
      where: {
        OR: [
          { imageUrl: canonical },
          { audioUrl: { contains: canonical } },
          { audioUrlSk: { contains: canonical } },
          { audioUrlAr: { contains: canonical } },
        ],
      },
      select: { id: true },
    }),
    prisma.khutba.findFirst({
      where: {
        OR: [
          { imageUrl: canonical },
          { audioUrl: { contains: canonical } },
          { audioUrlUr: { contains: canonical } },
          { audioUrlSk: { contains: canonical } },
        ],
      },
      select: { id: true },
    }),
    prisma.dua.findFirst({
      where: { OR: [{ audioUrl: { contains: canonical } }, { audioUrlAr: { contains: canonical } }] },
      select: { id: true },
    }),
    prisma.azkar.findFirst({
      where: { OR: [{ audioUrl: { contains: canonical } }, { audioUrlAr: { contains: canonical } }] },
      select: { id: true },
    }),
    prisma.tasbeeh.findFirst({
      where: { OR: [{ audioUrl: { contains: canonical } }, { audioUrlAr: { contains: canonical } }] },
      select: { id: true },
    }),
  ]);
  if (media || step || khutba || dua || azkar || tasbeeh) return;
  await prisma.storedFile.deleteMany({ where: { id } });
}

export async function saveImage(file: File, poseKey: string): Promise<SavedFile | SaveError> {
  const ext = path.extname(file.name).toLowerCase();
  if (!IMAGE_EXT.includes(ext)) return { error: "image only", status: 400 };
  if (file.size > MAX_IMAGE_BYTES) return { error: "file is too large", status: 400 };
  let webp: Buffer;
  try {
    // Keep the whole picture and its aspect ratio. Fit is the default display
    // mode, so the upload must never cut off any part of the picture.
    webp = await sharp(Buffer.from(await file.arrayBuffer()))
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    return { error: "image only", status: 400 };
  }
  const safePose = poseKey.replace(/[^a-zA-Z0-9_-]/g, "_") || "photo";
  return write(`${Date.now()}-${safePose}.webp`, webp, "image/webp", "image");
}
