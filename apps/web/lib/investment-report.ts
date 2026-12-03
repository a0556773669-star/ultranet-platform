/**
 * הדוח המפורט שנשלח למשקיע (יצחק ברון) מהטאב `/dashboard/investment`: כל התנועות — העברות,
 * הוצאות (כולל הקבועות), הכנסות, תשלומים — וסיכום והתחשבנות חודשית, עד היום.
 *
 * טהור: מקבל את אותן שורות שהמסך מציג (כולל הוצאות קבועות שכבר נפרסו) ולכן הדוח והמסך לא
 * יכולים להתפצל. הסכומים מגיעים מ-`summarize` ולא מחושבים כאן מחדש.
 */
import type { InvestmentEntry, InvestmentEntryKind } from "@ultranet/shared-types";
import { INVESTMENT_TERMS, KIND_LABELS, type InvestmentSummary } from "./investment";
import { logoForEmail } from "./email-logo";
import type { EmailInlineImage } from "./email-logo";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const money = (n: number) => `${Math.round(n).toLocaleString("he-IL")} ₪`;
const dmy = (d: string) => d.split("-").reverse().join(".");

const TH = 'style="padding:6px 8px;text-align:right;background:#f4f6f9;border-bottom:1px solid #dde2ea;font-size:12px;color:#5b6676"';
const TD = 'style="padding:6px 8px;text-align:right;border-bottom:1px solid #eef1f5;font-size:13px"';

function table(head: string[], rows: string[][], empty: string): string {
  if (rows.length === 0) return `<p style="color:#5b6676;font-size:13px">${esc(empty)}</p>`;
  return `<table style="width:100%;border-collapse:collapse;margin:6px 0 18px"><thead><tr>${head
    .map((h) => `<th ${TH}>${esc(h)}</th>`)
    .join("")}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td ${TD}>${c}</td>`).join("")}</tr>`)
    .join("")}</tbody></table>`;
}

function section(title: string, body: string): string {
  return `<h2 style="font-size:16px;margin:22px 0 4px;color:#0f1b2d">${esc(title)}</h2>${body}`;
}

export interface BuiltInvestmentReport {
  subject: string;
  html: string;
  inlineImages: EmailInlineImage[];
}

