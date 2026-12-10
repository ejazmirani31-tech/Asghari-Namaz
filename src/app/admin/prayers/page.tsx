"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";

const emptyP = { key: "", order: 0, nameUr: "", nameEn: "", nameSk: "", rakats: "", categoryUr: "", categoryEn: "", introUr: "", introEn: "", introSk: "" };

export default function AdminPrayers() {
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState<any>({ ...emptyP });
  const [editing, setEditing] = useState<string | null>(null);

  const load = () => fetch("/api/admin/prayers").then((r) => r.json()).then(setItems);
  useEffect(() => { load(); }, []);

  const save = async () => {
    const method = editing ? "PUT" : "POST";
    const url = editing ? `/api/admin/prayers/${editing}` : "/api/admin/prayers";
    await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setForm({ ...emptyP }); setEditing(null); load();
  };
  const edit = (it: any) => { setForm({ ...it }); setEditing(it.id); };
  const del = async (id: string) => { await fetch(`/api/admin/prayers/${id}`, { method: "DELETE" }); load(); };

  return (
    <AdminShell>
      <h1 className="text-2xl font-bold text-[#E8C98F] mb-4">Prayers</h1>
      <div className="space-y-4">
        <div className="glass-card p-4 space-y-2">
          {Object.keys(emptyP).map((f) => (
            <input key={f} placeholder={f} value={form[f]} onChange={(e) => setForm({ ...form, [f]: f === "order" ? Number(e.target.value) : e.target.value })} className="w-full border rounded px-2 py-1" />
          ))}
          <div className="flex gap-2">
            <button onClick={save} className="btn-primary">{editing ? "Update" : "Add"}</button>
            {editing && <button onClick={() => { setEditing(null); setForm({ ...emptyP }); }} className="btn-outline">Cancel</button>}
          </div>
        </div>
        <div className="space-y-2">
          {items.map((it) => (
            <div key={it.id} className="glass-card p-3 flex items-center justify-between">
              <div>
                <div className="font-semibold">{it.nameUr} ({it.key}) — {it.rakats}</div>
              </div>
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
