import { Usb } from "lucide-react";
import { requireModuleAccess } from "@/lib/perms";
import { getAdminFirestore } from "@/lib/firebase-admin";
import type { Branch } from "@ultranet/shared-types";
import { StickForm } from "../../laptops/stick-form";
import { createStandaloneStickAction } from "../../laptops/actions";

export default async function NewStandaloneStickPage({
  searchParams,
}: {
  searchParams?: { error?: string };
}) {
  const session = await requireModuleAccess("rentals");
  const isOwner = session.user?.role === "owner";
  const db = getAdminFirestore();
  const branchesSnap = await db.collection("n_branches").where("branchType", "==", "rentals").get();
  const allBranches = branchesSnap.docs
    .map((d) => ({ ...(d.data() as Omit<Branch, "id">), id: d.id }) as Branch)
    .filter((b) => !b.deleted && !b.closedAt);
  const branches = isOwner ? allBranches : [];
  const branchPricing = Object.fromEntries(allBranches.map((b) => [b.id, b.rentalPricing]));

  return (
    <div className="max-w-xl">
      <h1 className="mb-1 flex items-center gap-1.5 text-[21px] font-extrabold text-ink">
        {"סטיק עצמאי חדש"}
        <Usb className="h-4 w-4" />
      </h1>
      <p className="mb-4 text-xs text-muted">סטיק שמוחזק בסניף בלי מחשב משויך — מושכר לבד.</p>
      {searchParams?.error === "missing" && (
        <div className="mb-4 rounded-card border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
          חובה לבחור סניף ולמלא מספר סטיק לפני השמירה.
        </div>
      )}
      {searchParams?.error === "duplicate" && (
        <div className="mb-4 rounded-card border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
          כבר יש בסניף הזה סטיק עצמאי פעיל עם המספר הזה. יש לבחור מספר אחר.
        </div>
      )}
      {searchParams?.error === "no-branch" && (
        <div className="mb-4 rounded-card border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
          לחשבון שלך לא משוייך סניף. פנה לבעלים כדי שישייך לך סניף בעמוד המשתמשים.
        </div>
      )}
      <StickForm
        action={createStandaloneStickAction}
        branches={branches}
        isOwner={isOwner}
        branchPricing={branchPricing}
        fixedBranchId={session.user?.branchId ?? undefined}
      />
    </div>
  );
}
