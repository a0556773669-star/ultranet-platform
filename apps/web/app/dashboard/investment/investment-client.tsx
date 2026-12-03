"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Mail, Pencil, Plus, Repeat, Trash2, PiggyBank } from "lucide-react";
import type { InvestmentEntry, InvestmentEntryKind, InvestmentRecurringExpense } from "@ultranet/shared-types";
import { Modal } from "@/components/modal";
import { useToast } from "@/lib/toast";
import {
  EXPENSE_CATEGORIES,
  INVESTMENT_TERMS,
  KIND_LABELS,
  type InvestmentSummary,
} from "@/lib/investment";
import {
  deleteInvestmentEntryAction,
  deleteInvestmentRecurringAction,
  saveInvestmentEntryAction,
  saveInvestmentRecurringAction,
  sendInvestmentReportAction,
} from "./actions";

function money(n: number) {
  return `${Math.round(n).toLocaleString("he-IL")} ₪`;
}

function dmy(date: string) {
  const [y, m, d] = date.split("-");
  return `${d}.${m}.${y}`;
}

const FIELD = "w-full rounded-lg border border-card-border bg-[#f4f6f9] px-3 py-2 text-sm focus:border-teal focus:bg-white focus:outline-none";
const LABEL = "mb-1 block text-xs font-semibold text-muted";
const TH = "px-3 py-2 text-right text-[11px] font-bold uppercase tracking-wide text-muted whitespace-nowrap";
const TD = "px-3 py-2 text-[13px]";

const KIND_TONE: Record<InvestmentEntryKind, string> = {
  deposit: "bg-teal-bg text-teal-dark",
  expense: "bg-red-50 text-red-700",
  income: "bg-green-50 text-green-700",
  profit_payout: "bg-amber-50 text-amber-800",
  principal_return: "bg-slate-100 text-slate-700",
};

function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "bad" | "good" }) {
  return (
    <div className="rounded-card border border-card-border bg-white p-3 shadow-card">
      <div className="text-[11px] font-bold text-muted">{label}</div>
      <div
        className={`mt-0.5 text-xl font-black tabular-nums ${tone === "bad" ? "text-red-600" : tone === "good" ? "text-green-700" : "text-ink"}`}
      >
        {value}
      </div>
      {hint && <div className="mt-0.5 text-[11px] text-muted">{hint}</div>}
    </div>
  );
}

/** `recurring` = הוצאה חודשית קבועה (נשמרת כהגדרה אחת, לא כשורה) */
type DraftKind = InvestmentEntryKind | "recurring";

const DRAFT_KIND_LABELS: Record<DraftKind, string> = { ...KIND_LABELS, recurring: "הוצאה חודשית קבועה" };

type Draft = {
  id?: string;
  kind: DraftKind;
  date: string;
  endDate: string;
  amount: string;
  description: string;
  category: string;
  expenseType: "capital" | "operating";
  purpose: "entry_fee" | "costs";
  note: string;
  /** מול ההנה"ח הראשית: none = כבר רשום שם, create = לרשום עכשיו, link = להוצאה חוזרת קיימת בראשי */
  mainMode: "none" | "create" | "link";
  mainLinkId: string;
  /** יש כבר מסמך בראשי שנוצר מהשורה הזו — עריכה מעדכנת אותו */
  mainCreated: boolean;
};

function mainPayload(d: Draft): { mode: "none" | "create" | "link"; linkId?: string } {
  return d.mainMode === "link" ? { mode: "link", linkId: d.mainLinkId } : { mode: d.mainMode };
}

function blank(kind: DraftKind, today: string, purpose: Draft["purpose"] = "entry_fee"): Draft {
  return { kind, date: today, endDate: "", amount: "", description: "", category: EXPENSE_CATEGORIES[0], expenseType: "capital", purpose, note: "", mainMode: "none", mainLinkId: "", mainCreated: false };
}

