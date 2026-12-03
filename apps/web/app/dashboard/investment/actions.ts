"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { currentModuleScope } from "@/lib/perms";
import { getAdminFirestore } from "@/lib/firebase-admin";
import type { InvestmentEntry, InvestmentEntryKind, InvestmentRecurringExpense } from "@ultranet/shared-types";
import {
  INVESTMENT_COLLECTION,
  INVESTMENT_META_COLLECTION,
  INVESTMENT_RECURRING_COLLECTION,
  INVESTMENT_TERMS,
  expandRecurring,
  isValidDate,
  round2,
  summarize,
} from "@/lib/investment";
import { buildInvestmentReport } from "@/lib/investment-report";
import { loadReportLogoUrl } from "@/lib/branch-month-report";
import { getOwnerName } from "@/lib/owner-name";
import {
  removeCreatedInMain,
  syncExpenseToMain,
  syncRecurringToMain,
  type MainSyncInput,
} from "@/lib/investment-main-sync";
import { sendHtmlEmail, mailerSandboxMode, SANDBOX_NOTICE } from "@/lib/mailer";

export interface InvestmentActionResult {
  ok: boolean;
  message: string;
}

const KINDS: readonly InvestmentEntryKind[] = ["deposit", "expense", "income", "profit_payout", "principal_return"];

/** עריכה — לבעלים בלבד. המשקיע (הרשאת `investment`) רק צופה. */
async function requireOwnerScope() {
  const scope = await currentModuleScope("investment");
  if (!scope?.isOwner) throw new Error("עריכה בטאב ההשקעה — לבעלים בלבד");
}

export interface InvestmentEntryInput {
  id?: string;
  kind: InvestmentEntryKind;
  date: string;
  amount: number;
  description: string;
  category?: string;
  expenseType?: "capital" | "operating";
  purpose?: "entry_fee" | "costs";
  note?: string;
  /** מה לעשות מול ההנה"ח הראשית — רק להוצאה. ברירת מחדל: כבר רשום, לא לרשום שוב. */
  main?: MainSyncInput;
}

export async function saveInvestmentEntryAction(input: InvestmentEntryInput): Promise<InvestmentActionResult> {
  try {
    await requireOwnerScope();
    if (!KINDS.includes(input.kind)) return { ok: false, message: "סוג תנועה לא תקין" };
    if (!isValidDate(input.date)) return { ok: false, message: "תאריך לא תקין" };
    const amount = round2(Number(input.amount));
    if (!Number.isFinite(amount) || amount <= 0) return { ok: false, message: "הסכום חייב להיות גדול מאפס" };
    const description = String(input.description ?? "").trim();
    if (!description) return { ok: false, message: "יש להזין תיאור" };

    const session = await getServerSession(authOptions);
    const data: Omit<InvestmentEntry, "id" | "createdAt"> = {
      kind: input.kind,
      date: input.date,
      amount,
      description,
      source: "manual",
      ...(input.kind === "expense"
        ? {
            category: String(input.category ?? "").trim() || "אחר",
            expenseType: input.expenseType === "operating" ? "operating" : "capital",
          }
        : {}),
      ...(input.kind === "deposit" && (input.purpose === "entry_fee" || input.purpose === "costs") ? { purpose: input.purpose } : {}),
      ...(input.note?.trim() ? { note: input.note.trim() } : {}),
    };

    const db = getAdminFirestore();
    const ref = input.id ? db.collection(INVESTMENT_COLLECTION).doc(input.id) : db.collection(INVESTMENT_COLLECTION).doc();
    const prev = input.id ? await ref.get() : null;
    if (input.id && !prev?.exists) return { ok: false, message: "השורה לא נמצאה" };
    const prevData = prev?.data() as InvestmentEntry | undefined;

    // קודם הראשי, ואחר כך השורה: אם הכתיבה לראשי נכשלת לא נשארת שורה שחושבת שהיא רשומה שם.
    let mainSync = prevData?.mainSync;
    let note = "";
    if (input.kind === "expense") {
      const res = await syncExpenseToMain(
        db,
        input.main ?? { mode: "none" },
        { date: input.date, amount, description, category: data.category },
        prevData?.mainSync,
      );
      if (res.sync) mainSync = res.sync;
      note = res.note;
    }
    // set (לא merge): שדות שהוסרו בעריכה — למשל קטגוריה אחרי שינוי סוג — נעלמים באמת.
    await ref.set({
      ...data,
      ...(mainSync ? { mainSync } : {}),
      createdAt: prevData?.createdAt ?? new Date().toISOString(),
      ...(prevData ? { updatedAt: new Date().toISOString() } : {}),
      ...(!prevData && session?.user?.email ? { createdBy: session.user.email } : {}),
    });
    if (note) revalidatePath("/dashboard/accounting");
    revalidatePath("/dashboard/investment");
    return { ok: true, message: note ? `נשמר · ${note}` : "נשמר" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "אירעה שגיאה" };
  }
}

export async function deleteInvestmentEntryAction(id: string): Promise<InvestmentActionResult> {
  try {
    await requireOwnerScope();
    if (!id) return { ok: false, message: "חסר מזהה" };
    const db = getAdminFirestore();
    const ref = db.collection(INVESTMENT_COLLECTION).doc(id);
    const snap = await ref.get();
    const sync = (snap.data() as InvestmentEntry | undefined)?.mainSync;
    await removeCreatedInMain(db, sync);
    await ref.delete();
    revalidatePath("/dashboard/investment");
    if (sync?.mode === "created") revalidatePath("/dashboard/accounting");
    return { ok: true, message: sync?.mode === "created" ? 'נמחק (גם מההנה"ח הראשית)' : "נמחק" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "אירעה שגיאה" };
  }
}

