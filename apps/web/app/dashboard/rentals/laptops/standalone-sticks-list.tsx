"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Usb } from "lucide-react";
import type { Branch, Stick } from "@ultranet/shared-types";
import { effectiveStickRates } from "@/lib/rental-pricing";
import { useToast } from "@/lib/toast";
import { removeStandaloneStickAction } from "./actions";
import { DeleteLaptopButton } from "./delete-button";

const TH = "px-3 py-2 text-right text-[11px] font-bold uppercase tracking-wide text-muted whitespace-nowrap";
const TD = "px-3 py-2 whitespace-nowrap text-[13px]";

/**
 * סטיקים עצמאיים — סטיק בלי מחשב משויך. אייקון שונה (USB) מסטיק של מחשב (Wifi), כדי שיראו
 * במבט שזה סטיק לבד. לא נספרים כמחשב במעקב הרווח למחשב.
 */
export function StandaloneSticksList({
  sticks,
  branches,
  isOwner,
  deleteActions,
}: {
  sticks: Stick[];
  branches: Branch[];
  isOwner: boolean;
  deleteActions: Record<string, () => void>;
}) {
  const router = useRouter();
  const { showSuccess, showError, toastNode } = useToast();
  if (sticks.length === 0) return null;
  const branchName = (id: string) => branches.find((b) => b.id === id)?.name ?? "-";
  const sorted = [...sticks].sort((a, b) => a.name.localeCompare(b.name, "he", { numeric: true }));

  return (
    <div className="mt-4">
      <h2 className="mb-2 flex items-center gap-1.5 text-sm font-extrabold text-ink">
        <Usb className="h-4 w-4 text-indigo-600" />
        {`סטיקים עצמאיים — בלי מחשב (${sticks.length})`}
      </h2>
      <div className="overflow-hidden rounded-card border border-card-border bg-white shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr className="border-b border-card-border bg-[#f4f6f9]">
                <th className={TH}>שם</th>
                {isOwner && <th className={TH}>סניף</th>}
                <th className={TH}>סים</th>
                <th className={TH}>יום ראשון / נוסף</th>
                <th className={TH}>שבוע</th>
                <th className={TH}>חודש</th>
                <th className={TH}></th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {sorted.map((s, idx) => {
                const eff = effectiveStickRates(s, branches.find((b) => b.id === s.branchId)?.rentalPricing);
                const del = deleteActions[s.id];
                return (
                  <tr key={s.id} className={idx % 2 === 1 ? "bg-[#fafbfc]" : "bg-white"}>
                    <td className={`${TD} font-bold text-ink`}>
                      <Link href={`/dashboard/rentals/sticks/${s.id}`} className="flex items-center gap-1.5 hover:underline">
                        <Usb className="h-3.5 w-3.5 text-indigo-600" />
                        {s.name}
                      </Link>
                    </td>
                    {isOwner && <td className={`${TD} text-muted`}>{branchName(s.branchId)}</td>}
                    <td className={`${TD} text-muted`}>{s.sim || "—"}</td>
                    <td className={TD}>
                      {eff.day1 > 0 ? `₪${eff.day1}` : "—"} / {eff.day3plus > 0 ? `₪${eff.day3plus}` : "—"}
                    </td>
                    <td className={TD}>{(eff.weekPrice ?? 0) > 0 ? `₪${eff.weekPrice}` : "—"}</td>
                    <td className={TD}>{(eff.monthPrice ?? 0) > 0 ? `₪${eff.monthPrice}` : "—"}</td>
                    <td className={TD}>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/dashboard/rentals/sticks/${s.id}`}
                          className="rounded-lg border border-card-border bg-white px-3 py-1.5 text-xs font-bold text-ink hover:bg-[#f4f6f9]"
                        >
                          עריכה
                        </Link>
                        {isOwner && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (!confirm(`להוציא את ${s.name} מהסניף? ההשכרות וההכנסות שלו נשארות.`)) return;
                              const r = await removeStandaloneStickAction(s.id, new Date().toISOString().slice(0, 10));
                              if (r.ok) {
                                showSuccess(r.message);
                                router.refresh();
                              } else showError(r.message);
                            }}
                            className="rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-xs font-bold text-amber-700 hover:bg-amber-50"
                          >
                            הוצאה
                          </button>
                        )}
                        {isOwner && del && <DeleteLaptopButton action={del} />}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {toastNode}
    </div>
  );
}
