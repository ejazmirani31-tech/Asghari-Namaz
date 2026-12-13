import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export const instant = false;

export default async function VoiceLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login?mode=user&next=/voice");
  return <>{children}</>;
}
