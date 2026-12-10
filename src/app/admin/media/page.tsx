"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";

const POSES = ["wudu_niyyah","wudu_bismillah","wudu_hands","wudu_mouth","wudu_nose","wudu_face","wudu_arms","wudu_head","wudu_ears","wudu_feet","wudu_dua","salah_niyyah","salah_takbir","salah_qiyam","salah_ruku","salah_qauma","salah_sajda","salah_jalsa","salah_qaida","salah_dua","salah_salam_right","salah_salam_left","jumuah_prep","jumuah_mosque","jumuah_khutba_listen","jumuah_minbar"];

export default function AdminMedia() {
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState({ poseKey: POSES[0], fiqh: "hanafi", altUr: "" });
  const [file, setFile] = useState<File | null>(null);

  const load = () => fetch("/api/admin/media").then((r) => r.json()).then((d) => setItems(Array.isArray(d) ? d : []));
  useEffect(() => { load(); }, []);

  const upload = async () => {
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("poseKey", form.poseKey);
    fd.append("fiqh", form.fiqh);
    fd.append("altUr", form.altUr);
    await fetch("/api/admin/media", { method: "POST", body: fd });
    setFile(null);
    load();
  };

  return (
    <AdminShell>
      <h1 className="text-2xl font-bold text-[#E8C98F] mb-4">تصاویر (Media)</h1>
      <div className="card p-4 space-y-2 mb-4">
        <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        <select value={form.poseKey} onChange={(e) => setForm({ ...form, poseKey: e.target.value })} className="bg-[#1A2250] border border-[#2B3578] rounded px-2 py-1 text-sm">
          {POSES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={form.fiqh} onChange={(e) => setForm({ ...form, fiqh: e.target.value })} className="bg-[#1A2250] border border-[#2B3578] rounded px-2 py-1 text-sm">
          <option value="hanafi">حنفی</option>
          <option value="ahle_hadith">اہلِ حدیث</option>
          <option value="ahle_tashee">اہلِ تشیع</option>
        </select>
        <input placeholder="altUr" value={form.altUr} onChange={(e) => setForm({ ...form, altUr: e.target.value })} />
        <button onClick={upload} className="btn-gold">Upload Photo</button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {items.map((m) => (
          <div key={m.id} className="card p-2 space-y-1">
            <img src={m.url} alt={m.altUr || ""} className="w-full aspect-[16/10] object-cover rounded-lg" loading="lazy" />
            <div className="text-xs text-[#A8B0D0] truncate">{m.poseKey}</div>
            <button onClick={async () => { await fetch(`/api/admin/media/${m.id}`, { method: "DELETE" }); load(); }} className="btn-outline text-xs w-full">Delete</button>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}