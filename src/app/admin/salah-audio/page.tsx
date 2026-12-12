"use client";
import AdminShell from "@/components/AdminShell";
import AdminBlockAudio from "@/components/AdminBlockAudio";

export default function AdminSalahAudio() {
  return (
    <AdminShell>
      <h1 className="admin-title">نماز کی آواز</h1>
      <p className="admin-sub">
        ہر عمل، دعا اور تسبیح کے لیے مرد کی ریکارڈ شدہ آواز۔ ایک بار محفوظ کریں، ہر رکعت میں وہی آواز چلے گی۔
      </p>
      <AdminBlockAudio only="prayer" />
    </AdminShell>
  );
}
