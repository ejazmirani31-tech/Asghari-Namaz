import React, { useEffect, useState, useSyncExternalStore } from "react";
import { getSnapshot, matchPattern, navigate, registerRoutes, subscribe } from "./router-state";

import Home from "@/app/page";
import LoginPage from "@/app/login/page";
import LanguagePage from "@/app/language/page";
import ForgotPasswordPage from "@/app/forgot-password/page";
import ResetPasswordPage from "@/app/reset-password/page";
import WuduPage from "@/app/learn/wudu/page";
import SalahIndex from "@/app/learn/salah/page";
import PrayerDetail from "@/app/learn/salah/[key]/page";
import LessonPage from "@/app/learn/salah/[key]/lesson/page";
import JumuahPage from "@/app/learn/jumuah/page";
import DuasPage from "@/app/duas/page";
import AzkarPage from "@/app/azkar/page";
import VoicePage from "@/app/voice/page";

import AdminHome from "@/app/admin/page";
import AdminAdmins from "@/app/admin/admins/page";
import AdminAudit from "@/app/admin/audit/page";
import AdminAzkar from "@/app/admin/azkar/page";
import AdminDuas from "@/app/admin/duas/page";
import AdminDuasTasbeehAudio from "@/app/admin/duas-tasbeeh-audio/page";
import AdminJumuah from "@/app/admin/jumuah/page";
import AdminKhutba from "@/app/admin/khutba/page";
import AdminHadith from "@/app/admin/hadith/page";
import AdminMedia from "@/app/admin/media/page";
import AdminPermissions from "@/app/admin/permissions/page";
import AdminPrayers from "@/app/admin/prayers/page";
import AdminQuranAudio from "@/app/admin/quran-audio/page";
import AdminSalah from "@/app/admin/salah/page";
import AdminSalahAudio from "@/app/admin/salah-audio/page";
import AdminSalahImages from "@/app/admin/salah-images/page";
import AdminSettings from "@/app/admin/settings/page";
import AdminTasbeeh from "@/app/admin/tasbeeh/page";
import AdminTranslations from "@/app/admin/translations/page";
import AdminUsers from "@/app/admin/users/page";
import AdminWudu from "@/app/admin/wudu/page";
import AdminWuduImages from "@/app/admin/wudu-images/page";

type Guard = "user" | "admin";

type Route = { pattern: string; element: React.ComponentType<any>; guard?: Guard };

export const ROUTES: Route[] = [
  { pattern: "/", element: Home },
  { pattern: "/login", element: LoginPage },
  { pattern: "/language", element: LanguagePage },
  { pattern: "/forgot-password", element: ForgotPasswordPage },
  { pattern: "/reset-password", element: ResetPasswordPage },

  { pattern: "/learn/wudu", element: WuduPage, guard: "user" },
  { pattern: "/learn/salah", element: SalahIndex, guard: "user" },
  { pattern: "/learn/salah/:key", element: PrayerDetail, guard: "user" },
  { pattern: "/learn/salah/:key/lesson", element: LessonPage, guard: "user" },
  { pattern: "/learn/jumuah", element: JumuahPage, guard: "user" },
  { pattern: "/duas", element: DuasPage, guard: "user" },
  { pattern: "/azkar", element: AzkarPage, guard: "user" },
  { pattern: "/voice", element: VoicePage, guard: "user" },

  { pattern: "/admin", element: AdminHome, guard: "admin" },
  { pattern: "/admin/admins", element: AdminAdmins, guard: "admin" },
  { pattern: "/admin/audit", element: AdminAudit, guard: "admin" },
  { pattern: "/admin/azkar", element: AdminAzkar, guard: "admin" },
  { pattern: "/admin/duas", element: AdminDuas, guard: "admin" },
  { pattern: "/admin/duas-tasbeeh-audio", element: AdminDuasTasbeehAudio, guard: "admin" },
  { pattern: "/admin/jumuah", element: AdminJumuah, guard: "admin" },
  { pattern: "/admin/khutba", element: AdminKhutba, guard: "admin" },
  { pattern: "/admin/hadith", element: AdminHadith, guard: "admin" },
  { pattern: "/admin/media", element: AdminMedia, guard: "admin" },
  { pattern: "/admin/permissions", element: AdminPermissions, guard: "admin" },
  { pattern: "/admin/prayers", element: AdminPrayers, guard: "admin" },
  { pattern: "/admin/quran-audio", element: AdminQuranAudio, guard: "admin" },
  { pattern: "/admin/salah", element: AdminSalah, guard: "admin" },
  { pattern: "/admin/salah-audio", element: AdminSalahAudio, guard: "admin" },
  { pattern: "/admin/salah-images", element: AdminSalahImages, guard: "admin" },
  { pattern: "/admin/settings", element: AdminSettings, guard: "admin" },
  { pattern: "/admin/tasbeeh", element: AdminTasbeeh, guard: "admin" },
  { pattern: "/admin/translations", element: AdminTranslations, guard: "admin" },
  { pattern: "/admin/users", element: AdminUsers, guard: "admin" },
  { pattern: "/admin/wudu", element: AdminWudu, guard: "admin" },
  { pattern: "/admin/wudu-images", element: AdminWuduImages, guard: "admin" },
];

registerRoutes(ROUTES.map((r) => r.pattern));

function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg px-6 text-center">
      <div className="space-y-3">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-gold/30 border-t-gold" />
        <p className="text-sm text-gold">لوڈ ہو رہا ہے…</p>
      </div>
    </div>
  );
}

function RequireAuth({ guard, children }: { guard: Guard; children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot);
  const [state, setState] = useState<"loading" | "ok" | "blocked">("loading");

  useEffect(() => {
    let alive = true;
    setState("loading");
    fetch("/api/auth/me", { cache: "no-store" } as RequestInit)
      .then((r) => r.json())
      .then((data) => {
        if (!alive) return;
        const user = data?.user;
        const ok =
          guard === "admin"
            ? Boolean(user && (user.role === "SUPER_ADMIN" || user.role === "ADMIN"))
            : Boolean(user);
        if (ok) {
          setState("ok");
          return;
        }
        setState("blocked");
        const next = encodeURIComponent(snapshot.pathname + snapshot.search);
        if (guard === "admin") {
          navigate(`/login?mode=admin&next=${encodeURIComponent("/admin")}`, true);
        } else {
          navigate(`/login?mode=user&next=${next}`, true);
        }
      })
      .catch(() => {
        if (alive) setState("blocked");
      });
    return () => {
      alive = false;
    };
  }, [snapshot.pathname, snapshot.search, guard]);

  if (state !== "ok") return <Loading />;
  return <>{children}</>;
}

function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-bg px-6 text-center">
      <p className="text-lg text-gold">یہ صفحہ موجود نہیں</p>
      <a href="/" className="btn-outline">
        ہوم پر واپس جائیں
      </a>
    </div>
  );
}

export default function App() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot);
  const pathname = snapshot.pathname.replace(/\/+$/, "") || "/";

  let matched: Route | null = null;
  for (const route of ROUTES) {
    if (matchPattern(pathname, route.pattern)) {
      matched = route;
      break;
    }
  }

  useEffect(() => {
    const title = matched ? "اصغری نماز" : "اصغری نماز";
    document.title = title;
  }, [pathname, matched]);

  if (!matched) return <NotFound />;
  const Page = matched.element;
  const page = <Page />;
  return matched.guard ? <RequireAuth guard={matched.guard}>{page}</RequireAuth> : page;
}
