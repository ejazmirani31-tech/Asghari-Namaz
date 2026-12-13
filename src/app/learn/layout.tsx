import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export const instant = false;

// Learning pages need an active account. A deactivated account gets no session
// from getSession, so it is redirected before any lesson is rendered.
export default async function LearnLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login?mode=user&next=/learn/salah");
  return <>{children}</>;
}
