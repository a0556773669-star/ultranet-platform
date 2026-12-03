"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, TrendingDown, TrendingUp } from "lucide-react";
import type { RecurringPurchaseType } from "@ultranet/shared-types";
import { useToast } from "@/lib/toast";
import { Modal } from "@/components/modal";
import { CountsToMainField } from "@/components/counts-to-main-field";
import { ExpenseTypeField } from "@/components/recurring-purchases/expense-type-field";
import type { BranchOption } from "./add-income-button";
import { updateIncomeAction, updateExtraExpenseAction } from "./actions";

/**
 * עריכת שורה קיימת בספר הראשי — הכנסה, או רכישה/הוצאה חד-פעמית של העסק.
 *
 * אותם שדות בדיוק כמו בטופסי ההוספה, כשהם פתוחים על הערכים השמורים. הסוג של הכנסה
 * (אשראי / מזומן / ניידים / מכירה) לא ניתן לשינוי כאן: הוא קובע את התחום ואת כללי
 * הקבלות, ושינוי שלו הוא הכנסה אחרת - מוחקים ומוסיפים מחדש.
 */

const FIELD =
  "w-full rounded-lg border border-card-border bg-[#f4f6f9] px-3 py-2 text-sm focus:border-teal focus:bg-white focus:outline-none";
const LABEL = "mb-1 block text-xs font-semibold text-muted";

const BUSINESS_LABELS: Record<string, string> = {
  general: "כללי",
  computers: "חדרי מחשבים",
  rentals: "השכרות",
  coworking: "משרד שיתופי",
};

export interface IncomeEditData {
  type: "credit" | "cash" | "laptops" | "sale" | string;
  date: string;
  amount: number;
  desc: string;
  branchId?: string;
  soldTo?: string;
  receiptIssued?: boolean;
}

export interface PurchaseEditData {
  date: string;
  amount: number;
  desc: string;
  category: string;
  business: string;
  countsToMain: boolean;
  linkedBranchIds: string[];
  expenseTypeId?: string;
}

function EditTrigger({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title="עריכה"
      aria-label="עריכה"
      className="inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-lg border border-card-border text-muted transition hover:border-teal hover:text-teal"
    >
      <Pencil className="h-3 w-3" />
    </button>
  );
}

function FormButtons({ pending, onCancel }: { pending: boolean; onCancel: () => void }) {
  return (
    <div className="flex items-center gap-2 sm:col-span-2">
      <button
        type="submit"
        disabled={pending}
        className="rounded-[10px] bg-gradient-to-br from-teal to-teal-light px-5 py-2 text-sm font-bold text-white shadow-primary transition hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "שומר..." : "שמירת שינויים"}
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="rounded-[10px] border border-card-border bg-white px-4 py-2 text-sm font-bold text-muted transition hover:bg-[#f4f6f9]"
      >
        ביטול
      </button>
    </div>
  );
}

