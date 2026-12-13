"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { FIQH_OPTIONS } from "@/lib/mediaPoses";
import { Save } from "lucide-react";

type Item = { id: string; titleUr: string; titleSk: string; textUr: string; textSk: string };
type Block = Item & { fiqh: string; blockKey: string; count: number };
type Data = {
  blocks: Block[];
  wudu: Item[];
  jumuah: Item[];
  duas: Item[];
  azkar: Item[];
  khutbas: Item[];
};

const TABS = [
  { key: "salah", label: "نماز" },
  { key: "wudu", label: "وضو" },
  { key: "jumuah", label: "جمعہ" },
  { key: "duas", label: "دعائیں" },
  { key: "azkar", label: "اذکار" },
  { key: "khutbas", label: "خطبے" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

// One editable row. The four fields stay local until the row is saved.
function Row({
  item,
  kind,
  note,
  onSaved,
}: {
  item: Item;
  kind: "block" | "step" | "dua" | "azkar" | "khutba";
  note?: string;
  onSaved: (msg: string) => void;
}) {
  const [titleUr, setTitleUr] = useState(item.titleUr);
  const [titleSk, setTitleSk] = useState(item.titleSk);
  const [textUr, setTextUr] = useState(item.textUr);
  const [textSk, setTextSk] = useState(item.textSk);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    const extra =
      kind === "block"
        ? { fiqh: (item as Block).fiqh, blockKey: (item as Block).blockKey }
        : { id: item.id };
    const res = await fetch("/api/admin/translations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, ...extra, titleUr, titleSk, textUr, textSk }),
    });
    setBusy(false);
    onSaved(res.ok ? "ترجمہ محفوظ ہو گیا۔" : "محفوظ نہیں ہوا۔");
  };

  return (
    <div className="card space-y-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate font-semibold">{item.titleUr || "(بغیر عنوان)"}</h3>
          {note && <p className="text-xs text-[color:var(--muted)]">{note}</p>}
        </div>
        <button type="button" onClick={save} disabled={busy} className="btn-gold px-3 text-xs">
          <Save size={15} strokeWidth={1.8} />
          محفوظ کریں
        </button>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="field">
          <span>عنوان (اردو)</span>
          <input value={titleUr} onChange={(e) => setTitleUr(e.target.value)} />
        </label>
        <label className="field">
          <span>عنوان (سرائیکی)</span>
          <input value={titleSk} onChange={(e) => setTitleSk(e.target.value)} />
        </label>
        <label className="field">
          <span>ترجمہ (اردو)</span>
          <textarea rows={3} value={textUr} onChange={(e) => setTextUr(e.target.value)} />
        </label>
        <label className="field">
          <span>ترجمہ (سرائیکی)</span>
          <textarea rows={3} value={textSk} onChange={(e) => setTextSk(e.target.value)} />
        </label>
      </div>
    </div>
  );
}

export default function AdminTranslations() {
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState<TabKey>("salah");
  const [fiqh, setFiqh] = useState("hanafi");
  const [msg, setMsg] = useState("");

  const load = () =>
    fetch("/api/admin/translations")
      .then((r) => r.json())
      .then((d) => setData(d));

  useEffect(() => {
    load();
  }, []);

  const items: { item: Item; kind: "block" | "step" | "dua" | "azkar" | "khutba"; note?: string }[] = (() => {
    if (!data) return [];
    if (tab === "salah") {
      return data.blocks
        .filter((b) => b.fiqh === fiqh)
        .map((b) => ({ item: b, kind: "block" as const, note: `${b.count} مراحل میں ایک ہی ترجمہ` }));
    }
    if (tab === "wudu") return data.wudu.map((i) => ({ item: i, kind: "step" as const }));
    if (tab === "jumuah")
      return data.jumuah
        .filter((i) => (i as Item & { fiqh?: string }).fiqh === fiqh)
        .map((i) => ({ item: i, kind: "step" as const }));
    if (tab === "duas") return data.duas.map((i) => ({ item: i, kind: "dua" as const }));
    if (tab === "azkar") return data.azkar.map((i) => ({ item: i, kind: "azkar" as const }));
    return data.khutbas.map((i) => ({ item: i, kind: "khutba" as const }));
  })();

  return (
    <AdminShell>
      <h1 className="admin-title">اردو اور سرائیکی ترجمہ</h1>
      <p className="admin-sub">
        نماز، وضو، جمعہ، دعاؤں، اذکار اور خطبوں کا اردو اور سرائیکی متن یہاں سے بدلیں۔ ایک ترجمہ محفوظ کریں تو وہی ایپ میں آ جاتا ہے۔
      </p>

      {msg && <div className="card mb-3 p-3 text-sm text-[color:var(--gold)]">{msg}</div>}

      <div className="seg mb-3 flex-wrap">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            className="seg-btn"
            data-active={tab === t.key}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {(tab === "salah" || tab === "jumuah") && (
        <div className="seg mb-3 w-full max-w-sm">
          {FIQH_OPTIONS.map((f) => (
            <button
              key={f.value}
              type="button"
              className="seg-btn"
              data-active={fiqh === f.value}
              onClick={() => setFiqh(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      <div className="space-y-3">
        {items.map(({ item, kind, note }) => (
          <Row key={item.id} item={item} kind={kind} note={note} onSaved={setMsg} />
        ))}
        {!data && <div className="card p-8 text-center text-sm text-[color:var(--muted)]">لوڈ ہو رہا ہے…</div>}
      </div>
    </AdminShell>
  );
}
