import { notFound } from "next/navigation";
import { Usb } from "lucide-react";
import { requireModuleAccess } from "@/lib/perms";
import { getAdminFirestore } from "@/lib/firebase-admin";
import type { Branch, Stick } from "@ultranet/shared-types";
import { isStandaloneStick } from "@/lib/laptop-names";
import { StickForm } from "../../laptops/stick-form";
import { updateStandaloneStickAction } from "../../laptops/actions";

export default async function EditStandaloneStickPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams?: { error?: string };
}) {
  const session = await requireModuleAccess("rentals");
  const isOwner = session.user?.role === "owner";
  const db = getAdminFirestore();
  const doc = await db.collection("n_sticks").doc(params.id).get();
  if (!doc.exists) notFound();
  const stick = { ...(doc.data() as Omit<Stick, "id">), id: doc.id } as Stick;
  // סטיק שמשויך למחשב נערך דרך המחשב שלו.
  if (!isStandaloneStick(stick)) notFound();
  if (!isOwner && stick.branchId !== session.user?.branchId) notFound();

  const branchesSnap = await db.collection("n_branches").where("branchType", "==", "rentals").get();
  const allBranches = branchesSnap.docs.map((d) => ({ ...(d.data() as Omit<Branch, "id">), id: d.id }) as Branch);
  const branchPricing = Object.fromEntries(allBranches.map((b) => [b.id, b.rentalPricing]));
  const branches = isOwner ? allBranches.filter((b) => !b.deleted || b.id === stick.branchId) : [];

  return (
    <div className="max-w-xl">
      <h1 className="mb-4 flex items-center gap-1.5 text-[21px] font-extrabold text-ink">
        {`עריכת ${stick.name}`}
        <Usb className="h-4 w-4" />
      </h1>
      {searchParams?.error === "missing" && (
        <div className="mb-4 rounded-card border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
          חובה למלא מספר סטיק לפני השמירה.
        </div>
      )}
      {searchParams?.error === "duplicate" && (
        <div className="mb-4 rounded-card border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
          כבר יש בסניף הזה סטיק עצמאי פעיל עם המספר הזה. יש לבחור מספר אחר.
        </div>
      )}
      <StickForm
        action={updateStandaloneStickAction.bind(null, stick.id)}
        branches={branches}
        isOwner={isOwner}
        initial={stick}
        branchPricing={branchPricing}
        fixedBranchId={stick.branchId}
      />
    </div>
  );
}