export function buildInvestmentReport(params: {
  entries: InvestmentEntry[];
  summary: InvestmentSummary;
  today: string;
  ownerName: string;
  logoUrl: string;
  testNotice?: string;
}): BuiltInvestmentReport {
  const { summary: s, today } = params;
  const byDate = [...params.entries].sort((a, b) => a.date.localeCompare(b.date));
  const ofKind = (k: InvestmentEntryKind) => byDate.filter((e) => e.kind === k);

  const lineRows = (list: InvestmentEntry[]) =>
    list.map((e) => [
      dmy(e.date),
      esc(e.description) + (e.source === "recurring" ? ' <span style="color:#5b6676">(חודשית קבועה)</span>' : ""),
      esc(
        e.kind === "expense"
          ? `${e.category ?? "אחר"} · ${e.expenseType === "operating" ? "שוטפת" : "הקמה/פיתוח"}`
          : e.kind === "deposit" && e.purpose
            ? e.purpose === "entry_fee" ? "דמי כניסה" : "עלויות פיתוח והוצאות"
            : e.note ?? "",
      ),
      `<b>${money(e.amount)}</b>`,
    ]);
  const HEAD = ["תאריך", "תיאור", "פירוט", "סכום"];

  const summaryRows = [
    [
      "סה\"כ להעביר היום",
      `${money(s.totalDue)} (דמי כניסה ${s.entryFeeRemaining > 0 ? `נשאר ${money(s.entryFeeRemaining)}` : "שולמו במלואם"} + עלויות ${s.costsRemaining > 0 ? `חסר ${money(s.costsRemaining)}` : "מכוסות"})`,
    ],
    ["דמי כניסה", `שולמו ${money(s.entryFeePaid)} מתוך ${money(s.entryFeeTotal)}`],
    ["עלות פיתוח והוצאות", `סה"כ ${money(s.costsTotal)} · שולם ${money(s.costsPaid)}${s.costsCredit > 0 ? ` · עודף ${money(s.costsCredit)}` : ""}`],
    ["הושקע עד היום", money(s.deposited)],
    [`נשאר מתקרת ${money(INVESTMENT_TERMS.cap)}`, money(s.capRemaining)],
    ["סך ההוצאות", `${money(s.expensesTotal)} (הקמה ופיתוח ${money(s.capitalExpenses)} · שוטפות ${money(s.operatingExpenses)})`],
    ["סך ההכנסות", money(s.incomeTotal)],
    ["רווח נקי מצטבר (הכנסות פחות הוצאות שוטפות)", money(s.netProfit)],
    [`חלק המשקיע ברווחים (${INVESTMENT_TERMS.investorShare * 100}%)`, `נצבר ${money(s.investorShareAccrued)} · שולם ${money(s.investorPaid)} · ממתין ${money(s.investorOwed)}`],
    ["הוחזר מהקרן", money(s.returnedPrincipal)],
    [
      `מול יעד ${INVESTMENT_TERMS.floorRate * 100}% / ${INVESTMENT_TERMS.ceilingRate * 100}% בפירעון`,
      `חסר ${money(s.shortfallToFloor)} / ${money(s.shortfallToCeiling)} (תשואה שנתית מחושבת ${s.annualizedReturnPct.toLocaleString("he-IL")}%)`,
    ],
  ];

  const monthRows = [...s.months]
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((m) => [
      m.month.split("-").reverse().join("."),
      money(m.income),
      money(m.operatingExpenses),
      money(m.net),
      money(m.investorShare),
      money(m.payouts),
      money(m.capitalExpenses),
    ]);

  const logo = logoForEmail(params.logoUrl);
  const html = `<!doctype html><html dir="rtl" lang="he"><body style="margin:0;background:#f4f6f9;font-family:Arial,Helvetica,sans-serif;color:#0f1b2d">
<div style="max-width:720px;margin:0 auto;background:#fff;padding:24px">
${params.testNotice ? `<p style="background:#fff7e0;border:1px solid #f0d58a;padding:8px 12px;font-size:13px">${esc(params.testNotice)}</p>` : ""}
${logo.src ? `<img src="${esc(logo.src)}" alt="אולטרנט" style="height:48px;margin-bottom:8px">` : ""}
<h1 style="font-size:20px;margin:0">דוח השקעה מפורט — ${esc(INVESTMENT_TERMS.investorName)}</h1>
<p style="color:#5b6676;font-size:13px;margin:4px 0 0">נכון ל-${dmy(today)} · הסכם השקעה ושותפות מ-${dmy(INVESTMENT_TERMS.signedOn)} · מאת ${esc(params.ownerName)}</p>
${section("סיכום", `<table style="width:100%;border-collapse:collapse">${summaryRows.map(([k, v]) => `<tr><td ${TD}>${esc(k!)}</td><td ${TD}><b>${esc(v!)}</b></td></tr>`).join("")}</table>`)}
${section("העברות מהמשקיע", table(HEAD, lineRows(ofKind("deposit")), "עוד לא נרשמו העברות."))}
${section("הוצאות", table(HEAD, lineRows(ofKind("expense")), "עוד לא נרשמו הוצאות."))}
${section("הכנסות", table(HEAD, lineRows(ofKind("income")), "עוד לא נרשמו הכנסות."))}
${section("תשלומים והחזרים למשקיע", table(["תאריך", "תיאור", "סוג", "סכום"], [...ofKind("profit_payout"), ...ofKind("principal_return")].sort((a, b) => a.date.localeCompare(b.date)).map((e) => [dmy(e.date), esc(e.description), esc(KIND_LABELS[e.kind]), `<b>${money(e.amount)}</b>`]), "עוד לא נרשמו תשלומים."))}
${section("התחשבנות חודשית", table(["חודש", "הכנסות", "הוצאות שוטפות", "רווח נקי", "למשקיע 25%", "שולם", "הוצאות הקמה"], monthRows, "אין עדיין חודשים."))}
${s.expensesByCategory.length > 0 ? section("הוצאות לפי קטגוריה", table(["קטגוריה", "סכום"], s.expensesByCategory.map((c) => [esc(c.category), `<b>${money(c.amount)}</b>`]), "")) : ""}
<p style="color:#5b6676;font-size:12px;margin-top:24px">חישובי הרווח והתשואה הם חישוב מידע המבוסס על ההסכם; ההסכם עצמו הוא המחייב.</p>
</div></body></html>`;

  return {
    subject: `דוח השקעה — ${INVESTMENT_TERMS.investorName} — נכון ל-${dmy(today)}`,
    html,
    inlineImages: logo.attachment ? [logo.attachment] : [],
  };
}
