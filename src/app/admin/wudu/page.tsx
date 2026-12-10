"use client";
import AdminShell from "@/components/AdminShell";
import AdminStepsManager from "@/components/AdminStepsManager";

export default function AdminWudu() {
  return (
    <AdminShell>
      <h1 className="text-2xl font-bold text-[#E8C98F] mb-4">وضو مراحل</h1>
      <AdminStepsManager section="wudu" />
    </AdminShell>
  );
}