export function InvestmentClient({
  entries,
  recurring,
  mainRecurring,
  summary: s,
  isOwner,
  today,
  lastReport,
  mailer,
}: {
  entries: InvestmentEntry[];
  recurring: InvestmentRecurringExpense[];
  mainRecurring: { id: string; name: string }[];
  summary: InvestmentSummary;
  isOwner: boolean;
  today: string;
  lastReport: { sentAt: string; to: string } | null;
  mailer: { error: string | null; sandbox: boolean };
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [filter, setFilter] = useState<InvestmentEntryKind | "all">("all");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const { showSuccess, showError, toastNode } = useToast();

  const shown = filter === "all" ? entries : entries.filter((e) => e.kind === filter);

  function save() {
    if (!draft) return;
    startTransition(async () => {
      const r =
        draft.kind === "recurring"
          ? await saveInvestmentRecurringAction({
              id: draft.id,
              name: draft.description,
              amount: Number(draft.amount),
              startDate: draft.date,
              endDate: draft.endDate,
              category: draft.category,
              expenseType: draft.expenseType,
              note: draft.note,
              main: mainPayload(draft),
            })
          : await saveInvestmentEntryAction({
        id: draft.id,
        kind: draft.kind,
        date: draft.date,
        amount: Number(draft.amount),
        description: draft.description,
        category: draft.category,
        expenseType: draft.expenseType,
        purpose: draft.purpose,
        note: draft.note,
        main: draft.kind === "expense" ? mainPayload(draft) : undefined,
      });
      if (r.ok) {
        showSuccess(r.message);
        setDraft(null);
        router.refresh();
      } else showError(r.message);
    });
  }

  function remove(e: InvestmentEntry) {
    if (!window.confirm(`למחוק את "${e.description}" (${money(e.amount)}, ${dmy(e.date)})?${e.mainSync?.mode === "created" ? " גם השורה שנוצרה בהנה\"ח הראשית תימחק." : ""}`)) return;
    startTransition(async () => {
      const r = await deleteInvestmentEntryAction(e.id);
      if (r.ok) {
        showSuccess(r.message);
        router.refresh();
      } else showError(r.message);
    });
  }

  function removeRecurring(r: InvestmentRecurringExpense) {
    if (!window.confirm(`למחוק את ההוצאה הקבועה "${r.name}"? כל החודשים שנצברו ממנה יוסרו מהספר. כדי לעצור רק מכאן והלאה — הגדר תאריך סיום במקום.${r.mainSync?.mode === "created" ? " גם ההוצאה הקבועה שנוצרה בהנה\"ח הראשית תימחק." : ""}`)) return;
    startTransition(async () => {
      const res = await deleteInvestmentRecurringAction(r.id);
      if (res.ok) {
        showSuccess(res.message);
        router.refresh();
      } else showError(res.message);
    });
  }

  function sendReport(target: "investor" | "me") {
    if (target === "investor" && !window.confirm("לשלוח ליצחק ברון דוח מפורט עם כל ההעברות, ההוצאות וההכנסות עד היום?")) return;
    startTransition(async () => {
      const res = await sendInvestmentReportAction(target);
      if (res.ok) {
        showSuccess(res.message);
        router.refresh();
      } else showError(res.message);
    });
  }

  const monthlyRecurring = recurring
    .filter((r) => !r.endDate || r.endDate >= today)
    .reduce((sum, r) => sum + r.amount, 0);

  return (
    <>
      {toastNode}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="הושקע עד היום" value={money(s.deposited)} hint={`מתוך תקרה ${money(INVESTMENT_TERMS.cap)} · נשאר ${money(s.capRemaining)}`} />
        <Stat label="הוצאות הפרויקט" value={money(s.expensesTotal)} hint={`הקמה ופיתוח ${money(s.capitalExpenses)} · שוטפות ${money(s.operatingExpenses)}`} />
        <Stat label="סה&quot;כ להעביר היום" value={money(s.totalDue)} tone={s.totalDue > 0 ? "bad" : "good"} hint="דמי כניסה שנשארו + עלויות שעוד לא כוסו" />
        <Stat label="הכנסות הפרויקט" value={money(s.incomeTotal)} hint={`רווח נקי מצטבר ${money(s.netProfit)}`} tone={s.netProfit < 0 ? "bad" : undefined} />
        <Stat label="חלק המשקיע ברווחים (25%)" value={money(s.investorShareAccrued)} hint={`שולם ${money(s.investorPaid)}`} />
        <Stat label="ממתין לתשלום למשקיע" value={money(s.investorOwed)} tone={s.investorOwed > 0 ? "bad" : undefined} hint="חלק שנצבר פחות מה ששולם" />
        <Stat label="תשואה שנתית (מחושב)" value={`${s.annualizedReturnPct.toLocaleString("he-IL")}%`} hint={`יעד קבוע ${INVESTMENT_TERMS.floorRate * 100}%–${INVESTMENT_TERMS.ceilingRate * 100}% בפירעון`} />
        <Stat label="חסר ליעד 9% / 13%" value={`${money(s.shortfallToFloor)} / ${money(s.shortfallToCeiling)}`} hint="השלמה בפירעון לפי סעיף 5 (מחושב, לא התחייבות)" />
      </div>

      <section className="rounded-card border border-card-border bg-white p-4 shadow-card">
        <h2 className="mb-2 text-sm font-extrabold text-ink">כמה צריך להעביר היום</h2>
        <ul className="flex flex-col gap-1.5 text-[13px]">
          <li className="flex flex-wrap justify-between gap-2">
            <span className="text-muted">דמי כניסה — שולמו {money(s.entryFeePaid)} מתוך {money(s.entryFeeTotal)}</span>
            <span className="font-bold tabular-nums">{s.entryFeeRemaining > 0 ? `נשאר ${money(s.entryFeeRemaining)}` : "שולם במלואו"}</span>
          </li>
          <li className="flex flex-wrap justify-between gap-2">
            <span className="text-muted">עלות פיתוח והוצאות — סה&quot;כ {money(s.costsTotal)}, שולם {money(s.costsPaid)}</span>
            <span className="font-bold tabular-nums">
              {s.costsRemaining > 0 ? `נשאר ${money(s.costsRemaining)}` : s.costsCredit > 0 ? `עודף ${money(s.costsCredit)}` : "מכוסה"}
            </span>
          </li>
          <li className="mt-1 flex flex-wrap justify-between gap-2 border-t border-card-border pt-2 text-[14px]">
            <span className="font-extrabold text-ink">סה&quot;כ להעברה</span>
            <span className={`font-black tabular-nums ${s.totalDue > 0 ? "text-red-600" : "text-green-700"}`}>{money(s.totalDue)}</span>
          </li>
        </ul>
      </section>

      <div className="rounded-card border border-card-border bg-white p-3 shadow-card">
        <div className="flex items-center justify-between text-[12px] font-bold text-muted">
          <span>ניצול התקרה</span>
          <span>{money(s.deposited)} / {money(INVESTMENT_TERMS.cap)}</span>
        </div>
        <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[#eef1f5]">
          <div className="h-full rounded-full bg-teal" style={{ width: `${s.capUsedPct}%` }} />
        </div>
      </div>

      {isOwner && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setDraft(blank("deposit", today, s.entryFeeRemaining > 0 ? "entry_fee" : "costs"))} className="flex items-center gap-1.5 rounded-lg bg-teal px-3 py-2 text-sm font-bold text-white hover:opacity-90">
            <Plus className="h-4 w-4" /> הוספת פעילות
          </button>
        </div>
      )}

      <section className="rounded-card border border-card-border bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-card-border px-4 py-3">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
            <PiggyBank className="h-4 w-4" /> ספר תנועות ({shown.length})
          </h2>
          <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="rounded-lg border border-card-border bg-white px-2 py-1 text-xs">
            <option value="all">כל התנועות</option>
            {(Object.keys(KIND_LABELS) as InvestmentEntryKind[]).map((k) => (
              <option key={k} value={k}>{KIND_LABELS[k]}</option>
            ))}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-card-border">
                <th className={TH}>תאריך</th>
                <th className={TH}>סוג</th>
                <th className={TH}>תיאור</th>
                <th className={TH}>קטגוריה</th>
                <th className={TH}>סכום</th>
                {isOwner && <th className={TH} />}
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-sm text-muted">עוד אין תנועות. {isOwner ? "הוסף העברה או הוצאה ראשונה." : ""}</td>
                </tr>
              )}
              {shown.map((e) => (
                <tr key={e.id} className="border-b border-card-border/60 last:border-0">
                  <td className={`${TD} whitespace-nowrap tabular-nums`}>{dmy(e.date)}</td>
                  <td className={TD}>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${KIND_TONE[e.kind]}`}>{KIND_LABELS[e.kind]}</span>
                  </td>
                  <td className={TD}>
                    {e.description}
                    {e.mainSync && (
                      <span className="mr-1.5 rounded-full bg-teal-bg px-2 py-0.5 text-[10px] font-bold text-teal-dark">בראשי</span>
                    )}
                    {e.source === "recurring" && (
                      <span className="mr-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">חודשית קבועה</span>
                    )}
                    {e.note && <div className="text-[11px] text-muted">{e.note}</div>}
                  </td>
                  <td className={`${TD} text-muted`}>
                    {e.kind === "expense"
                      ? `${e.category ?? "אחר"} · ${e.expenseType === "operating" ? "שוטפת" : "הקמה/פיתוח"}`
                      : e.kind === "deposit" && e.purpose
                        ? e.purpose === "entry_fee" ? "דמי כניסה" : "עלויות פיתוח והוצאות"
                        : ""}
                  </td>
                  <td className={`${TD} whitespace-nowrap font-bold tabular-nums`}>{money(e.amount)}</td>
                  {isOwner && e.source === "recurring" && <td className={`${TD} text-[11px] text-muted`}>נערך מ&quot;הוצאות חודשיות&quot;</td>}
                  {isOwner && e.source !== "recurring" && (
                    <td className={`${TD} whitespace-nowrap`}>
                      <button
                        type="button"
                        aria-label="עריכה"
                        className="ml-2 text-muted hover:text-ink"
                        onClick={() =>
                          setDraft({
                            id: e.id,
                            kind: e.kind,
                            date: e.date,
                            endDate: "",
                            amount: String(e.amount),
                            description: e.description,
                            category: e.category ?? EXPENSE_CATEGORIES[0],
                            expenseType: e.expenseType ?? "capital",
                            purpose: e.purpose ?? "entry_fee",
                            note: e.note ?? "",
                            mainMode: "none",
                            mainLinkId: e.mainSync?.mode === "linked" ? e.mainSync.id : "",
                            mainCreated: e.mainSync?.mode === "created",
                          })
                        }
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button type="button" aria-label="מחיקה" className="text-muted hover:text-red-600" onClick={() => remove(e)}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-card border border-card-border bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-card-border px-4 py-3">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
            <Repeat className="h-4 w-4" /> הוצאות חודשיות קבועות
          </h2>
          <span className="text-[12px] text-muted">סה&quot;כ לחודש: <b className="text-ink">{money(monthlyRecurring)}</b></span>
        </div>
        {recurring.length === 0 ? (
          <p className="px-4 py-5 text-center text-sm text-muted">
            אין הוצאות קבועות. {isOwner ? 'הוסף דרך "הוספת פעילות" ← "הוצאה חודשית קבועה" — נרשמת פעם אחת ונצברת כל חודש.' : ""}
          </p>
        ) : (
          <ul className="divide-y divide-card-border/60">
            {recurring.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[13px]">
                <div>
                  <span className="font-bold text-ink">{r.name}</span>
                  {r.mainSync && (
                    <span className="mr-1.5 rounded-full bg-teal-bg px-2 py-0.5 text-[10px] font-bold text-teal-dark">
                      {r.mainSync.mode === "linked" ? "מקושר לראשי" : "בראשי"}
                    </span>
                  )}
                  <span className="mr-2 text-muted">
                    {r.category ?? "אחר"} · {r.expenseType === "operating" ? "שוטפת" : "הקמה/פיתוח"} · מ-{dmy(r.startDate)}
                    {r.endDate ? ` עד ${dmy(r.endDate)}` : ""}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold tabular-nums">{money(r.amount)} לחודש</span>
                  {isOwner && (
                    <>
                      <button
                        type="button"
                        aria-label="עריכה"
                        className="text-muted hover:text-ink"
                        onClick={() =>
                          setDraft({
                            id: r.id,
                            kind: "recurring",
                            date: r.startDate,
                            endDate: r.endDate ?? "",
                            amount: String(r.amount),
                            description: r.name,
                            category: r.category ?? EXPENSE_CATEGORIES[0],
                            expenseType: r.expenseType ?? "capital",
                            purpose: "entry_fee",
                            note: r.note ?? "",
                            mainMode: "none",
                            mainLinkId: r.mainSync?.mode === "linked" ? r.mainSync.id : "",
                            mainCreated: r.mainSync?.mode === "created",
                          })
                        }
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button type="button" aria-label="מחיקה" className="text-muted hover:text-red-600" onClick={() => removeRecurring(r)}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {isOwner && (
        <section className="flex flex-col gap-2 rounded-card border border-card-border bg-white p-4 shadow-card">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
            <Mail className="h-4 w-4" /> דוח ליצחק ברון
          </h2>
          <p className="text-[12.5px] text-muted">
            דוח מפורט במייל: כל ההעברות, ההוצאות (כולל הקבועות), ההכנסות, התשלומים וההתחשבנות החודשית — הכול עד היום.
            {lastReport && ` נשלח לאחרונה ב-${new Date(lastReport.sentAt).toLocaleString("he-IL")} אל ${lastReport.to}.`}
          </p>
          {mailer.error && <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[12px] text-amber-900">{mailer.error}</p>}
          {!mailer.error && mailer.sandbox && (
            <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[12px] text-amber-900">
              שליחת המיילים עדיין במצב בדיקה (לא הוגדר REPORT_FROM_EMAIL), ולכן המייל יגיע רק לכתובת שאיתה נפתח חשבון Resend — לא ליצחק.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={isPending} onClick={() => sendReport("investor")} className="rounded-lg bg-teal px-4 py-2 text-sm font-bold text-white disabled:opacity-60">
              לחץ כאן לשליחת דוח
            </button>
            <button type="button" disabled={isPending} onClick={() => sendReport("me")} className="rounded-lg border border-card-border bg-white px-3 py-2 text-sm font-bold text-ink hover:bg-[#f4f6f9] disabled:opacity-60">
              שליחה אליי לבדיקה
            </button>
          </div>
        </section>
      )}

      <section className="rounded-card border border-card-border bg-white shadow-card">
        <h2 className="border-b border-card-border px-4 py-3 text-sm font-extrabold text-ink">התחשבנות חודשית</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-card-border">
                <th className={TH}>חודש</th>
                <th className={TH}>הכנסות</th>
                <th className={TH}>הוצאות שוטפות</th>
                <th className={TH}>רווח נקי</th>
                <th className={TH}>למשקיע 25%</th>
                <th className={TH}>ליזם 75%</th>
                <th className={TH}>שולם למשקיע</th>
                <th className={TH}>הוצאות הקמה</th>
              </tr>
            </thead>
            <tbody>
              {s.months.map((m) => (
                <tr key={m.month} className="border-b border-card-border/60 last:border-0">
                  <td className={`${TD} tabular-nums`}>{m.month.split("-").reverse().join(".")}</td>
                  <td className={`${TD} tabular-nums`}>{money(m.income)}</td>
                  <td className={`${TD} tabular-nums`}>{money(m.operatingExpenses)}</td>
                  <td className={`${TD} font-bold tabular-nums ${m.net < 0 ? "text-red-600" : ""}`}>{money(m.net)}</td>
                  <td className={`${TD} tabular-nums`}>{money(m.investorShare)}</td>
                  <td className={`${TD} tabular-nums`}>{money(m.founderShare)}</td>
                  <td className={`${TD} tabular-nums`}>{money(m.payouts)}</td>
                  <td className={`${TD} tabular-nums text-muted`}>{money(m.capitalExpenses)}</td>
                </tr>
              ))}
              {s.months.length === 0 && (
                <tr><td colSpan={8} className="px-3 py-6 text-center text-sm text-muted">אין עדיין חודשים.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {s.expensesByCategory.length > 0 && (
        <section className="rounded-card border border-card-border bg-white p-4 shadow-card">
          <h2 className="mb-2 text-sm font-extrabold text-ink">הוצאות לפי קטגוריה</h2>
          <ul className="flex flex-col gap-1 text-[13px]">
            {s.expensesByCategory.map((c) => (
              <li key={c.category} className="flex justify-between">
                <span className="text-muted">{c.category}</span>
                <span className="font-bold tabular-nums">{money(c.amount)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-card border border-card-border bg-[#f9fafb] p-4 text-[12.5px] leading-relaxed text-muted">
        <h2 className="mb-1 text-sm font-extrabold text-ink">עיקרי ההסכם</h2>
        <ul className="list-disc pr-5">
          <li>תקרת השקעה {money(INVESTMENT_TERMS.cap)}: {money(INVESTMENT_TERMS.initial)} בחתימה, היתרה לפי צורכי הפיתוח.</li>
          <li>רווח נקי חודשי (הכנסות פחות הוצאות תפעוליות): 75% ליזם, 25% למשקיע.</li>
          <li>בפירעון: ריבית קבועה 9% לשנה על הקרן, עם השלמה עד 13% ללא כפל; החזר קרן מלא בכל מקרה.</li>
          <li>תקופת התקשרות ראשונה 24 חודשים; יציאה בהודעה של 90 יום. היזם מוסר דוח עד ה-5 בחודש והמשקיע מעביר עד ה-9.</li>
          <li>מספרי הריבית והחלוקה כאן הם חישוב מידע לפי הנחות מפורטות ב-SPEC, ולא תחליף לקריאת ההסכם.</li>
        </ul>
      </section>

      {draft && (
        <Modal title={draft.id ? `עריכת ${DRAFT_KIND_LABELS[draft.kind]}` : "הוספת פעילות"} onClose={() => setDraft(null)}>
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <label>
                <span className={LABEL}>{draft.kind === "recurring" ? "מתחיל בתאריך" : "תאריך"}</span>
                <input type="date" className={FIELD} value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
              </label>
              <label>
                <span className={LABEL}>{draft.kind === "recurring" ? "סכום לחודש ב-₪" : "סכום ב-₪"}</span>
                <input type="number" min={0} step="0.01" className={FIELD} value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value })} />
              </label>
            </div>
            <label>
              <span className={LABEL}>סוג</span>
              <select
                className={FIELD}
                value={draft.kind}
                disabled={Boolean(draft.id)}
                onChange={(e) => setDraft({ ...draft, kind: e.target.value as DraftKind })}
              >
                {(Object.keys(DRAFT_KIND_LABELS) as DraftKind[]).map((k) => (
                  <option key={k} value={k}>{DRAFT_KIND_LABELS[k]}</option>
                ))}
              </select>
            </label>
            <label>
              <span className={LABEL}>{draft.kind === "recurring" ? "שם ההוצאה" : "תיאור"}</span>
              <input className={FIELD} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="למשל: העברה ראשונה בחתימה / משכורת מפתחת נובמבר" />
            </label>
            {(draft.kind === "expense" || draft.kind === "recurring") && (
              <div className="grid grid-cols-2 gap-3">
                <label>
                  <span className={LABEL}>קטגוריה</span>
                  <select className={FIELD} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className={LABEL}>סוג הוצאה</span>
                  <select className={FIELD} value={draft.expenseType} onChange={(e) => setDraft({ ...draft, expenseType: e.target.value as Draft["expenseType"] })}>
                    <option value="capital">הקמה / פיתוח (מקרן ההשקעה)</option>
                    <option value="operating">שוטפת (מנוכה מהרווח)</option>
                  </select>
                </label>
              </div>
            )}
            {(draft.kind === "expense" || draft.kind === "recurring") && (
              <div className="rounded-lg border border-card-border bg-[#f9fafb] p-3">
                <span className={LABEL}>הנה&quot;ח ראשית</span>
                {draft.mainCreated ? (
                  <p className="text-[12px] text-muted">נרשם בהנה&quot;ח הראשית מהטאב הזה — שמירה מעדכנת את אותה שורה ולא יוצרת כפילות.</p>
                ) : (
                  <>
                    <select className={FIELD} value={draft.mainMode} onChange={(e) => setDraft({ ...draft, mainMode: e.target.value as Draft["mainMode"] })}>
                      <option value="none">כבר רשום בהנה&quot;ח הראשית — לא לרשום שוב</option>
                      <option value="create">לא רשום — לרשום בהנה&quot;ח הראשית</option>
                      <option value="link" disabled={mainRecurring.length === 0}>לעדכן הוצאה חוזרת שכבר קיימת בראשי (למשל משכורת)</option>
                    </select>
                    {draft.mainMode === "link" && (
                      <select className={`${FIELD} mt-2`} value={draft.mainLinkId} onChange={(e) => setDraft({ ...draft, mainLinkId: e.target.value })}>
                        <option value="">בחר הוצאה חוזרת...</option>
                        {mainRecurring.map((m) => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                    )}
                    <p className="mt-1 text-[11px] text-muted">
                      {draft.mainMode === "link"
                        ? draft.kind === "recurring"
                          ? "נרשם סכום בראשי לכל חודש שעוד חסר שם (עד החודש הנוכחי), וכל חודש חדש יתעדכן לבד. סכום שכבר הוזן לא נדרס."
                          : "נרשם הסכום לחודש של התאריך אם הוא עוד חסר בראשי. סכום שכבר הוזן שם לא נדרס."
                        : draft.mainMode === "create"
                          ? draft.kind === "recurring"
                            ? "נוצרת בראשי הוצאה קבועה חודשית באותו סכום ובאותם תאריכים."
                            : "נוצרת בראשי הוצאה נוספת באותו תאריך וסכום."
                          : "לא נכתב כלום לראשי. כל מה שכבר רשום שם נשאר כפי שהוא."}
                    </p>
                  </>
                )}
              </div>
            )}
            {draft.kind === "deposit" && (
              <label>
                <span className={LABEL}>ההעברה מיועדת ל</span>
                <select className={FIELD} value={draft.purpose} onChange={(e) => setDraft({ ...draft, purpose: e.target.value as Draft["purpose"] })}>
                  <option value="entry_fee">דמי כניסה (80,000 ₪)</option>
                  <option value="costs">עלויות פיתוח והוצאות</option>
                </select>
              </label>
            )}
            {draft.kind === "recurring" && (
              <label>
                <span className={LABEL}>תאריך סיום (רשות)</span>
                <input type="date" className={FIELD} value={draft.endDate} onChange={(e) => setDraft({ ...draft, endDate: e.target.value })} />
                <span className="mt-1 block text-[11px] text-muted">
                  נרשמת פעם אחת ונצברת כל חודש באותו יום בחודש. שינוי סכום משנה גם את החודשים שכבר נצברו — לעדכון מחיר מהיום, הגדר תאריך סיום וצור הוצאה חדשה.
                </span>
              </label>
            )}
            <label>
              <span className={LABEL}>הערה (רשות)</span>
              <input className={FIELD} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDraft(null)} className="rounded-lg border border-card-border px-3 py-2 text-sm font-bold text-muted">ביטול</button>
              <button type="button" disabled={isPending} onClick={save} className="rounded-lg bg-teal px-4 py-2 text-sm font-bold text-white disabled:opacity-60">
                {isPending ? "שומר..." : "שמירה"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
