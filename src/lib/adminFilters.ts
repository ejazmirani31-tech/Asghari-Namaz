type Actor = { role: string; permissions: string[] };

// A content editor must not be able to change audio through a combined record,
// and an audio editor must not be able to change religious text.
export function filterFields(
  actor: Actor,
  body: Record<string, unknown>,
  contentFields: string[],
  audioFields: string[],
) {
  if (actor.role === "SUPER_ADMIN") return body;
  const content = actor.permissions.includes("manageContent");
  const audio = actor.permissions.includes("manageAudio");
  if (!content && !audio) return null;

  const out = { ...body };
  if (!content) for (const key of contentFields) delete out[key];
  if (!audio) for (const key of audioFields) delete out[key];
  return out;
}

const DUA_CONTENT = [
  "order", "titleUr", "titleEn", "titleSk", "arabic", "translit",
  "bodyUr", "bodyEn", "bodySk", "category",
];
const AZKAR_CONTENT = [
  "order", "titleUr", "titleEn", "titleSk", "arabic",
  "bodyUr", "bodyEn", "bodySk", "count", "category",
];
const TASBEEH_CONTENT = ["order", "nameUr", "nameEn", "nameSk", "arabic", "target"];
const AUDIO = ["audioUrl", "audioUrlAr"];

export const filterDuaFields = (actor: Actor, body: Record<string, unknown>) =>
  filterFields(actor, body, DUA_CONTENT, AUDIO);
export const filterAzkarFields = (actor: Actor, body: Record<string, unknown>) =>
  filterFields(actor, body, AZKAR_CONTENT, AUDIO);
export const filterTasbeehFields = (actor: Actor, body: Record<string, unknown>) =>
  filterFields(actor, body, TASBEEH_CONTENT, AUDIO);

const KHUTBA_AUDIO = ["audioUrl", "audioUrlUr", "audioUrlSk"];

// A content editor keeps the khutba text but cannot replace its audio or its
// image unless the matching permission is assigned too.
export function filterKhutbaFields(actor: Actor, body: Record<string, unknown>) {
  if (actor.role === "SUPER_ADMIN") return body;
  const out = { ...body };
  if (!actor.permissions.includes("manageAudio")) {
    for (const key of KHUTBA_AUDIO) delete out[key];
  }
  if (!actor.permissions.includes("manageImages")) delete out.imageUrl;
  return out;
}
