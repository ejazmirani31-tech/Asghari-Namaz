import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

// The session check reads a cookie, so this layout must not be prerendered.
export const instant = false;

// A real server-side gate for every admin page. It does not depend on a
// client check or on the middleware secret: without a Super Admin session the
// page is never rendered.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    redirect("/login?mode=admin&next=/admin");
  }
  return <>{children}</>;
}
