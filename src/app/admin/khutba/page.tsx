"use client";
import AdminShell from "@/components/AdminShell";
import KhutbaManager from "@/components/KhutbaManager";

export default function AdminKhutba() {
  return (
    <AdminShell>
      <h1 className="admin-title">خطبے کا متن</h1>
      <p className="admin-sub">
        ہر خطبہ الگ محفوظ کریں: عربی متن، اردو اور سرائیکی ترجمہ، تصویر، اور تینوں زبانوں کی مرد کی آواز۔
      </p>
      <KhutbaManager />
    </AdminShell>
  );
}
