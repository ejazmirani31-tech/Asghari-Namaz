import type { Prisma } from "@prisma/client";

// Only these fields can be written from the admin form, so a bad request
// cannot change an id, a timestamp or a relation.
export const KHUTBA_FIELDS = [
  "slug",
  "order",
  "titleUr",
  "titleEn",
  "titleSk",
  "textUr",
  "textEn",
  "textSk",
  "arabic",
  "sourceRef",
  "audioUrl",
  "audioUrlUr",
  "audioUrlSk",
  "imageUrl",
  "published",
] as const;

export function pickKhutbaFields(body: Record<string, unknown>): Prisma.KhutbaUpdateInput {
  const data: Record<string, string | number | boolean> = {};
  for (const key of KHUTBA_FIELDS) {
    const value = body[key];
    if (value === undefined) continue;
    if (key === "order") data[key] = Number(value) || 0;
    else if (key === "published") data[key] = Boolean(value);
    else data[key] = String(value);
  }
  return data as Prisma.KhutbaUpdateInput;
}
