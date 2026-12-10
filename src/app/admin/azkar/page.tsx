"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";

const empty = { order: 0, titleUr: "", titleEn: "", titleSk: "", arabic: "", bodyUr: "", bodyEn: "", bodySk: "", count: 1, audioUrl: "", category: "azkar" };

export default function AdminAzkar() {
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState<any>({ ...empty });
  const [editing, setEditing] = useState<string | null>(null);
  const load = () => fetch("/api/admin/azkar").then((r) => r.json()).then(setItems);
  useEffect(() => { load(); }, []);
  const upload = async (file: File, field: string) => {
    const fd = new FormData(); fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (data.url) setForm((f: any) => ({ ...f, [field]: data.url }));
  };
  const save = async () => {
    const method = editing ? "PUT" : "POST";
    const url = editing ? `/api/admin/azkar/${editing}` : "/api/admin/azkar";
    await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setForm({ ...empty }); setEditing(null); load();
  };
  const edit = (it: any) => { setForm({ ...it }); setEditing(it.id); };
  const del = async (id: string) => { await fetch(`/api/admin/azkar/${id}`, { method: "DELETE" }); load(); };

  return (
    <AdminShell>
      <h1 className="text-2xl font-bold text-[#E8C98F] mb-4">Azkar</h1>
      <div className="space-y-4">
        <div className="glass-card p-4 space-y-2">
          {Object.keys(empty).map((f) => (
            <input key={f} placeholder={f} value={form[f]} onChange={(e) => setForm({ ...form, [f]: ["order", "count"].includes(f) ? Number(e.target.value) : e.target.value })} className="w-full border rounded px-2 py-1" />
          ))}
          <div className="flex gap-2">
            <label className="btn-outline text-sm cursor-pointer">Audio <input type="file" accept="audio/*" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], "audioUrl")} /></label>
            <button onClick={save} className="btn-primary">{editing ? "Update" : "Add"}</button>
            {editing && <button onClick={() => { setEditing(null); setForm({ ...empty }); }} className="btn-outline">Cancel</button>}
          </div>
        </div>
        <div className="space-y-2">
          {items.map((it) => (
            <div key={it.id} className="glass-card p-3 flex items-center justify-between">
              <div className="font-semibold">{it.titleUr}</div>
              <div className="flex gap-2">
                <button onClick={() => edit(it)} className="btn-outline text-xs">Edit</button>
                <button onClick={() => del(it.id)} className="btn-outline text-xs text-rose-600">Delete</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
