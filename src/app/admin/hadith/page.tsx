"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import type { Hadith } from "@/components/HadithSection";
import { Check, Pencil, Plus, Save, ShieldCheck, Trash2, Upload } from "lucide-react";

type Form = Omit<Hadith, "id"> & { id?: string };

const EMPTY: Form = {
  order: 0,
  arabic: "",
  textUr: "",
  textSk: "",
  textEn: "",
  reference: "",
  grade: "",
  approved: false,
  published: false,
};

function toForm(h: Hadith): Form {
  return {
    id: h.id,
    order: h.order,
    arabic: h.arabic,
    textUr: h.textUr,
    textSk: h.textSk,
    textEn: h.textEn,
    reference: h.reference,
    grade: h.grade,
    approved: Boolean(h.approved),
    published: Boolean(h.published),
  };
}

// Super Admin only: add, edit, approve and publish authentic hadiths for the
// home dashboard. Normal users can only read the published list.
export default function AdminHadith() {
  const [items, setItems] = useState<Hadith[]>([]);
  const [form, setForm] = useState<Form>({ ...EMPTY });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const load = async (keepId?: string) => {
    const res = await fetch("/api/admin/hadith");
    const data = await res.json().catch(() => []);
    if (!res.ok) {
      setItems([]);
      setError(data.error === "unauthorized" ? "صرف سپر ایڈمن احادیث کا انتظام کر سکتا ہے۔" : "احادیث لوڈ نہیں ہو سکیں۔");
      return;
    }
    setError("");
    const list: Hadith[] = Array.isArray(data) ? data : [];
    setItems(list);
    if (keepId) {
      const chosen = list.find((h) => h.id === keepId);
      if (chosen) setForm(toForm(chosen));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const update = (h: Hadith) => setForm(toForm(h));

  const save = async () => {
    setBusy(true);
    setMsg("");
    const method = form.id ? "PUT" : "POST";
    const url = form.id ? `/api/admin/hadith/${form.id}` : "/api/admin/hadith";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      const map: Record<string, string> = {
        "arabic and urdu required": "عربی متن اور اردو ترجمہ ضروری ہیں۔",
        "approve before publish": "شائع کرنے سے پہلے حدیث منظور کریں۔",
        "arabic required": "عربی متن ضروری ہے۔",
        "urdu required": "اردو ترجمہ ضروری ہے۔",
        unauthorized: "صرف سپر ایڈمن یہ کام کر سکتا ہے۔",
      };
      setMsg(map[data.error] || data.error || "محفوظ نہیں ہوا۔");
      return;
    }
    setMsg(form.id ? "تبدیلیاں محفوظ ہو گئیں۔" : "نئی حدیث شامل ہو گئی۔");
    await load(data.id);
  };

  const patch = async (h: Hadith, changes: Partial<Hadith>) => {
    setBusy(true);
    setMsg("");
    const res = await fetch(`/api/admin/hadith/${h.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...h, ...changes }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      const map: Record<string, string> = {
        "approve before publish": "شائع کرنے سے پہلے حدیث منظور کریں۔",
        unauthorized: "صرف سپر ایڈمن یہ کام کر سکتا ہے۔",
      };
      setMsg(map[data.error] || data.error || "تبدیلی محفوظ نہیں ہوئی۔");
      return;
    }
    setMsg("تبدیلی محفوظ ہو گئی۔");
    await load(data.id);
  };

  const remove = async (h: Hadith) => {
    if (!window.confirm("یہ حدیث حذف کریں؟")) return;
    setBusy(true);
    setMsg("");
    const res = await fetch(`/api/admin/hadith/${h.id}`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) {
      setMsg("حذف نہیں ہو سکی۔");
      return;
    }
    setMsg("حدیث حذف ہو گئی۔");
    if (form.id === h.id) setForm({ ...EMPTY });
    await load();
  };

  return (
    <AdminShell>
      <h1 className="admin-title">احادیثِ نماز</h1>
      <p className="admin-sub">
        ہوم ڈیش بورڈ کے لیے مستند احادیث شامل کریں، ترمیم کریں، منظور کریں اور شائع کریں۔ صرف سپر ایڈمن یہ کام کر سکتا ہے؛
        عام صارفین صرف پڑھ سکتے ہیں۔
      </p>

      {error && <div className="card mb-3 p-3 text-sm text-[color:var(--danger)]">{error}</div>}
      {msg && <div className="card mb-3 p-3 text-sm text-[color:var(--gold)]">{msg}</div>}

      <div className="card space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="page-title text-lg">{form.id ? "حدیث میں ترمیم" : "نئی حدیث شامل کریں"}</h2>
          {form.id && (
            <button
              type="button"
              className="btn-outline text-xs"
              onClick={() => {
                setForm({ ...EMPTY });
                setMsg("");
              }}
            >
              <Plus size={15} strokeWidth={1.8} />
              نئی حدیث
            </button>
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <label className="field">
            <span>ترتیب</span>
            <input
              type="number"
              value={form.order}
              onChange={(e) => setForm({ ...form, order: Number(e.target.value) || 0 })}
            />
          </label>
          <label className="field md:col-span-2">
            <span>حوالہ (کتاب و حدیث نمبر)</span>
            <input
              value={form.reference}
              onChange={(e) => setForm({ ...form, reference: e.target.value })}
              placeholder="صحيح البخاري: 8، صحيح مسلم: 16"
            />
          </label>
        </div>

        <label className="field">
          <span>عربی متن</span>
          <textarea
            dir="rtl"
            rows={5}
            className="font-amiri text-lg leading-9"
            value={form.arabic}
            onChange={(e) => setForm({ ...form, arabic: e.target.value })}
          />
        </label>

        <div className="grid gap-3 md:grid-cols-2">
          <label className="field">
            <span>اردو ترجمہ</span>
            <textarea rows={4} value={form.textUr} onChange={(e) => setForm({ ...form, textUr: e.target.value })} />
          </label>
          <label className="field">
            <span>سرائیکی ترجمہ</span>
            <textarea rows={4} value={form.textSk} onChange={(e) => setForm({ ...form, textSk: e.target.value })} />
          </label>
        </div>

        <label className="field">
          <span>English translation</span>
          <textarea
            dir="ltr"
            rows={3}
            value={form.textEn}
            onChange={(e) => setForm({ ...form, textEn: e.target.value })}
          />
        </label>

        <label className="field">
          <span>درجہ (تصدیق شدہ ہو تو لکھیں)</span>
          <input
            value={form.grade}
            onChange={(e) => setForm({ ...form, grade: e.target.value })}
            placeholder="صحيح — متفق عليه"
          />
        </label>

        <div className="flex flex-wrap items-center gap-4 border-t border-[color:var(--border)] pt-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.approved}
              onChange={(e) =>
                setForm({
                  ...form,
                  approved: e.target.checked,
                  published: e.target.checked ? form.published : false,
                })
              }
            />
            منظور شدہ
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.published}
              disabled={!form.approved}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
            />
            ایپ میں شائع کریں
          </label>
          <button type="button" onClick={save} className="btn-gold ms-auto" disabled={busy}>
            <Save size={17} strokeWidth={1.8} />
            {form.id ? "تبدیلیاں محفوظ کریں" : "حدیث شامل کریں"}
          </button>
        </div>
        <p className="text-xs leading-6 text-[color:var(--muted)]">
          شائع کرنے سے پہلے حدیث منظور کرنا ضروری ہے۔ شائع شدہ اور منظور شدہ حدیث ہی ہوم ڈیش بورڈ پر نظر آتی ہے۔
        </p>
      </div>

      <div className="mt-4 space-y-2">
        {items.map((h) => (
          <div key={h.id} className="card flex flex-wrap items-start justify-between gap-3 p-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-inter admin-badge" dir="ltr">
                  #{h.order}
                </span>
                <span className="admin-badge" data-tone={h.approved ? "green" : undefined}>
                  {h.approved ? "منظور" : "غیر منظور"}
                </span>
                <span className="admin-badge" data-tone={h.published ? "gold" : undefined}>
                  {h.published ? "شائع" : "مسودہ"}
                </span>
                {h.grade && <span className="admin-badge">{h.grade}</span>}
              </div>
              <p
                className="font-amiri mt-2 line-clamp-2 text-sm leading-7 text-[color:var(--gold)]"
                dir="rtl"
              >
                {h.arabic}
              </p>
              {h.reference && <p className="mt-1 text-xs text-[color:var(--muted)]">{h.reference}</p>}
            </div>
            <div className="flex shrink-0 flex-wrap gap-1">
              <button type="button" onClick={() => update(h)} className="btn-outline px-3 text-xs">
                <Pencil size={14} strokeWidth={1.8} />
                ترمیم
              </button>
              {!h.approved && (
                <button
                  type="button"
                  onClick={() => patch(h, { approved: true })}
                  className="btn-outline px-3 text-xs"
                  disabled={busy}
                >
                  <Check size={14} strokeWidth={1.8} />
                  منظور کریں
                </button>
              )}
              {h.approved && !h.published && (
                <button
                  type="button"
                  onClick={() => patch(h, { approved: true, published: true })}
                  className="btn-gold px-3 text-xs"
                  disabled={busy}
                >
                  <Upload size={14} strokeWidth={1.8} />
                  شائع کریں
                </button>
              )}
              {h.published && (
                <button
                  type="button"
                  onClick={() => patch(h, { published: false })}
                  className="btn-outline px-3 text-xs"
                  disabled={busy}
                >
                  <ShieldCheck size={14} strokeWidth={1.8} />
                  اشاعت بند کریں
                </button>
              )}
              <button
                type="button"
                onClick={() => remove(h)}
                className="btn-ghost px-2 text-[color:var(--danger)]"
                aria-label="حذف"
                disabled={busy}
              >
                <Trash2 size={15} strokeWidth={1.8} />
              </button>
            </div>
          </div>
        ))}
        {!items.length && !error && (
          <div className="card p-8 text-center text-sm text-muted">ابھی کوئی حدیث محفوظ نہیں ہے۔</div>
        )}
      </div>
    </AdminShell>
  );
}
