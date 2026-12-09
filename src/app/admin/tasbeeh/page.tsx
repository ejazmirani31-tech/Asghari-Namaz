"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

const empty = { order: 0, nameUr: "", nameEn: "", nameSk: "", arabic: "", target: 33 };

export default function AdminTasbeeh() {
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState<any>({ ...empty });
  const [editing, setEditing] = useState<string | null>(null);
  const load = () => fetch("/api/admin/tasbeeh").then((r) => r.json()).then(setItems);
  useEffect(() => { load(); }, []);
  const save = async () => {
    const method = editing ? "PUT" : "POST";
    const url = editing ? `/api/admin/tasbeeh/${editing}` : "/api/admin/tasbeeh";
    await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setForm({ ...empty }); setEditing(null); load();
  };
  const edit = (it: any) => { setForm({ ...it }); setEditing(it.id); };
  const del = async (id: string) => { await fetch(`/api/admin/tasbeeh/${id}`, { method: "DELETE" }); load(); };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b px-4 py-3 flex items-center justify-between">
        <Link href="/admin" className="text-emerald-700 font-bold">← Admin</Link>
        <h1 className="font-bold">Tasbeeh</h1>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-6 space-y-4">
        <div className="glass-card p-4 space-y-2">
          {Object.keys(empty).map((f) => (
            <input key={f} placeholder={f} value={form[f]} onChange={(e) => setForm({ ...form, [f]: ["order", "target"].includes(f) ? Number(e.target.value) : e.target.value })} className="w-full border rounded px-2 py-1" />
          ))}
          <div className="flex gap-2">
            <button onClick={save} className="btn-primary">{editing ? "Update" : "Add"}</button>
            {editing && <button onClick={() => { setEditing(null); setForm({ ...empty }); }} className="btn-outline">Cancel</button>}
          </div>
        </div>
        <div className="space-y-2">
          {items.map((it) => (
            <div key={it.id} className="glass-card p-3 flex items-center justify-between">
              <div className="font-semibold">{it.nameUr}</div>
              <div className="flex gap-2">
                <button onClick={() => edit(it)} className="btn-outline text-xs">Edit</button>
                <button onClick={() => del(it.id)} className="btn-outline text-xs text-rose-600">Delete</button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
