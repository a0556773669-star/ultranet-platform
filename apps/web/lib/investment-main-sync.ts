/**
 * הקישור בין טאב ההשקעה להנה"ח הראשית — כדי שהוצאה לא תירשם פעמיים.
 *
 * לכל הוצאה (חד-פעמית או חודשית קבועה) בוחרים מה קורה מול הראשי:
 *   `none`   — כבר רשומה שם (ברירת המחדל): לא נכתב כלום לראשי.
 *   `create` — לרשום עכשיו: הוצאה חד-פעמית נכתבת ל-`n_ah_expenses`, חודשית קבועה ל-`n_ah_fixed_expenses`
 *              (שניהם עם `countsToMain: true`). ההפניה נשמרת על השורה (`mainSync`), ולכן עריכה שלה
 *              מעדכנת את אותו מסמך ולא יוצרת עוד אחד, ומחיקה מוחקת אותו.
 *   `link`   — לעדכן הוצאה חוזרת **קיימת** בראשי (`n_recurring_var_expenses`, למשל משכורת): נכתב סכום
 *              לחודש שחסר לה, ולעולם לא נדרס סכום שכבר הוזן. כך אין כפל גם כשההוצאה כבר קיימת שם.
 *
 * הקובץ מדבר עם Firestore; החישוב עצמו (`amountForMonth`/`upsertAmount`) הוא של `lib/recurring-expenses.ts`.
 */
import type { Firestore } from "firebase-admin/firestore";
import type {
  InvestmentMainSync,
  InvestmentRecurringExpense,
  RecurringVariableExpense,
} from "@ultranet/shared-types";
import { amountForMonth, RECURRING_VAR_EXPENSES_COLLECTION, upsertAmount } from "./recurring-expenses";
import { monthsBetween } from "./branch-accounting";
import { MAIN_FIXED_EXPENSES_COLLECTION } from "./main-fixed-expenses";

export type MainMode = "none" | "create" | "link";
export interface MainSyncInput {
  mode: MainMode;
  linkId?: string;
}

const EXTRA_EXPENSES = "n_ah_expenses";
const LINK_NOTE = "מטאב ההשקעה";

export interface MainSyncResult {
  /** `undefined` = לא לגעת בהפניה השמורה */
  sync?: InvestmentMainSync;
  note: string;
}

async function loadMainRecurring(db: Firestore, id: string) {
  if (!id) throw new Error("יש לבחור את ההוצאה החוזרת בהנה\"ח הראשית");
  const ref = db.collection(RECURRING_VAR_EXPENSES_COLLECTION).doc(id);
  const snap = await ref.get();
  const data = snap.data() as Omit<RecurringVariableExpense, "id"> | undefined;
  if (!snap.exists || !data || data.scope !== "main") throw new Error("ההוצאה החוזרת בהנה\"ח הראשית לא נמצאה");
  return { ref, expense: { ...data, id } as RecurringVariableExpense };
}

/** הוצאה חד-פעמית מטאב ההשקעה → הראשי. */
export async function syncExpenseToMain(
  db: Firestore,
  input: MainSyncInput,
  e: { date: string; amount: number; description: string; category?: string },
  existing?: InvestmentMainSync,
): Promise<MainSyncResult> {
  // כבר נוצר מסמך בראשי: כל שמירה מעדכנת אותו, בלי קשר למה שנבחר בטופס — אחרת עריכה הייתה מפצלת.
  if (existing?.mode === "created") {
    const ref = db.collection(existing.collection).doc(existing.id);
    const doc = {
      date: e.date,
      month: e.date.slice(0, 7),
      amount: e.amount,
      desc: e.description,
      business: "general",
      countsToMain: true,
      ...(e.category ? { category: e.category } : {}),
    };
    if ((await ref.get()).exists) {
      await ref.set(doc);
      return { note: 'עודכן גם בהנה"ח הראשית' };
    }
    const created = await db.collection(EXTRA_EXPENSES).add(doc);
    return { sync: { mode: "created", collection: EXTRA_EXPENSES, id: created.id }, note: 'נרשם מחדש בהנה"ח הראשית' };
  }

  if (input.mode === "create") {
    const created = await db.collection(EXTRA_EXPENSES).add({
      date: e.date,
      month: e.date.slice(0, 7),
      amount: e.amount,
      desc: e.description,
      business: "general",
      countsToMain: true,
      ...(e.category ? { category: e.category } : {}),
    });
    return { sync: { mode: "created", collection: EXTRA_EXPENSES, id: created.id }, note: 'נרשם בהנה"ח הראשית' };
  }

  if (input.mode === "link") {
    const { ref, expense } = await loadMainRecurring(db, input.linkId ?? "");
    const month = e.date.slice(0, 7);
    const have = amountForMonth(expense, month);
    const sync: InvestmentMainSync = { mode: "linked", collection: RECURRING_VAR_EXPENSES_COLLECTION, id: expense.id, month };
    if (have !== null) {
      return {
        sync,
        note:
          have === e.amount
            ? `כבר רשום בראשי (${expense.name}, ${month}) — לא נרשם שוב`
            : `בראשי כבר רשום ${have.toLocaleString("he-IL")} ₪ ל-${expense.name} בחודש ${month}, הסכום לא שונה`,
      };
    }
    await ref.set(
      { amounts: upsertAmount(expense.amounts, { month, amount: e.amount, updatedAt: new Date().toISOString(), note: LINK_NOTE }) },
      { merge: true },
    );
    return { sync, note: `עודכן בראשי: ${expense.name} ל-${month}` };
  }
  return { note: "" };
}

