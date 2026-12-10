"use client";
import AdminShell from "@/components/AdminShell";
import AdminStepsManager from "@/components/AdminStepsManager";

export default function AdminWudu() {
  return (
    <AdminShell>
      <h1 className="admin-title">وضو کے مراحل</h1>
      <p className="admin-sub">تصویر اور آڈیو کے بغیر مرحلہ شائع نہیں ہوتا۔</p>
      <AdminStepsManager section="wudu" />
    </AdminShell>
  );
}
