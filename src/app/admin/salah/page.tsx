"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import AdminStepsManager from "@/components/AdminStepsManager";

const kinds = ["sunnat", "fard", "nafl", "witr"];

export default function AdminSalah() {
  const [prayers, setPrayers] = useState<any[]>([]);
  const [prayerKey, setPrayerKey] = useState("fajr");
  const [units, setUnits] = useState<any[]>([]);
  const [uf, setUf] = useState({ kind: "fard", count: 1, note: "", order: 0, fiqh: "hanafi" });
  const [editingUnit, setEditingUnit] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/prayers").then((r) => r.json()).then((d) => {
      setPrayers(Array.isArray(d) ? d : []);
      if (d[0]) setPrayerKey(d[0].key);
    });
  }, []);

  const loadUnits = () => {
    fetch(`/api/admin/units?prayerKey=${prayerKey}&fiqh=${uf.fiqh}`).then((r) => r.json()).then((d) => setUnits(Array.isArray(d) ? d : []));
  };
  useEffect(() => { loadUnits(); }, [prayerKey, uf.fiqh]);

  const saveUnit = async () => {
    const payload = { ...uf, prayerKey, fiqh: uf.fiqh };
    const method = editingUnit ? "PUT" : "POST";
    const url = editingUnit ? `/api/admin/units/${editingUnit}` : "/api/admin/units";
    await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    setUf({ kind: "fard", count: 1, note: "", order: 0, fiqh: uf.fiqh });
    setEditingUnit(null);
    loadUnits();
  };

  const delUnit = async (id: string) => { await fetch(`/api/admin/units/${id}`, { method: "DELETE" }); loadUnits(); };

  return (
    <AdminShell>
      <h1 className="text-2xl font-bold text-[#E8C98F] mb-4">نماز مراحل</h1>
      <div className="mb-4 flex items-center gap-3 flex-wrap">
        <label className="text-sm text-[#A8B0D0]">Prayer:</label>
        <select value={prayerKey} onChange={(e) => setPrayerKey(e.target.value)} className="bg-[#1A2250] border border-[#2B3578] rounded-full px-3 py-2 text-sm">
          {prayers.map((p) => <option key={p.id} value={p.key}>{p.nameUr}</option>)}
        </select>
        <label className="text-sm text-[#A8B0D0]">Fiqh:</label>
        <select value={uf.fiqh} onChange={(e) => setUf({ ...uf, fiqh: e.target.value })} className="bg-[#1A2250] border border-[#2B3578] rounded-full px-3 py-2 text-sm">
          <option value="hanafi">حنفی</option>
          <option value="ahle_hadith">اہلِ حدیث</option>
          <option value="ahle_tashee">اہلِ تشیع</option>
        </select>
      </div>

      <div className="card p-4 space-y-2 mb-4">
        <h3 className="text-lg font-bold text-[#E8C98F]">رکعات کی ترتیب (Units)</h3>
        <div className="grid grid-cols-3 gap-2">
          <select value={uf.kind} onChange={(e) => setUf({ ...uf, kind: e.target.value })} className="bg-[#1A2250] border border-[#2B3578] rounded px-2 py-1">
            {kinds.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
          <input type="number" placeholder="count" value={uf.count} onChange={(e) => setUf({ ...uf, count: Number(e.target.value) })} />
          <input type="number" placeholder="order" value={uf.order} onChange={(e) => setUf({ ...uf, order: Number(e.target.value) })} />
        </div>
        <input placeholder="note" value={uf.note} onChange={(e) => setUf({ ...uf, note: e.target.value })} />
        <div className="flex gap-2">
          <button onClick={saveUnit} className="btn-gold">{editingUnit ? "Update" : "Add Unit"}</button>
          {editingUnit && <button onClick={() => { setEditingUnit(null); setUf({ kind: "fard", count: 1, note: "", order: 0, fiqh: uf.fiqh }); }} className="btn-outline">Cancel</button>}
        </div>
        <div className="space-y-1">
          {units.map((u) => (
            <div key={u.id} className="flex items-center justify-between text-sm">
              <span>{u.kind} · {u.count} {u.note ? `(${u.note})` : ""}</span>
              <div className="flex gap-2">
                <button onClick={() => { setUf({ ...u }); setEditingUnit(u.id); }} className="btn-outline text-xs">Edit</button>
                <button onClick={() => delUnit(u.id)} className="btn-outline text-xs text-rose-400">Delete</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <AdminStepsManager section="salah" prayerKey={prayerKey} />
    </AdminShell>
  );
}