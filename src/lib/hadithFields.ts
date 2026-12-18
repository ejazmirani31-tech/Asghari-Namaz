import type { Prisma } from "@prisma/client";

// Only these fields can be written from the Super Admin hadith form.
export const HADITH_FIELDS = [
  "order",
  "arabic",
  "textUr",
  "textEn",
  "textSk",
  "reference",
  "grade",
  "approved",
  "published",
] as const;

export function pickHadithFields(body: Record<string, unknown>): Prisma.HadithUpdateInput {
  const data: Record<string, string | number | boolean> = {};
  for (const key of HADITH_FIELDS) {
    const value = body?.[key];
    if (value === undefined) continue;
    if (key === "order") data[key] = Number(value) || 0;
    else if (key === "approved" || key === "published") data[key] = Boolean(value);
    else data[key] = String(value ?? "");
  }
  return data as Prisma.HadithUpdateInput;
}
