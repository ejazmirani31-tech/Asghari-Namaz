// Optional email delivery. When RESEND_API_KEY is set, password reset links
// are emailed. Without it, a Super Admin or a user manager can create a
// one-time reset link inside User Management.
export function mailConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.MAIL_FROM || "Asghari Namaz <onboarding@resend.dev>",
        to: [to],
        subject: "Asghari Namaz – password reset",
        html: `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;line-height:1.9">
          <h2>اصغری نماز</h2>
          <p>پاس ورڈ بدلنے کے لیے نیچے دیے گئے لنک کو کھولیں۔ یہ لنک 30 منٹ تک کارآمد ہے۔</p>
          <p><a href="${resetUrl}">پاس ورڈ بدلیں</a></p>
          <p>اگر آپ نے یہ درخواست نہیں کی، اس ای میل کو نظر انداز کریں۔</p>
        </div>`,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