export interface RecurringInput {
  id?: string;
  name: string;
  amount: number;
  startDate: string;
  endDate?: string;
  category?: string;
  expenseType?: "capital" | "operating";
  note?: string;
  main?: MainSyncInput;
}

/** הוצאה חודשית קבועה — נרשמת פעם אחת, וכל חודש נצברת מעצמה (ראו `expandRecurring`). */
export async function saveInvestmentRecurringAction(input: RecurringInput): Promise<InvestmentActionResult> {
  try {
    await requireOwnerScope();
    const name = String(input.name ?? "").trim();
    if (!name) return { ok: false, message: "יש להזין שם להוצאה" };
    const amount = round2(Number(input.amount));
    if (!Number.isFinite(amount) || amount <= 0) return { ok: false, message: "הסכום החודשי חייב להיות גדול מאפס" };
    if (!isValidDate(input.startDate)) return { ok: false, message: "תאריך התחלה לא תקין" };
    const endDate = input.endDate?.trim() || undefined;
    if (endDate && (!isValidDate(endDate) || endDate < input.startDate)) {
      return { ok: false, message: "תאריך הסיום חייב להיות אחרי תאריך ההתחלה" };
    }
    const data: Omit<InvestmentRecurringExpense, "id" | "createdAt"> = {
      name,
      amount,
      startDate: input.startDate,
      category: String(input.category ?? "").trim() || "אחר",
      expenseType: input.expenseType === "operating" ? "operating" : "capital",
      ...(endDate ? { endDate } : {}),
      ...(input.note?.trim() ? { note: input.note.trim() } : {}),
    };
    const db = getAdminFirestore();
    const ref = input.id
      ? db.collection(INVESTMENT_RECURRING_COLLECTION).doc(input.id)
      : db.collection(INVESTMENT_RECURRING_COLLECTION).doc();
    const prev = input.id ? await ref.get() : null;
    if (input.id && !prev?.exists) return { ok: false, message: "ההוצאה לא נמצאה" };
    const prevData = prev?.data() as InvestmentRecurringExpense | undefined;
    const today = new Date().toISOString().slice(0, 10);
    const res = await syncRecurringToMain(db, input.main ?? { mode: "none" }, data, prevData?.mainSync, today);
    const mainSync = res.sync ?? prevData?.mainSync;
    await ref.set({ ...data, ...(mainSync ? { mainSync } : {}), createdAt: prevData?.createdAt ?? new Date().toISOString() });
    if (res.note) revalidatePath("/dashboard/accounting");
    revalidatePath("/dashboard/investment");
    return { ok: true, message: res.note ? `נשמר · ${res.note}` : "נשמר" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "אירעה שגיאה" };
  }
}

export async function deleteInvestmentRecurringAction(id: string): Promise<InvestmentActionResult> {
  try {
    await requireOwnerScope();
    if (!id) return { ok: false, message: "חסר מזהה" };
    const db = getAdminFirestore();
    const ref = db.collection(INVESTMENT_RECURRING_COLLECTION).doc(id);
    const sync = ((await ref.get()).data() as InvestmentRecurringExpense | undefined)?.mainSync;
    await removeCreatedInMain(db, sync);
    await ref.delete();
    revalidatePath("/dashboard/investment");
    if (sync?.mode === "created") revalidatePath("/dashboard/accounting");
    return { ok: true, message: sync?.mode === "created" ? 'נמחק (גם מההנה"ח הראשית)' : "נמחק" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "אירעה שגיאה" };
  }
}

/**
 * שליחת הדוח המפורט (הכול עד היום). `investor` — ליצחק; `me` — עותק לבדיקה לכתובת של הבעלים.
 * הדוח נבנה מחדש מהנתונים העדכניים בכל שליחה, ולא מהמסך שהיה פתוח.
 */
export async function sendInvestmentReportAction(target: "investor" | "me"): Promise<InvestmentActionResult> {
  try {
    await requireOwnerScope();
    const session = await getServerSession(authOptions);
    const myEmail = session?.user?.email ?? "";
    const to = target === "investor" ? INVESTMENT_TERMS.investorEmail : myEmail;
    if (!to) return { ok: false, message: "לא נמצאה כתובת מייל לשליחה" };

    const db = getAdminFirestore();
    const [entriesSnap, recurringSnap] = await Promise.all([
      db.collection(INVESTMENT_COLLECTION).get(),
      db.collection(INVESTMENT_RECURRING_COLLECTION).get(),
    ]);
    const today = new Date().toISOString().slice(0, 10);
    const stored = entriesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InvestmentEntry, "id">) }));
    const recurring = recurringSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InvestmentRecurringExpense, "id">) }));
    const entries = [...stored, ...expandRecurring(recurring, today)];

    const report = buildInvestmentReport({
      entries,
      summary: summarize(entries, today),
      today,
      ownerName: await getOwnerName(session?.user?.name),
      logoUrl: await loadReportLogoUrl(),
      testNotice: target === "me" ? "עותק לבדיקה — לא נשלח ליצחק." : undefined,
    });
    const result = await sendHtmlEmail({ to, subject: report.subject, html: report.html, inlineImages: report.inlineImages });
    if (!result.ok) return result;

    if (target === "investor") {
      await db.collection(INVESTMENT_META_COLLECTION).doc("report").set({
        sentAt: new Date().toISOString(),
        to,
        by: myEmail,
      });
      revalidatePath("/dashboard/investment");
    }
    const sandbox = mailerSandboxMode() ? ` (${SANDBOX_NOTICE})` : "";
    return { ok: true, message: `הדוח נשלח אל ${to}${sandbox}` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "אירעה שגיאה" };
  }
}
