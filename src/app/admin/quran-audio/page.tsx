"use client";
import AdminShell from "@/components/AdminShell";
import AdminBlockAudio from "@/components/AdminBlockAudio";

export default function AdminQuranAudio() {
  return (
    <AdminShell>
      <h1 className="admin-title">قرآن کی تلاوت</h1>
      <p className="admin-sub">
        سورہ فاتحہ اور سورت کی تلاوت۔ بسم اللہ فاتحہ کی پہلی آیت ہے، اس لیے وہ الگ سے نہیں چلائی جاتی۔
      </p>
      <AdminBlockAudio only="quran" />
    </AdminShell>
  );
}