/** הוצאה חודשית קבועה מטאב ההשקעה → הראשי. */
export async function syncRecurringToMain(
  db: Firestore,
  input: MainSyncInput,
  r: Pick<InvestmentRecurringExpense, "name" | "amount" | "startDate" | "endDate" | "category">,
  existing: InvestmentMainSync | undefined,
  today: string,
): Promise<MainSyncResult> {
  const fixed = () => ({
    name: r.name,
    amount: r.amount,
    startDate: r.startDate,
    business: "general",
    countsToMain: true,
    ...(r.endDate ? { endDate: r.endDate } : {}),
    ...(r.category ? { category: r.category } : {}),
  });

  if (existing?.mode === "created") {
    const ref = db.collection(MAIN_FIXED_EXPENSES_COLLECTION).doc(existing.id);
    const snap = await ref.get();
    if (snap.exists) {
      await ref.set({ ...fixed(), createdAt: (snap.data() as { createdAt?: string }).createdAt ?? new Date().toISOString() });
      return { note: 'עודכן גם בהנה"ח הראשית' };
    }
  }
  if (input.mode === "create" || existing?.mode === "created") {
    const created = await db.collection(MAIN_FIXED_EXPENSES_COLLECTION).add({ ...fixed(), createdAt: new Date().toISOString() });
    return { sync: { mode: "created", collection: MAIN_FIXED_EXPENSES_COLLECTION, id: created.id }, note: 'נרשם בהנה"ח הראשית' };
  }
  if (input.mode === "link") {
    const id = input.linkId ?? "";
    const filled = await fillLinkedRecurring(db, { ...r, id } as InvestmentRecurringExpense, today);
    return {
      sync: { mode: "linked", collection: RECURRING_VAR_EXPENSES_COLLECTION, id },
      note: filled.length > 0 ? `עודכן בראשי: ${filled.join(", ")}` : "כל החודשים כבר רשומים בראשי — לא נרשם שוב",
    };
  }
  return { note: "" };
}

/**
 * ממלא בהוצאה החוזרת בראשי את החודשים שחסרים לה — מחודש ההתחלה ועד החודש הנוכחי (בדיוק כמו
 * שהראשי עצמו סופר חודש רץ), ועד `endDate`. סכום שכבר הוזן לא נדרס. רץ בשמירה וגם בכל כניסה של
 * הבעלים לטאב, וזה מה שמעדכן את החודש הבא "אוטומטית".
 */
export async function fillLinkedRecurring(
  db: Firestore,
  r: Pick<InvestmentRecurringExpense, "id" | "amount" | "startDate" | "endDate">,
  today: string,
): Promise<string[]> {
  const { ref, expense } = await loadMainRecurring(db, r.id);
  const last = r.endDate && r.endDate.slice(0, 7) < today.slice(0, 7) ? r.endDate.slice(0, 7) : today.slice(0, 7);
  if (r.startDate.slice(0, 7) > last) return [];
  let amounts = expense.amounts;
  const filled: string[] = [];
  for (const month of monthsBetween(r.startDate.slice(0, 7), last)) {
    if (amountForMonth({ ...expense, amounts }, month) !== null) continue;
    amounts = upsertAmount(amounts, { month, amount: r.amount, updatedAt: new Date().toISOString(), note: LINK_NOTE });
    filled.push(month);
  }
  if (filled.length > 0) await ref.set({ amounts }, { merge: true });
  return filled;
}

/** מחיקת מה שטאב ההשקעה עצמו יצר בראשי (לעולם לא מסמך שהיה שם קודם). */
export async function removeCreatedInMain(db: Firestore, sync: InvestmentMainSync | undefined): Promise<void> {
  if (sync?.mode === "created") await db.collection(sync.collection).doc(sync.id).delete();
}
