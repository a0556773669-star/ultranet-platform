"use client";

import { Fragment, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, X } from "lucide-react";
import type { BranchMonthRow, BranchReportRow } from "@/lib/rental-reports";
import { OCCUPANCY_MONTHLY_STEP, OCCUPANCY_TARGET, AD_BUDGET_PER_COMPUTER } from "@/lib/rental-targets";
import { TrendChart } from "./trend-chart";

const nf = new Intl.NumberFormat("he-IL", { maximumFractionDigits: 0 });
const money = (n: number | null) => (n === null ? "—" : `${nf.format(Math.round(n))} ₪`);
const percent = (n: number | null) => (n === null ? "—" : `${(n * 100).toFixed(1)}%`);
const percent0 = (n: number | null) => (n === null ? "—" : `${Math.round(n * 100)}%`);
const num1 = (n: number | null) => (n === null ? "—" : n.toFixed(1));

const RED_BG = "#fde8e8";
const RED = "#b91c1c";
const GREEN = "#15803d";
const GRID = "#d5dce5";

type NumKey = "occupancy" | "target" | "revenue" | "netProfit" | "myProfit" | "netPerComputer" | "myPerComputer" | "adSpend" | "renters" | "avgDays";
type SortKey = "name" | NumKey;

const COLUMNS: { key: NumKey; label: string; pct?: boolean }[] = [
  { key: "occupancy", label: "תפוסה", pct: true },
  { key: "target", label: "יעד תפוסה לחודש", pct: true },
  { key: "revenue", label: "מחזור" },
  { key: "netProfit", label: "רווח נטו" },
  { key: "myProfit", label: "שלי" },
  { key: "netPerComputer", label: "נטו למחשב" },
  { key: "myPerComputer", label: "שלי למחשב" },
  { key: "adSpend", label: "פרסום (תקציב)" },
  { key: "renters", label: "שוכרים" },
  { key: "avgDays", label: "ממוצע ימים" },
];

