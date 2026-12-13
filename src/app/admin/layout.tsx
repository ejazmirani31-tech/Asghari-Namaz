import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

// The session check reads a cookie, so this layout must not be prerendered.
export const instant = false;

// A real server-side gate for every admin page. Super Admin and assigned
// Admins may enter; normal users and deactivated accounts never see the page.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || (session.role !== "SUPER_ADMIN" && session.role !== "ADMIN")) {
    redirect("/login?mode=admin&next=/admin");
  }
  return <>{children}</>;
}