export function EditIncomeButton({
  id,
  data,
  computerBranches,
  rentalsBranches,
}: {
  id: string;
  data: IncomeEditData;
  computerBranches: BranchOption[];
  rentalsBranches: BranchOption[];
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { showSuccess, showError, toastNode } = useToast();
  const branches = data.type === "cash" ? computerBranches : rentalsBranches;

  function submit(formData: FormData) {
    startTransition(async () => {
      try {
        await updateIncomeAction(id, formData);
        router.refresh();
        setOpen(false);
        showSuccess("ההכנסה עודכנה");
      } catch (err) {
        showError(err instanceof Error ? err.message : "אירעה שגיאה בשמירה");
      }
    });
  }

  return (
    <>
      <EditTrigger onClick={() => setOpen(true)} />
      {open && (
        <Modal title="עריכת הכנסה" icon={TrendingUp} onClose={() => setOpen(false)}>
          <form action={submit} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label className={LABEL}>תאריך</label>
              <input type="date" name="date" defaultValue={data.date} required className={FIELD} />
            </div>
            <div>
              <label className={LABEL}>סכום</label>
              <input type="number" name="amount" min={0} step="0.01" defaultValue={data.amount} required className={FIELD} />
            </div>

            {(data.type === "cash" || data.type === "laptops") && (
              <div className="sm:col-span-2">
                <label className={LABEL}>{data.type === "cash" ? "מאיזו קופה (סניף חדר מחשבים)" : "מאיזה סניף ניידים"}</label>
                <select name="branchId" required defaultValue={data.branchId ?? ""} className={FIELD}>
                  <option value="" disabled>
                    בחר סניף
                  </option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {data.type === "sale" && (
              <div className="sm:col-span-2">
                <label className={LABEL}>למי מכרתי</label>
                <input name="soldTo" defaultValue={data.soldTo ?? ""} className={FIELD} />
              </div>
            )}

            <div className="sm:col-span-2">
              <label className={LABEL}>תיאור</label>
              <input name="desc" defaultValue={data.desc} className={FIELD} />
            </div>

            {data.type === "laptops" && (
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-card-border bg-[#f8fafc] px-3 py-2 sm:col-span-2">
                <input
                  type="checkbox"
                  name="receiptIssued"
                  defaultChecked={data.receiptIssued === true}
                  className="h-4 w-4 shrink-0 accent-teal"
                />
                <span className="text-xs font-bold text-ink">כבר יצא מסמך</span>
              </label>
            )}

            <FormButtons pending={pending} onCancel={() => setOpen(false)} />
          </form>
        </Modal>
      )}
      {toastNode}
    </>
  );
}

export function EditPurchaseButton({
  id,
  data,
  branches,
  expenseTypes,
}: {
  id: string;
  data: PurchaseEditData;
  branches: BranchOption[];
  expenseTypes: RecurringPurchaseType[];
}) {
  const [open, setOpen] = useState(false);
  const [linked, setLinked] = useState<string[]>(data.linkedBranchIds);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { showSuccess, showError, toastNode } = useToast();

  const toggle = (branchId: string) =>
    setLinked((cur) => (cur.includes(branchId) ? cur.filter((x) => x !== branchId) : [...cur, branchId]));

  function submit(formData: FormData) {
    startTransition(async () => {
      try {
        await updateExtraExpenseAction(id, formData);
        router.refresh();
        setOpen(false);
        showSuccess("ההוצאה עודכנה");
      } catch (err) {
        showError(err instanceof Error ? err.message : "אירעה שגיאה בשמירה");
      }
    });
  }

  return (
    <>
      <EditTrigger
        onClick={() => {
          setLinked(data.linkedBranchIds);
          setOpen(true);
        }}
      />
      {open && (
        <Modal title="עריכת הוצאה" icon={TrendingDown} onClose={() => setOpen(false)}>
          <form action={submit} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={LABEL}>תיאור</label>
              <input name="desc" defaultValue={data.desc} required className={FIELD} />
            </div>
            <div>
              <label className={LABEL}>סכום</label>
              <input type="number" name="amount" min={0} step="0.01" defaultValue={data.amount} required className={FIELD} />
            </div>
            <div>
              <label className={LABEL}>תאריך</label>
              <input type="date" name="date" defaultValue={data.date} required className={FIELD} />
            </div>
            <div>
              <label className={LABEL}>קטגוריה</label>
              <input name="category" defaultValue={data.category} className={FIELD} />
            </div>
            <div>
              <label className={LABEL}>שייך לתחום</label>
              <select name="business" defaultValue={data.business} className={FIELD}>
                {Object.entries(BUSINESS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-[11px] font-bold text-muted">
                שיוך לסניפים ({linked.length}) — תיעוד בלבד, לא פותח התחשבנות מולם
              </span>
              <div className="flex flex-wrap gap-1.5 rounded-lg border border-card-border bg-[#f8fafc] p-2">
                {branches.map((b) => {
                  const on = linked.includes(b.id);
                  return (
                    <label
                      key={b.id}
                      className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                        on ? "border-teal bg-teal text-white" : "border-card-border bg-white text-ink hover:bg-[#f1f5f9]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        name="linkedBranchIds"
                        value={b.id}
                        checked={on}
                        onChange={() => toggle(b.id)}
                        className="sr-only"
                      />
                      {b.name}
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="sm:col-span-2">
              <ExpenseTypeField
                types={expenseTypes}
                defaultValue={data.expenseTypeId ?? ""}
                idPrefix={`edit-expense-type-${id}`}
              />
            </div>

            <div className="sm:col-span-2">
              <CountsToMainField defaultChecked={data.countsToMain} />
            </div>

            <FormButtons pending={pending} onCancel={() => setOpen(false)} />
          </form>
        </Modal>
      )}
      {toastNode}
    </>
  );
}