const TABS = [
  { key: "occupancy", label: "תפוסה לפי חודשים" },
  { key: "revenue", label: "מחזור" },
  { key: "profit", label: "רווח" },
  { key: "ads", label: "פרסום" },
  { key: "renters", label: "שוכרים ומשך" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

function monthLabel(m: string): string {
  const names = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
  const [y, mo] = m.split("-");
  return `${names[Number(mo) - 1]} ${y}`;
}

const cell = "border px-2 py-1 whitespace-nowrap tabular-nums";

/**
 * טבלת הסניפים — תמיד כל סניפי ההשכרות, בלי קשר לבחירה למעלה (רק התקופה משפיעה).
 * נראית ומתנהגת קרוב לאקסל: רשת תאים, כותרת ועמודת שם קבועות בגלילה, מיון בלחיצה על כותרת, סינון
 * לפי שם ו"מינימום" לכל עמודה, ושורת סיכום של מה שמוצג. לחיצה על שורה פותחת ניתוח של הסניף לפי חודשים.
 */
export function BranchesTable({ rows, month }: { rows: BranchReportRow[]; month: string }) {
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" } | null>(null);
  const [nameFilter, setNameFilter] = useState("");
  const [minFilters, setMinFilters] = useState<Partial<Record<NumKey, string>>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKey>("occupancy");

  const visible = useMemo(() => {
    let out = rows.filter((r) => r.name.includes(nameFilter.trim()));
    for (const col of COLUMNS) {
      const raw = minFilters[col.key]?.trim();
      if (!raw) continue;
      const min = Number(raw.replace(",", "."));
      if (Number.isNaN(min)) continue;
      const threshold = col.pct ? min / 100 : min;
      out = out.filter((r) => {
        const v = r[col.key];
        return v !== null && v >= threshold;
      });
    }
    if (sort) {
      const { key, dir } = sort;
      const sign = dir === "asc" ? 1 : -1;
      out = [...out].sort((a, b) => {
        if (key === "name") return sign * a.name.localeCompare(b.name, "he");
        const av = a[key];
        const bv = b[key];
        if (av === null && bv === null) return 0;
        if (av === null) return 1;
        if (bv === null) return -1;
        return sign * (av - bv);
      });
    }
    return out;
  }, [rows, sort, nameFilter, minFilters]);

  const total = useMemo(() => {
    const sum = (f: (r: BranchReportRow) => number) => visible.reduce((s, r) => s + f(r), 0);
    const avail = sum((r) => r.availableDays);
    const cm = sum((r) => r.computerMonths);
    const rentals = sum((r) => r.rentals);
    return {
      occupancy: avail > 0 ? sum((r) => r.rentedDays) / avail : null,
      revenue: sum((r) => r.revenue),
      netProfit: sum((r) => r.netProfit),
      myProfit: sum((r) => r.myProfit),
      netPerComputer: cm > 0 ? sum((r) => r.netProfit) / cm : null,
      myPerComputer: cm > 0 ? sum((r) => r.myProfit) / cm : null,
      adSpend: sum((r) => r.adSpend),
      adBudget: sum((r) => r.adBudget),
      adOver: visible.some((r) => r.adOver),
      renters: sum((r) => r.renters),
      avgDays: rentals > 0 ? sum((r) => (r.avgDays ?? 0) * r.rentals) / rentals : null,
    };
  }, [visible]);

  function toggleSort(key: SortKey) {
    setSort((cur) => {
      const first = key === "name" ? "asc" : "desc";
      if (!cur || cur.key !== key) return { key, dir: first };
      if (cur.dir === first) return { key, dir: first === "asc" ? "desc" : "asc" };
      return null;
    });
  }

  const hasFilter = nameFilter !== "" || Object.values(minFilters).some(Boolean);
  const SortIcon = ({ k }: { k: SortKey }) =>
    sort?.key !== k ? (
      <ArrowUpDown className="h-3 w-3 opacity-40" />
    ) : sort.dir === "asc" ? (
      <ArrowUp className="h-3 w-3" />
    ) : (
      <ArrowDown className="h-3 w-3" />
    );

  const occBad = (o: number | null) => o !== null && o < OCCUPANCY_TARGET;

  return (
    <section className="card !p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[16px] font-extrabold text-ink">סניפים</h3>
          <p className="text-[12px] text-muted">
            כל סניפי ההשכרות, בלי קשר לבחירה למעלה — לפי התקופה שנבחרה. תפוסה מתחת ל-{Math.round(OCCUPANCY_TARGET * 100)}% מסומנת
            באדום. החודש הנוכחי נספר רק עד היום. לחיצה על שורה פותחת ניתוח של הסניף.
          </p>
        </div>
        {hasFilter && (
          <button
            type="button"
            onClick={() => {
              setNameFilter("");
              setMinFilters({});
            }}
            className="flex items-center gap-1 text-xs font-bold text-teal hover:underline"
          >
            <X className="h-3 w-3" />
            נקה סינון ({visible.length} מתוך {rows.length})
          </button>
        )}
      </div>

      <div className="max-h-[70vh] overflow-auto rounded border" style={{ borderColor: GRID }}>
        <table className="w-full min-w-[1100px] border-collapse text-[12.5px]" style={{ borderColor: GRID }}>
          <thead className="sticky top-0 z-20">
            <tr style={{ background: "#e9eef4" }}>
              <th className={`${cell} sticky right-0 z-30 text-right`} style={{ borderColor: GRID, background: "#e9eef4" }}>
                <button type="button" onClick={() => toggleSort("name")} className="flex items-center gap-1 font-extrabold">
                  סניף <SortIcon k="name" />
                </button>
              </th>
              {COLUMNS.map((c) => (
                <th key={c.key} className={`${cell} text-right`} style={{ borderColor: GRID }}>
                  <button type="button" onClick={() => toggleSort(c.key)} className="flex items-center gap-1 font-extrabold">
                    {c.label} <SortIcon k={c.key} />
                  </button>
                </th>
              ))}
            </tr>
            <tr style={{ background: "#f6f8fb" }}>
              <th className="sticky right-0 z-30 border p-0.5" style={{ borderColor: GRID, background: "#f6f8fb" }}>
                <input
                  value={nameFilter}
                  onChange={(e) => setNameFilter(e.target.value)}
                  placeholder="חיפוש…"
                  className="w-full rounded-sm border border-transparent bg-white px-1.5 py-0.5 text-xs font-normal"
                />
              </th>
              {COLUMNS.map((c) => (
                <th key={c.key} className="border p-0.5" style={{ borderColor: GRID }}>
                  <input
                    value={minFilters[c.key] ?? ""}
                    onChange={(e) => setMinFilters((m) => ({ ...m, [c.key]: e.target.value }))}
                    inputMode="decimal"
                    placeholder="מינימום"
                    className="w-full min-w-0 rounded-sm border border-transparent bg-white px-1.5 py-0.5 text-xs font-normal"
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((r, i) => {
              const zebra = i % 2 === 1 ? "#fafbfd" : "#ffffff";
              const isOpen = open === r.id;
              const bad = occBad(r.occupancy);
              const metTarget = r.target !== null && r.occupancy !== null && r.occupancy >= r.target;
              return (
                <Fragment key={r.id}>
                  <tr
                    onClick={() => setOpen(isOpen ? null : r.id)}
                    className="cursor-pointer hover:!bg-[#eef6f5]"
                    style={{ background: isOpen ? "#eef6f5" : zebra }}
                  >
                    <td
                      className={`${cell} sticky right-0 z-10 font-bold text-ink`}
                      style={{ borderColor: GRID, background: isOpen ? "#eef6f5" : zebra }}
                    >
                      <span className="flex items-center gap-1">
                        <ChevronLeft className={`h-3.5 w-3.5 text-muted transition ${isOpen ? "-rotate-90" : ""}`} />
                        {r.name}
                      </span>
                    </td>
                    <td
                      className={`${cell} font-bold`}
                      style={{ borderColor: GRID, background: bad ? RED_BG : undefined, color: bad ? RED : r.occupancy === null ? undefined : GREEN }}
                    >
                      {percent(r.occupancy)}
                    </td>
                    <td
                      className={cell}
                      style={{ borderColor: GRID, color: r.target === null ? undefined : metTarget ? GREEN : RED }}
                      title={r.target === null ? "אין חודש קודם להתבסס עליו" : "התפוסה בחודש הקודם + 5 נק׳, עד 55%"}
                    >
                      {percent0(r.target)}
                    </td>
                    <td className={cell} style={{ borderColor: GRID }}>{money(r.revenue)}</td>
                    <td className={cell} style={{ borderColor: GRID, color: r.netProfit < 0 ? RED : undefined }}>{money(r.netProfit)}</td>
                    <td className={cell} style={{ borderColor: GRID, color: r.myProfit < 0 ? RED : undefined }}>{money(r.myProfit)}</td>
                    <td className={`${cell} font-bold`} style={{ borderColor: GRID, color: (r.netPerComputer ?? 0) < 0 ? RED : undefined }}>{money(r.netPerComputer)}</td>
                    <td className={cell} style={{ borderColor: GRID, color: (r.myPerComputer ?? 0) < 0 ? RED : undefined }}>{money(r.myPerComputer)}</td>
                    <td className={cell} style={{ borderColor: GRID, background: r.adOver ? RED_BG : undefined, color: r.adOver ? RED : undefined, fontWeight: r.adOver ? 700 : undefined }}>
                      <AdCell r={r} />
                    </td>
                    <td className={cell} style={{ borderColor: GRID }}>{nf.format(r.renters)}</td>
                    <td className={cell} style={{ borderColor: GRID }}>{num1(r.avgDays)}</td>
                  </tr>
                  {isOpen && (
                    <tr>
                      <td colSpan={COLUMNS.length + 1} className="border p-0" style={{ borderColor: GRID }}>
                        <Analysis row={r} tab={tab} setTab={setTab} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
            {visible.length === 0 && (
              <tr>
                <td colSpan={COLUMNS.length + 1} className="py-4 text-center text-xs text-muted">
                  אין סניפים שמתאימים לסינון
                </td>
              </tr>
            )}
          </tbody>
          {visible.length > 0 && (
            <tfoot className="sticky bottom-0 z-20">
              <tr style={{ background: "#e9eef4" }} className="font-extrabold">
                <td className={`${cell} sticky right-0 z-30`} style={{ borderColor: GRID, background: "#e9eef4" }}>
                  סה״כ ({visible.length})
                </td>
                <td className={cell} style={{ borderColor: GRID, color: occBad(total.occupancy) ? RED : GREEN }}>{percent(total.occupancy)}</td>
                <td className={cell} style={{ borderColor: GRID }}>יעד {Math.round(OCCUPANCY_TARGET * 100)}%</td>
                <td className={cell} style={{ borderColor: GRID }}>{money(total.revenue)}</td>
                <td className={cell} style={{ borderColor: GRID }}>{money(total.netProfit)}</td>
                <td className={cell} style={{ borderColor: GRID }}>{money(total.myProfit)}</td>
                <td className={cell} style={{ borderColor: GRID }}>{money(total.netPerComputer)}</td>
                <td className={cell} style={{ borderColor: GRID }}>{money(total.myPerComputer)}</td>
                <td className={cell} style={{ borderColor: GRID, color: total.adOver ? RED : undefined }}>
                  {money(total.adSpend)} / {money(total.adBudget)}
                </td>
                <td className={cell} style={{ borderColor: GRID }}>{nf.format(total.renters)}</td>
                <td className={cell} style={{ borderColor: GRID }}>{num1(total.avgDays)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      <p className="mt-2 text-[11px] text-muted">
        יעד תפוסה לחודש ({monthLabel(month)}) = התפוסה בחודש שלפניו + {Math.round(OCCUPANCY_MONTHLY_STEP * 100)} נק׳, עד{" "}
        {Math.round(OCCUPANCY_TARGET * 100)}%. תקציב פרסום: {AD_BUDGET_PER_COMPUTER} ₪ למחשב בחודש; בשני החודשים הראשונים של סניף — באישור המזכירה.
      </p>
    </section>
  );
}

/** תא הפרסום: הוצאה, תקציב, וסימון חודשי הפעלה ראשונים (באישור) או חריגה. */
function AdCell({ r }: { r: BranchReportRow }) {
  if (r.adSpend === 0 && r.adBudget === 0) return <>—</>;
  const approvalOnly = r.adBudget === 0 && r.adApprovalSpend > 0;
  return (
    <span title={r.adOver ? "חריגה מתקציב הפרסום" : undefined}>
      {money(r.adSpend)}
      {approvalOnly ? <span className="text-muted"> (באישור מזכירה)</span> : <span className="text-muted"> / {money(r.adBudget)}</span>}
      {r.adOver && " ⚠"}
    </span>
  );
}

/* ───────────────────────── ניתוח סניף ───────────────────────── */

function Analysis({ row, tab, setTab }: { row: BranchReportRow; tab: TabKey; setTab: (t: TabKey) => void }) {
  const h = row.history;
  const newestFirst = [...h].reverse();
  const th = "border px-2 py-1 text-right font-extrabold";
  const td = "border px-2 py-1 whitespace-nowrap tabular-nums";
  const lastFull = [...h].reverse().find((m) => !m.partial) ?? h[h.length - 1];

  return (
    <div className="bg-[#f9fbfc] p-3" onClick={(e) => e.stopPropagation()}>
      <div className="mb-2 flex flex-wrap items-center gap-1">
        <span className="ml-2 text-[13px] font-extrabold text-ink">{row.name} — ניתוח לפי חודשים</span>
        {TABS.map((t) => (
          <button key={t.key} type="button" onClick={() => setTab(t.key)} className={tab === t.key ? "pill-active" : "pill-inactive"}>
            {t.label}
          </button>
        ))}
      </div>

      {h.length === 0 ? (
        <p className="py-3 text-center text-xs text-muted">אין עדיין נתונים לסניף</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[12.5px]" style={{ borderColor: GRID }}>
              <thead>
                <tr style={{ background: "#e9eef4" }}>
                  <th className={th} style={{ borderColor: GRID }}>חודש</th>
                  {tab === "occupancy" && (
                    <>
                      <th className={th} style={{ borderColor: GRID }}>תפוסה</th>
                      <th className={th} style={{ borderColor: GRID }}>יעד אישי</th>
                      <th className={th} style={{ borderColor: GRID }}>ימי השכרה / זמינות</th>
                      <th className={th} style={{ borderColor: GRID }}>עמד ביעד</th>
                    </>
                  )}
                  {tab === "revenue" && (
                    <>
                      <th className={th} style={{ borderColor: GRID }}>מחזור</th>
                      <th className={th} style={{ borderColor: GRID }}>מחזור למחשב</th>
                    </>
                  )}
                  {tab === "profit" && (
                    <>
                      <th className={th} style={{ borderColor: GRID }}>רווח נטו</th>
                      <th className={th} style={{ borderColor: GRID }}>שלי</th>
                      <th className={th} style={{ borderColor: GRID }}>נטו למחשב</th>
                      <th className={th} style={{ borderColor: GRID }}>שלי למחשב</th>
                    </>
                  )}
                  {tab === "ads" && (
                    <>
                      <th className={th} style={{ borderColor: GRID }}>הוצאת פרסום</th>
                      <th className={th} style={{ borderColor: GRID }}>תקרה</th>
                      <th className={th} style={{ borderColor: GRID }}>מצב</th>
                    </>
                  )}
                  {tab === "renters" && (
                    <>
                      <th className={th} style={{ borderColor: GRID }}>שוכרים</th>
                      <th className={th} style={{ borderColor: GRID }}>השכרות</th>
                      <th className={th} style={{ borderColor: GRID }}>ממוצע ימים</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {newestFirst.map((m) => (
                  <MonthRow key={m.month} m={m} tab={tab} td={td} />
                ))}
              </tbody>
            </table>
            <p className="mt-1 text-[11px] text-muted">החודש הנוכחי נספר רק עד היום.</p>
          </div>

          <div className="flex flex-col gap-2">
            {tab === "occupancy" && lastFull && (
              <p className="rounded bg-white px-2 py-1.5 text-[12px] text-ink" style={{ border: `1px solid ${GRID}` }}>
                {lastFull.occupancy === null ? (
                  "אין עדיין תפוסה לחישוב."
                ) : lastFull.occupancy >= OCCUPANCY_TARGET ? (
                  <>התפוסה האחרונה ({percent(lastFull.occupancy)}) כבר ביעד הראשי של {Math.round(OCCUPANCY_TARGET * 100)}%.</>
                ) : (
                  <>
                    הפער ליעד הראשי: {((OCCUPANCY_TARGET - lastFull.occupancy) * 100).toFixed(1)} נק׳ — בקצב של{" "}
                    {Math.round(OCCUPANCY_MONTHLY_STEP * 100)} נק׳ בחודש זה בערך {row.monthsToGoal} חודשים.
                  </>
                )}
              </p>
            )}
            <ChartFor tab={tab} history={h} />
          </div>
        </div>
      )}
    </div>
  );
}

function ChartFor({ tab, history }: { tab: TabKey; history: BranchMonthRow[] }) {
  const pts = history.map((m) => ({ ...m, label: m.month.slice(5) + "/" + m.month.slice(2, 4) }));
  if (pts.length < 2) return <p className="py-6 text-center text-xs text-muted">גרף מופיע מחודשיים ומעלה</p>;
  if (tab === "occupancy")
    return <TrendChart points={pts} pick={(m) => (m.occupancy === null ? null : m.occupancy * 100)} format={(n) => `${n.toFixed(0)}%`} color="#0f766e" />;
  if (tab === "revenue") return <TrendChart points={pts} pick={(m) => m.revenue} format={(n) => money(n)} color="#2563eb" />;
  if (tab === "profit") return <TrendChart points={pts} pick={(m) => m.netProfit} format={(n) => money(n)} color="#16a34a" />;
  if (tab === "ads") return <TrendChart points={pts} pick={(m) => m.adSpend} format={(n) => money(n)} color="#d97706" />;
  return <TrendChart points={pts} pick={(m) => m.renters} format={(n) => String(Math.round(n))} color="#7c3aed" />;
}

function MonthRow({ m, tab, td }: { m: BranchMonthRow; tab: TabKey; td: string }) {
  const bd = { borderColor: GRID };
  const label = (
    <td className={td} style={bd}>
      {monthLabel(m.month)}
      {m.partial && <span className="text-muted"> (עד היום)</span>}
    </td>
  );
  if (tab === "occupancy") {
    const bad = m.occupancy !== null && m.occupancy < OCCUPANCY_TARGET;
    const met = m.target !== null && m.occupancy !== null ? m.occupancy >= m.target : null;
    return (
      <tr>
        {label}
        <td className={td} style={{ ...bd, background: bad ? RED_BG : undefined, color: bad ? RED : GREEN, fontWeight: 700 }}>{percent(m.occupancy)}</td>
        <td className={td} style={bd}>{percent0(m.target)}</td>
        <td className={td} style={bd}>{nf.format(m.rentedDays)} / {nf.format(Math.round(m.availableDays))}</td>
        <td className={td} style={{ ...bd, color: met === null ? undefined : met ? GREEN : RED, fontWeight: 700 }}>{met === null ? "—" : met ? "✓" : "✗"}</td>
      </tr>
    );
  }
  if (tab === "revenue")
    return (
      <tr>
        {label}
        <td className={td} style={bd}>{money(m.revenue)}</td>
        <td className={td} style={bd}>{money(m.computerMonths > 0 ? m.revenue / m.computerMonths : null)}</td>
      </tr>
    );
  if (tab === "profit")
    return (
      <tr>
        {label}
        <td className={td} style={{ ...bd, color: m.netProfit < 0 ? RED : undefined }}>{money(m.netProfit)}</td>
        <td className={td} style={{ ...bd, color: m.myProfit < 0 ? RED : undefined }}>{money(m.myProfit)}</td>
        <td className={td} style={{ ...bd, color: (m.netPerComputer ?? 0) < 0 ? RED : undefined }}>{money(m.netPerComputer)}</td>
        <td className={td} style={{ ...bd, color: (m.myPerComputer ?? 0) < 0 ? RED : undefined }}>{money(m.myPerComputer)}</td>
      </tr>
    );
  if (tab === "ads") {
    const approval = m.adBudget === 0 && m.adApprovalSpend > 0;
    return (
      <tr>
        {label}
        <td className={td} style={{ ...bd, background: m.adOver ? RED_BG : undefined, color: m.adOver ? RED : undefined, fontWeight: m.adOver ? 700 : undefined }}>{money(m.adSpend)}</td>
        <td className={td} style={bd}>{approval ? "—" : money(m.adBudget)}</td>
        <td className={td} style={{ ...bd, color: m.adOver ? RED : undefined }}>
          {m.adSpend === 0 ? "—" : approval ? "באישור המזכירה" : m.adOver ? `חריגה של ${money(m.adSpend - m.adBudget)}` : "בתקציב"}
        </td>
      </tr>
    );
  }
  return (
    <tr>
      {label}
      <td className={td} style={bd}>{nf.format(m.renters)}</td>
      <td className={td} style={bd}>{nf.format(m.rentals)}</td>
      <td className={td} style={bd}>{num1(m.avgDays)}</td>
    </tr>
  );
}
