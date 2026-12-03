import Link from "next/link";
import { Laptop as LaptopIcon, Usb } from "lucide-react";
import { requireModuleAccess } from "@/lib/perms";
import { getAdminFirestore } from "@/lib/firebase-admin";
import type { Laptop, Branch, FixedExpense, LaptopSale, LaptopRepair, Rental, Stick } from "@ultranet/shared-types";
import { LAPTOP_SALES_COLLECTION } from "@/lib/branch-accounting-data";
import { deleteLaptopAction, deleteStandaloneStickAction, syncAllSticksAction } from "./actions";
import { StandaloneSticksList } from "./standalone-sticks-list";
import { isLaptopActive, isStandaloneStick } from "@/lib/laptop-names";
import { LaptopsList } from "./laptops-list";
import { LaptopRenameTool } from "./laptop-rename-tool";
import type { BranchFixedExpenseOption } from "./laptop-exit-modal";
import { LAPTOP_REPAIRS_COLLECTION, openRepairsByLaptop } from "@/lib/laptop-repairs";
import { equipmentSummaryByBranch, idleEquipment } from "@/lib/equipment-overview";
import { EquipmentSummary, IdleEquipmentList } from "./equipment-overview";

export default async function LaptopsPage({
  searchParams,
}: {
  searchParams?: { synced?: string; branch?: string; stickError?: string };
}) {
  const session = await requireModuleAccess("rentals");
  const role = session.user?.role;
  const myBranchId = session.user?.branchId;
  const isOwner = role === "owner";

  const db = getAdminFirestore();
  const [laptopsSnap, branchesSnap, fixedSnap, salesSnap, sticksSnap, repairsSnap, rentalsSnap] = await Promise.all([
    db.collection("n_laptops").get(),
    db.collection("n_branches").where("branchType", "==", "rentals").get(),
    db.collection("n_fixed_expenses").get(),
    db.collection(LAPTOP_SALES_COLLECTION).get(),
    db.collection("n_sticks").get(),
    db.collection(LAPTOP_REPAIRS_COLLECTION).get(),
    // רק השדות שצריך לסיכום "ציוד שלא הושכר זמן רב" ולזיהוי מחשב מושכר — קריאה בלבד.
    db.collection("n_rentals").select("itemId", "kind", "startDate", "status", "returnDate", "endDate", "branchId").get(),
  ]);
  const branches = branchesSnap.docs
    .map((d) => ({ ...(d.data() as Omit<Branch, "id">), id: d.id }) as Branch)
    .filter((b) => !b.deleted);
  const allLaptops = laptopsSnap.docs.map((d) => ({ ...(d.data() as Omit<Laptop, "id">), id: d.id }) as Laptop);
  const laptops = isOwner ? allLaptops : allLaptops.filter((l) => l.branchId === myBranchId);
  const visibleBranchIds = new Set(laptops.map((l) => l.branchId));
  const today = new Date().toISOString().slice(0, 10);
  // ההוצאות הקבועות הפעילות של כל סניף (לא של הספר המשותף) — לשאלה שנשאלת כשמחשב יוצא.
  const expensesByBranch: Record<string, BranchFixedExpenseOption[]> = {};
  for (const d of fixedSnap.docs) {
    const e = d.data() as Omit<FixedExpense, "id">;
    if (!visibleBranchIds.has(e.branchId)) continue;
    if (e.endDate && e.endDate < today) continue;
    (expensesByBranch[e.branchId] ??= []).push({
      id: d.id,
      name: e.name || "הוצאה קבועה",
      amount: e.variableAmount && e.lastAmount != null ? e.lastAmount : e.amount || 0,
      category: e.category,
    });
  }
  const sales = salesSnap.docs
    .map((d) => ({ ...(d.data() as Omit<LaptopSale, "id">), id: d.id }) as LaptopSale)
    .filter((sale) => visibleBranchIds.has(sale.branchId));
  const canSell = isOwner || role === "partner";

  // תקופות תיקון, סיכום ציוד (פריט 16) וציוד שלא הושכר (פריט 46) — קריאה בלבד.
  const visibleLaptopIds = new Set(laptops.map((l) => l.id));
  const repairs = repairsSnap.docs
    .map((d) => ({ ...(d.data() as Omit<LaptopRepair, "id">), id: d.id }) as LaptopRepair)
    .filter((r) => visibleLaptopIds.has(r.laptopId));
  const repairLaptopIds = new Set(openRepairsByLaptop(repairs).keys());
  const allSticks = sticksSnap.docs.map((d) => ({ ...(d.data() as Omit<Stick, "id">), id: d.id }) as Stick);
  const sticks = isOwner ? allSticks : allSticks.filter((s) => s.branchId === myBranchId);
  const rentals = rentalsSnap.docs.map((d) => d.data() as Pick<Rental, "itemId" | "kind" | "startDate" | "status" | "returnDate" | "endDate" | "branchId">);
  const rentedLaptopIds = rentals.filter((r) => r.status === "active" && r.kind === "laptop").map((r) => r.itemId);
  const summaryMap = equipmentSummaryByBranch(laptops, sticks, repairLaptopIds);
  const branchOrder = new Map(branches.map((b, i) => [b.id, i]));
  const summaryRows = Array.from(summaryMap.values()).sort(
    (a, b) => (branchOrder.get(a.branchId) ?? 999) - (branchOrder.get(b.branchId) ?? 999),
  );
  const branchNameById = new Map(branches.map((b) => [b.id, b.name]));
  const branchName = (id: string) => branchNameById.get(id) ?? "-";
  const idleRows = idleEquipment(laptops, sticks, rentals, today);

  // סטיקים עצמאיים פעילים (בלי מחשב) — רשימה נפרדת עם אייקון משלה.
  const standaloneSticks = sticks.filter((s) => isStandaloneStick(s) && isLaptopActive(s));
  const stickDeleteActions = Object.fromEntries(
    standaloneSticks.map((s) => [s.id, deleteStandaloneStickAction.bind(null, s.id)]),
  ) as Record<string, () => void>;

  const deleteActions = Object.fromEntries(
    laptops.map((l) => [l.id, deleteLaptopAction.bind(null, l.id)])
  ) as Record<string, () => void>;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="flex items-center gap-1.5 text-[21px] font-extrabold text-ink">
          <LaptopIcon className="h-4 w-4" />
          {"מלאי מחשבים"}
        </h1>
        <div className="flex items-center gap-2">
          {isOwner && <LaptopRenameTool branchNames={Object.fromEntries(branches.map((b) => [b.id, b.name]))} />}
          {isOwner && (
            <form action={syncAllSticksAction}>
              <button
                type="submit"
                className="rounded-[10px] border border-card-border bg-white px-4 py-2 text-xs font-bold text-ink hover:bg-[#f4f6f9]"
                title="יוצר סטיק להשכרה לכל מחשב שעדיין אין לו סטיק תואם (גם אם 'יש סטיק משוייך' לא סומן - זה יסומן אוטומטית)"
              >
                יצירת סטיקים לכל המחשבים
              </button>
            </form>
          )}
          <Link
            href="/dashboard/rentals/laptops/new"
            className="rounded-[10px] bg-gradient-to-br from-teal to-teal-light px-5 py-2 text-sm font-bold text-white shadow-primary transition hover:opacity-90"
          >
            + הוסף מחשב
          </Link>
          <Link
            href="/dashboard/rentals/sticks/new"
            className="flex items-center gap-1 rounded-[10px] border border-indigo-200 bg-white px-4 py-2 text-sm font-bold text-indigo-700 transition hover:bg-indigo-50"
            title="סטיק שמוחזק בסניף בלי מחשב משויך"
          >
            <Usb className="h-4 w-4" />
            הוסף סטיק (בלי מחשב)
          </Link>
        </div>
      </div>

      {searchParams?.synced !== undefined && (
        <div className="mb-4 rounded-card border border-teal bg-teal-bg p-3 text-sm font-semibold text-teal-dark">
          {Number(searchParams.synced) > 0
            ? `נוצרו ${searchParams.synced} סטיקים חדשים להשכרה.`
            : "לכל המחשבים כבר יש סטיק להשכרה - אין מה לעדכן."}
        </div>
      )}

      {searchParams?.stickError === "has-rentals" && (
        <div className="mb-4 rounded-card border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
          אי אפשר למחוק סטיק שיש לו השכרות — יש להוציא אותו מהסניף במקום (ההיסטוריה והכנסות נשמרות).
        </div>
      )}

      <EquipmentSummary rows={summaryRows} branchName={branchName} showBranches={isOwner} />

      <LaptopsList
        laptops={laptops}
        branches={branches}
        isOwner={isOwner}
        canDelete={role === "owner"}
        canSell={canSell}
        deleteActions={deleteActions}
        expensesByBranch={expensesByBranch}
        sales={sales}
        initialBranchIds={isOwner && searchParams?.branch ? [searchParams.branch] : []}
        repairs={repairs}
        rentedLaptopIds={rentedLaptopIds}
      />

      <StandaloneSticksList
        sticks={standaloneSticks}
        branches={branches}
        isOwner={isOwner}
        deleteActions={stickDeleteActions}
      />

      <IdleEquipmentList
        rows={idleRows}
        branchName={branchName}
        showBranches={isOwner}
        repairLaptopIds={repairLaptopIds}
      />
    </div>
  );
}
