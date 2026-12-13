import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { mailConfigured, sendPasswordResetEmail } from "@/lib/mailer";
import { audit } from "@/lib/audit";

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// Always answers the same way, so the form cannot be used to find out which
// email addresses have an account.
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const generic = {
      ok: true,
      message: "اگر یہ ای میل رجسٹرڈ ہے تو پاس ورڈ بدلنے کا لنک بھیج دیا گیا ہے۔",
    };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json(generic);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return NextResponse.json(generic);

    await prisma.passwordReset.deleteMany({ where: { userId: user.id, usedAt: null } });
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await prisma.passwordReset.create({
      data: { userId: user.id, tokenHash: hashToken(token), expiresAt },
    });

    const base = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;
    const resetUrl = `${base.replace(/\/$/, "")}/reset-password?token=${encodeURIComponent(token)}`;
    const sent = mailConfigured() ? await sendPasswordResetEmail(user.email, resetUrl) : false;
    await audit(user, "password_reset_requested", { targetId: user.id, targetEmail: user.email });

    return NextResponse.json({
      ...generic,
      emailSent: sent,
      // Development only. In production the link is emailed, or an admin can
      // create a one-time link from User Management.
      ...(process.env.NODE_ENV !== "production" ? { devUrl: resetUrl } : {}),
    });
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
