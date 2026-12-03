"use client";
import { useState } from "react";
import type { Branch, BranchRentalPricing, Stick } from "@ultranet/shared-types";
import { standaloneStickName } from "@/lib/laptop-names";

const FIELD = "w-full rounded-lg border border-card-border bg-[#f4f6f9] px-3 py-2 text-sm focus:border-teal focus:bg-white focus:outline-none";
const LABEL = "mb-1 block text-xs font-semibold text-muted";
const BTN = "mt-1 self-start rounded-[10px] bg-gradient-to-br from-teal to-teal-light px-6 py-2 text-sm font-bold text-white shadow-primary transition hover:opacity-90";

type Props = {
  action: (formData: FormData) => void;
  branches: Branch[];
  isOwner: boolean;
  initial?: Stick;
  /** מחירון ברירת המחדל של כל סניף, להצגה כ-placeholder בשדות שנשארים ריקים */
  branchPricing?: Record<string, BranchRentalPricing | undefined>;
  /** הסניף של הסטיק כשהמשתמש אינו owner (אין לו בורר סניף בטופס) */
  fixedBranchId?: string;
};

/** טופס סטיק עצמאי — סטיק בלי מחשב. מחירים ריקים יורשים ממחירון הסניף. */
export function StickForm({ action, branches, isOwner, initial, branchPricing, fixedBranchId }: Props) {
  const [branchId, setBranchId] = useState(initial?.branchId ?? fixedBranchId ?? branches[0]?.id ?? "");
  const [number, setNumber] = useState<string>(String(initial?.number ?? ""));
  const n = Number(number);
  const previewName = Number.isInteger(n) && n > 0 ? standaloneStickName(n) : null;
  const defaults = branchPricing?.[branchId]?.stick;
  const ph = (v: number | undefined) => (v && v > 0 ? `ברירת מחדל: ${v}` : "לא הוגדר בסניף");

  const price = (name: string, label: string, def: number | undefined, value: number | undefined) => (
    <div>
      <label className={LABEL}>{label}</label>
      <input
        name={name}
        type="number"
        min={0}
        step={1}
        defaultValue={value || ""}
        placeholder={ph(def)}
        className={FIELD}
      />
    </div>
  );

  return (
    <form action={action} className="flex flex-col gap-4 rounded-card border border-card-border bg-white p-5 shadow-card">
      {isOwner && (
        <div>
          <label className={LABEL}>סניף</label>
          <select
            name="branchId"
            required
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className={FIELD}
          >
            <option value="">בחר סניף</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>{b.deleted ? `${b.name} (נמחק)` : b.name}</option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className={LABEL}>מספר הסטיק</label>
        <input
          name="number"
          type="number"
          min={1}
          step={1}
          required
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          placeholder="למשל 11"
          className={FIELD}
        />
        <p className="mt-1 text-[11px] text-muted">
          השם נקבע אוטומטית: <b className="text-ink">{previewName ?? "סטיק עצמאי ___"}</b>
        </p>
      </div>

      <div>
        <label className={LABEL}>מספר סים (רשות)</label>
        <input name="simNumber" dir="ltr" defaultValue={initial?.sim} className={FIELD} />
      </div>

      <div className="rounded-lg border border-card-border bg-[#f9fafb] p-3">
        <p className="mb-1 text-xs font-bold text-ink">מחיר מיוחד לסטיק הזה (₪) — רשות</p>
        <div className="grid grid-cols-3 gap-3">
          {price("stickDay1", "יום ראשון", defaults?.day1, initial?.day1)}
          {price("stickDay2", "יום שני", defaults?.day2, initial?.day2)}
          {price("stickDay3plus", "לכל יום נוסף", defaults?.day3plus, initial?.day3plus)}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {price("stickWeekPrice", "מחיר לשבוע", defaults?.weekPrice, initial?.weekPrice)}
          {price("stickMonthPrice", "מחיר לחודש", defaults?.monthPrice, initial?.monthPrice)}
        </div>
        <p className="mt-1 text-[11px] text-muted">
          שדה ריק מתומחר לפי מחירון הסניף. סטיק עצמאי אינו נספר כמחשב במעקב הרווח למחשב, אבל ההכנסות
          וההוצאות שלו נספרות כרגיל.
        </p>
      </div>

      <button type="submit" className={BTN}>שמירה</button>
    </form>
  );
}
