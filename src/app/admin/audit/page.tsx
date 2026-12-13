"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { History, ShieldAlert } from "lucide-react";

type Log = {
  id: string;
  actorEmail: string;
  action: string;
  targetEmail: string;
  detail: string;
  createdAt: string;
};

const LABELS: Record<string, string> = {
  super_admin_provisioned: "سپر ایڈمن بنایا گیا",
  admin_login: "ایڈمن لاگ ان",
  register: "نیا اکاؤنٹ",
  user_created: "یوزر بنایا",
  user_updated: "یوزر تبدیل",
  user_deleted: "یوزر حذف",
  admin_promoted: "ایڈمن بنایا",
  admin_revoked: "ایڈمن رسائی ختم",
  permissions_changed: "اجازتیں تبدیل",
  password_reset_requested: "ری سیٹ درخواست",
  password_reset_completed: "پاس ورڈ ری سیٹ",
  password_reset_link_created: "ری سیٹ لنک",
  settings_changed: "ترتیبات تبدیل",
  dua_created: "دعا شامل",
  dua_updated: "دعا تبدیل",
  dua_deleted: "دعا حذف",
  azkar_created: "ذکر شامل",
  azkar_updated: "ذکر تبدیل",
  azkar_deleted: "ذکر حذف",
  tasbeeh_created: "تسبیح شامل",
  tasbeeh_updated: "تسبیح تبدیل",
  tasbeeh_deleted: "تسبیح حذف",
};

export default function AdminAudit() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/audit")
      .then(async (r) => {
        if (!r.ok) {
          setError("یہ صفحہ صرف سپر ایڈمن کے لیے ہے۔");
          return [];
        }
        return r.json();
      })
      .then((d) => setLogs(Array.isArray(d) ? d : []))
      .catch(() => setError("لاگ لوڈ نہیں ہوئے۔"));
  }, []);

  return (
    <AdminShell>
      <div className="admin-light -mx-1 rounded-3xl bg-[#f6f7fb] p-4 sm:p-6">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-slate-400">Security</p>
        <h1 className="text-2xl font-bold leading-9 text-slate-900">آڈٹ لاگ</h1>
        <p className="mt-1 text-xs leading-6 text-slate-500">
          اہم انتظامی کارروائیاں: اکاؤنٹ، کردار، اجازت، پاس ورڈ اور ترتیبات۔
        </p>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
            <ShieldAlert size={16} strokeWidth={1.8} /> {error}
          </div>
        )}

        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="hidden grid-cols-[10rem_1fr_1fr_1fr] gap-2 border-b border-slate-100 px-4 py-2 text-[0.65rem] font-semibold uppercase tracking-wide text-slate-400 md:grid">
            <span>وقت</span>
            <span>عمل</span>
            <span>کرنے والا</span>
            <span>ہدف / تفصیل</span>
          </div>
          {logs.map((log) => (
            <div key={log.id} className="grid gap-1 border-b border-slate-100 px-4 py-3 text-xs last:border-0 md:grid-cols-[10rem_1fr_1fr_1fr] md:items-center">
              <span className="text-[0.65rem] text-slate-400" dir="ltr">
                {new Date(log.createdAt).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })}
              </span>
              <span className="font-semibold text-slate-800">{LABELS[log.action] || log.action}</span>
              <span className="truncate text-slate-500" dir="ltr">{log.actorEmail || "—"}</span>
              <span className="truncate text-slate-500" dir="ltr">
                {log.targetEmail || "—"}{log.detail ? ` · ${log.detail}` : ""}
              </span>
            </div>
          ))}
          {logs.length === 0 && !error && (
            <div className="flex items-center justify-center gap-2 p-8 text-sm text-slate-500">
              <History size={16} strokeWidth={1.8} /> ابھی کوئی لاگ نہیں ہے۔
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
