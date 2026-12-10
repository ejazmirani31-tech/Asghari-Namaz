"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import AdminStepsManager from "@/components/AdminStepsManager";
import { FIQH_OPTIONS } from "@/lib/mediaPoses";
import { Plus, Pencil, Trash2 } from "lucide-react";

const kinds = ["sunnat", "fard", "nafl", "witr"];
const kindLabels: Record<string, string> = {
  sunnat: "سنت",
  fard: "فرض",
  nafl: "نفل",
  witr: "وتر",
};

export default function AdminSalah() {
  const [prayers, setPrayers] = useState<any[]>([]);
  const [prayerKey, setPrayerKey] = useState("fajr");
  const [units, setUnits] = useState<any[]>([]);
  const [uf, setUf] = useState({ kind: "fard", count: 1, note: "", order: 0, fiqh: "hanafi" });
  const [editingUnit, setEditingUnit] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/prayers")
      .then((r) => r.json())
      .then((d) => {
        setPrayers(Array.isArray(d) ? d : []);
        if (d[0]) setPrayerKey(d[0].key);
      });
  }, []);

  const loadUnits = () => {
    fetch(`/api/admin/units?prayerKey=${prayerKey}&fiqh=${uf.fiqh}`)
      .then((r) => r.json())
      .then((d) => setUnits(Array.isArray(d) ? d : []));
  };
  useEffect(() => {
    loadUnits();
  }, [prayerKey, uf.fiqh]);

  const saveUnit = async () => {
    const payload = { ...uf, prayerKey, fiqh: uf.fiqh };
    const method = editingUnit ? "PUT" : "POST";
    const url = editingUnit ? `/api/admin/units/${editingUnit}` : "/api/admin/units";
    await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    setUf({ kind: "fard", count: 1, note: "", order: 0, fiqh: uf.fiqh });
    setEditingUnit(null);
    loadUnits();
  };

  const delUnit = async (id: string) => {
    await fetch(`/api/admin/units/${id}`, { method: "DELETE" });
    loadUnits();
  };

  return (
    <AdminShell>
      <h1 className="admin-title">نماز کے مراحل</h1>
      <p className="admin-sub">پہلے رکعات کی ترتیب لکھیں، پھر مرحلے۔</p>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="seg w-full max-w-md">
          {prayers.map((p) => (
            <button key={p.id} type="button" className="seg-btn" data-active={prayerKey === p.key} onClick={() => setPrayerKey(p.key)}>
              {p.nameUr}
            </button>
          ))}
        </div>
        <div className="seg w-full max-w-xs">
          {FIQH_OPTIONS.map((f) => (
            <button
              key={f.value}
              type="button"
              className="seg-btn"
              data-active={uf.fiqh === f.value}
              onClick={() => setUf({ ...uf, fiqh: f.value })}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="card mb-5 space-y-3 p-4">
        <h3 className="page-title text-lg">رکعات کی ترتیب</h3>
        <div className="grid gap-3 md:grid-cols-4">
          <label className="field">
            <span>قسم</span>
            <select value={uf.kind} onChange={(e) => setUf({ ...uf, kind: e.target.value })}>
              {kinds.map((k) => (
                <option key={k} value={k}>
                  {kindLabels[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>تعداد</span>
            <input dir="ltr" type="number" value={uf.count} onChange={(e) => setUf({ ...uf, count: Number(e.target.value) })} />
          </label>
          <label className="field">
            <span>ترتیب</span>
            <input dir="ltr" type="number" value={uf.order} onChange={(e) => setUf({ ...uf, order: Number(e.target.value) })} />
          </label>
          <label className="field">
            <span>نوٹ</span>
            <input value={uf.note} onChange={(e) => setUf({ ...uf, note: e.target.value })} />
          </label>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={saveUnit} className="btn-gold">
            <Plus size={18} strokeWidth={1.8} />
            {editingUnit ? "تبدیل کریں" : "شامل کریں"}
          </button>
          {editingUnit && (
            <button
              type="button"
              onClick={() => {
                setEditingUnit(null);
                setUf({ kind: "fard", count: 1, note: "", order: 0, fiqh: uf.fiqh });
              }}
              className="btn-outline"
            >
              منسوخ
            </button>
          )}
        </div>

        <div className="divide-y divide-[color:var(--border)]">
          {units.map((u) => (
            <div key={u.id} className="flex items-center justify-between gap-2 py-2 text-sm">
              <span>
                {kindLabels[u.kind] || u.kind} · <span className="font-inter" dir="ltr">{u.count}</span>
                {u.note ? ` (${u.note})` : ""}
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setUf({ ...u });
                    setEditingUnit(u.id);
                  }}
                  className="btn-outline px-3 text-xs"
                >
                  <Pencil size={14} strokeWidth={1.8} />
                  ترمیم
                </button>
                <button type="button" onClick={() => delUnit(u.id)} className="btn-ghost px-2 text-[color:var(--danger)]" aria-label="حذف">
                  <Trash2 size={15} strokeWidth={1.8} />
                </button>
              </div>
            </div>
          ))}
          {units.length === 0 && <p className="py-2 text-xs text-[color:var(--muted)]">کوئی رکعت درج نہیں ہے۔</p>}
        </div>
      </div>

      <AdminStepsManager section="salah" prayerKey={prayerKey} />
    </AdminShell>
  );
}
