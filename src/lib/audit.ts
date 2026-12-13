import { prisma } from "@/lib/prisma";
import type { SessionUser } from "@/lib/auth";

// Audit writing must never break the action that is being logged.
export async function audit(
  actor: SessionUser | { id?: string | null; email?: string | null } | null,
  action: string,
  options: { targetId?: string | null; targetEmail?: string | null; detail?: string } = {},
) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: actor?.id ?? null,
        actorEmail: actor?.email ?? "",
        action,
        targetId: options.targetId ?? null,
        targetEmail: options.targetEmail ?? "",
        detail: options.detail ?? "",
      },
    });
  } catch {
    // The audit table is optional for the action itself.
  }
}
