"use client";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import AdminStepsManager from "@/components/AdminStepsManager";
import { BookOpen, ChevronLeft } from "lucide-react";

export default function AdminJumuah() {
  return (
    <AdminShell>
      <h1 className="admin-title">جمعہ و خطبہ</h1>
      <p className="admin-sub">
        جمعہ کے مراحل: تیاری، مسجد، دونوں خطبے، درمیان کی بیٹھک اور دو رکعت فرض باجماعت۔
      </p>

      <Link href="/admin/khutba" className="card card-hover mb-4 flex items-center gap-3 p-4">
        <span className="icon-tile">
          <BookOpen size={20} strokeWidth={1.8} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">خطبوں کا متن، تصویر اور آواز</span>
          <span className="block text-xs leading-6 text-[color:var(--muted)]">
            عربی متن، اردو اور سرائیکی ترجمہ، اور ہر زبان کی مرد کی آواز یہاں محفوظ کریں۔
          </span>
        </span>
        <ChevronLeft size={18} strokeWidth={1.8} className="flex-none text-[color:var(--muted)]" />
      </Link>

      <AdminStepsManager section="jumuah" />
    </AdminShell>
  );
}
