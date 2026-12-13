// Roles, account status and the individual admin permissions.
// This file is safe to import from client components.

export const SUPER_ADMIN_EMAIL = "ejazmirani31@gmail.com";

export const ROLES = ["SUPER_ADMIN", "ADMIN", "USER"] as const;
export type Role = (typeof ROLES)[number];

export const STATUS = {
  ACTIVE: "ACTIVE",
  DEACTIVATED: "DEACTIVATED",
} as const;
export type AccountStatus = (typeof STATUS)[keyof typeof STATUS];

export const PERMISSION_KEYS = [
  "manageUsers",
  "manageAdmins",
  "manageContent",
  "manageImages",
  "manageAudio",
  "manageTranslations",
  "manageSettings",
] as const;
export type PermissionKey = (typeof PERMISSION_KEYS)[number];

export const PERMISSIONS: { key: PermissionKey; label: string; hint: string }[] = [
  { key: "manageUsers", label: "صارفین کا انتظام", hint: "اکاؤنٹ بنانا، فعال یا غیر فعال کرنا اور پاس ورڈ" },
  { key: "manageAdmins", label: "ایڈمن کا انتظام", hint: "ایڈمن کی فہرست دیکھنا" },
  { key: "manageContent", label: "نماز کا مواد", hint: "مراحل، دعائیں، اذکار، خطبے اور نمازوں کی معلومات" },
  { key: "manageImages", label: "تصاویر", hint: "نماز، وضو، خطبہ اور تمام تصاویر" },
  { key: "manageAudio", label: "آواز", hint: "نماز، قرآن، دعا اور تسبیح کی آواز" },
  { key: "manageTranslations", label: "ترجمہ", hint: "اردو اور سرائیکی ترجمہ" },
  { key: "manageSettings", label: "ایپ کی ترتیبات", hint: "رجسٹریشن اور عام ترتیبات" },
];

export function roleLabel(role: string | null | undefined) {
  if (role === "SUPER_ADMIN") return "سپر ایڈمن";
  if (role === "ADMIN") return "ایڈمن";
  return "یوزر";
}

export function statusLabel(status: string | null | undefined) {
  return status === STATUS.DEACTIVATED ? "غیر فعال" : "فعال";
}

export function parsePermissions(raw: string | null | undefined): PermissionKey[] {
  if (!raw) return [];
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return [];
    return PERMISSION_KEYS.filter((key) => value[key] === true);
  } catch {
    return [];
  }
}

export function serializePermissions(keys: unknown): string {
  const out: Record<string, boolean> = {};
  if (Array.isArray(keys)) {
    for (const key of PERMISSION_KEYS) {
      if (keys.includes(key)) out[key] = true;
    }
  }
  return JSON.stringify(out);
}

// A Super Admin always has every permission. An Admin needs the exact key.
export function hasPermission(
  role: string | null | undefined,
  permissions: readonly string[] | null | undefined,
  key: PermissionKey,
) {
  if (role === "SUPER_ADMIN") return true;
  if (role !== "ADMIN") return false;
  return Boolean(permissions?.includes(key));
}

export function isAdminRole(role: string | null | undefined) {
  return role === "SUPER_ADMIN" || role === "ADMIN";
}

export const PERMISSION_LABELS: Record<PermissionKey, string> = PERMISSIONS.reduce(
  (acc, item) => ({ ...acc, [item.key]: item.label }),
  {} as Record<PermissionKey, string>,
);
