"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import AdminStepsManager from "@/components/AdminStepsManager";

export default function AdminJumuah() {
  const [khutbas, setKhutbas] = useState<any[]>([]);
  const [form, setForm] = useState<any>({ textUr: "", textEn: "", textSk: "", arabic: "", audioUrl: "", published: true });
  const [editing, setEditing] = useState<string | null>(null);

  const load = () => fetch("/api/admin/khutba").then((r) => r.json()).then(setKhutbas);
  useEffect(() => { load(); }, []);

  const upload = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (data.url) setForm((f: any) => ({ ...f, audioUrl: data.url }));
  };

  const save = async () => {
    const method = editing ? "PUT" : "POST";
    const url = editing ? `/api/admin/khutba/${editing}` : "/api/admin/khutba";
    await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setForm({ textUr: "", textEn: "", textSk: "", arabic: "", audioUrl: "", published: true });
    setEditing(null);
    load();
  };

  return (
    <AdminShell>
      <h1 className="text-2xl font-bold text-[#E8C98F] mb-4">جمعہ و خطبہ</h1>
      <AdminStepsManager section="jumuah" />

      <div className="mt-8 space-y-4">
        <h2 className="text-xl font-bold text-[#E8C98F]">خطبے کا متن</h2>
        <div className="card p-4 space-y-2">
          {["textUr", "textEn", "textSk", "arabic", "audioUrl"].map((f) => (
            <input key={f} placeholder={f} value={form[f]} onChange={(e) => setForm({ ...form, [f]: e.target.value })} />
          ))}
          <div className="flex gap-2">
            <label className="btn-outline text-sm cursor-pointer">Audio <input type="file" accept="audio/*" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} /></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} /> Published</label>
            <button onClick={save} className="btn-gold">{editing ? "Update" : "Add"}</button>
          </div>
        </div>
        <div className="space-y-2">
          {khutbas.map((k) => (
            <div key={k.id} className="card p-3 flex items-center justify-between">
              <div className="text-sm text-[#F4EFE6] truncate">{k.textUr || "(empty)"}</div>
              <div className="flex gap-2">
                <button onClick={() => { setForm({ ...k }); setEditing(k.id); }} className="btn-outline text-xs">Edit</button>
                <button onClick={async () => { await fetch(`/api/admin/khutba/${k.id}`, { method: "DELETE" }); load(); }} className="btn-outline text-xs text-rose-400">Delete</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}