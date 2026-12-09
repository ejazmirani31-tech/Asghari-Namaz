"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

const empty = { prayerId: "", order: 0, titleUr: "", titleEn: "", titleSk: "", bodyUr: "", bodyEn: "", bodySk: "", arabic: "", imageUrl: "", audioUrl: "", repetitions: 1 };

export default function AdminPrayerSteps() {
  const [prayers, setPrayers] = useState<any[]>([]);
  const [prayerId, setPrayerId] = useState("");
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState<any>({ ...empty });
  const [editing, setEditing] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/prayers").then((r) => r.json()).then((d) => { setPrayers(d); if (d[0]) { setPrayerId(d[0].id); } });
  }, []);

  useEffect(() => {
    if (!prayerId) return;
    fetch(`/api/admin/prayer-steps?prayerId=${prayerId}`).then((r) => r.json()).then(setItems);
    setForm((f: any) => ({ ...f, prayerId }));
  }, [prayerId]);

  const reload = () => fetch(`/api/admin/prayer-steps?prayerId=${prayerId}`).then((r) => r.json()).then(setItems);

  const upload = async (file: File, field: string) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (data.url) setForm((f: any) => ({ ...f, [field]: data.url }));
  };

  const save = async () => {
    const payload = { ...form, prayerId };
    const method = editing ? "PUT" : "POST";
    const url = editing ? `/api/admin/prayer-steps/${editing}` : "/api/admin/prayer-steps";
    await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    setForm({ ...empty, prayerId }); setEditing(null); reload();
  };
  const edit = (it: any) => { setForm({ ...it }); setEditing(it.id); };
  const del = async (id: string) => { await fetch(`/api/admin/prayer-steps/${id}`, { method: "DELETE" }); reload(); };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b px-4 py-3 flex items-center justify-between">
        <Link href="/admin" className="text-emerald-700 font-bold">← Admin</Link>
        <h1 className="font-bold">Prayer Steps</h1>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-6 space-y-4">
        <select value={prayerId} onChange={(e) => setPrayerId(e.target.value)} className="border rounded px-2 py-1">
          {prayers.map((p) => <option key={p.id} value={p.id}>{p.nameUr}</option>)}
        </select>
        <div className="glass-card p-4 space-y-2">
          {["order", "repetitions"].map((f) => (
            <input key={f} type="number" placeholder={f} value={form[f]} onChange={(e) => setForm({ ...form, [f]: Number(e.target.value) })} className="border rounded px-2 py-1" />
          ))}
          {["titleUr", "titleEn", "titleSk", "bodyUr", "bodyEn", "bodySk", "arabic", "imageUrl", "audioUrl"].map((f) => (
            <input key={f} placeholder={f} value={form[f]} onChange={(e) => setForm({ ...form, [f]: e.target.value })} className="w-full border rounded px-2 py-1" />
          ))}
          <div className="flex gap-2">
            <label className="btn-outline text-sm cursor-pointer">Image <input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], "imageUrl")} /></label>
            <label className="btn-outline text-sm cursor-pointer">Audio <input type="file" accept="audio/*" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], "audioUrl")} /></label>
            <button onClick={save} className="btn-primary">{editing ? "Update" : "Add"}</button>
            {editing && <button onClick={() => { setEditing(null); setForm({ ...empty, prayerId }); }} className="btn-outline">Cancel</button>}
          </div>
        </div>
        <div className="space-y-2">
          {items.map((it) => (
            <div key={it.id} className="glass-card p-3 flex items-center justify-between">
              <div className="font-semibold">{it.order}. {it.titleUr}</div>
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
