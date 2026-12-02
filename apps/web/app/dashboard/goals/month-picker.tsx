"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

const MONTHS = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];

/**
 * בורר תקופה לטאב היעדים. בלי בחירה — ממוצע שלושת החודשים המלאים האחרונים; עם בחירת חודש הביצוע
 * הוא אותו חודש, וההשוואה תמיד מול החודש שלפניו. הבחירה חיה בכתובת (`?m=YYYY-MM`).
 */
export function MonthPicker({ selected }: { selected: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const now = new Date();
  const thisYear = now.getFullYear();
  const years = Array.from({ length: thisYear - 2022 }, (_, i) => String(thisYear - i));
  const [year, mon] = selected ? selected.split("-") : [String(thisYear), ""];

  function setMonth(m: string | null) {
    const next = new URLSearchParams(params?.toString() ?? "");
    if (m) next.set("m", m);
    else next.delete("m");
    next.delete("imported");
    next.delete("importError");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : (pathname ?? ""), { scroll: false });
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-[12.5px]">
      <span className="font-bold text-muted">תקופה</span>
      <button type="button" onClick={() => setMonth(null)} className={!selected ? "pill-active" : "pill-inactive"}>
        ממוצע 3 חודשים
      </button>
      <select
        aria-label="חודש"
        className="btn-outline"
        value={mon ?? ""}
        onChange={(e) => e.target.value && setMonth(`${year}-${e.target.value}`)}
      >
        <option value="">בחר חודש…</option>
        {MONTHS.map((name, i) => (
          <option key={name} value={String(i + 1).padStart(2, "0")}>
            {name}
          </option>
        ))}
      </select>
      <select
        aria-label="שנה"
        className="btn-outline"
        value={year}
        onChange={(e) => mon && setMonth(`${e.target.value}-${mon}`)}
      >
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </div>
  );
}
