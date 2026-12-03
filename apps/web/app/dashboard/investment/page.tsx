import { PiggyBank } from "lucide-react";
import { requireModuleAccess } from "@/lib/perms";
import { getAdminFirestore } from "@/lib/firebase-admin";
import type { InvestmentEntry, InvestmentRecurringExpense } from "@ultranet/shared-types";
import {
  INVESTMENT_COLLECTION,
  INVESTMENT_META_COLLECTION,
  INVESTMENT_RECURRING_COLLECTION,
  INVESTMENT_TERMS,
  expandRecurring,
  summarize,
} from "@/lib/investment";
import { mailerConfigError, mailerSandboxMode } from "@/lib/mailer";
import { InvestmentClient } from "./investment-client";

export const dynamic = "force-dynamic";

/**
 * השקעה — הספר של ההשקעה של יצחק ברון במיזם (הסכם 11.11.2026). נראה לבעלים ולמשתמש עם הרשאת
 * `investment` בלבד; עריכה — בעלים בלבד. כל כסף שעובר והוצאה נרשמים כאן בתאריך המדויק, וכל
 * המספרים (הושקע / נשאר / הרוויח / התחשבנות) נגזרים מהשורות. ראו `lib/investment.ts`.
 */
export default async function InvestmentPage() {
  const session = await requireModuleAccess("investment");
  const isOwner = session.user?.role === "owner";

  const db = getAdminFirestore();
  const [snap, recurringSnap, metaSnap] = await Promise.all([
    db.collection(INVESTMENT_COLLECTION).get(),
    db.collection(INVESTMENT_RECURRING_COLLECTION).get(),
    db.collection(INVESTMENT_META_COLLECTION).doc("report").get(),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const recurring = recurringSnap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<InvestmentRecurringExpense, "id">) }))
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
  const entries = [
    ...snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InvestmentEntry, "id">) })),
    ...expandRecurring(recurring, today),
  ].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const summary = summarize(entries, today);
  const lastReport = metaSnap.exists ? (metaSnap.data() as { sentAt: string; to: string }) : null;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="flex items-center gap-1.5 text-[21px] font-extrabold text-ink">
          <PiggyBank className="h-5 w-5" />
          השקעה — {INVESTMENT_TERMS.investorName}
        </h1>
        <p className="mt-0.5 text-[12.5px] text-muted">
          הסכם השקעה ושותפות במיזם תוכנה מ-11.11.2026. כל העברה והוצאה נרשמות בתאריך שבו הכסף עבר,
          והמספרים מתעדכנים מיד.
        </p>
      </div>
      <InvestmentClient
        entries={entries}
        recurring={recurring}
        summary={summary}
        isOwner={isOwner}
        today={today}
        lastReport={lastReport}
        mailer={{ error: mailerConfigError(), sandbox: mailerSandboxMode() }}
      />
    </div>
  );
}
