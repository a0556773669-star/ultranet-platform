import { Compass } from "lucide-react";
import type { StoreSpec } from "@ultranet/shared-types";
import { requireModuleAccess, currentModuleScope } from "@/lib/perms";
import { estimateRange, loadPriceGuide } from "@/lib/store-price-guide";
import {
  accessoryRange,
  roundTen,
  STORE_STANDARD_BAG_ILS,
} from "@/lib/store-pricing";
import { storageLabel } from "@/lib/store-wizard";
import { StoreTabs } from "../store-tabs";

export const dynamic = "force-dynamic";

/** כיוון מחירים: סקירה קבועה (ללא AI וללא עלות) - הטווחים מחושבים מהמחירון היומי באותו חישוב של היועץ. */
const MODELS: {
  label: string;
  spec: StoreSpec;
  suits: string;
  notes: string;
}[] = [
  {
    label: "נייד בסיסי",
    spec: {
      kind: "laptop",
      cpu: "i3",
      ramGb: 8,
      storageGb: 256,
      screenInches: 15.6,
      touch: false,
    },
    suits: "חידושי תורה, Word, מיילים, גלישה ב-Chrome",
    notes: "הכי חסכוני. מספיק למי שעובד בתוכנה אחת-שתיים בכל פעם",
  },
  {
    label: "נייד משרדי",
    spec: {
      kind: "laptop",
      cpu: "i5",
      ramGb: 16,
      storageGb: 512,
      screenInches: 15.6,
      touch: false,
    },
    suits: "Office מלא, Excel כבד, הנהלת חשבונות, כמה תוכנות פתוחות יחד",
    notes: "הבחירה הנפוצה - נשאר מהיר גם אחרי כמה שנים",
  },
  {
    label: "נייד חזק",
    spec: {
      kind: "laptop",
      cpu: "i7",
      ramGb: 16,
      storageGb: 512,
      screenInches: 15.6,
      touch: false,
    },
    suits: "עריכת תמונות ווידאו, תכנות, תוכנות מקצועיות",
    notes: "למי שעובד קשה על המחשב ורוצה שלא יאט אותו",
  },
  {
    label: "נייח בסיסי",
    spec: { kind: "desktop", cpu: "i3", ramGb: 8, storageGb: 256 },
    suits: "עמדה קבועה בבית או במשרד: מיילים, מסמכים, גלישה",
    notes: "המחשב בלבד - מסך, מקלדת ועכבר בנפרד (ראו שדרוגים)",
  },
  {
    label: "נייח משרדי",
    spec: { kind: "desktop", cpu: "i5", ramGb: 16, storageGb: 512 },
    suits: 'משרד: Office מלא, הנה"ח, כמה חלונות ותוכנות במקביל',
    notes: "יציב ושקט, מתאים לעבודה יומית ארוכה",
  },
  {
    label: "נייח חזק",
    spec: { kind: "desktop", cpu: "i7", ramGb: 16, storageGb: 512 },
    suits: "עבודה כבדה: עריכה, תכנות, תוכנות מקצועיות",
    notes: "יותר כוח וחיים ארוכים יותר מאותו מחשב",
  },
];

const money = (n: number) => n.toLocaleString("he-IL");

export default async function StoreOverviewPage() {
  await requireModuleAccess("store");
  const scope = await currentModuleScope("store");
  const guide = await loadPriceGuide();

  const rows = MODELS.map((m) => ({ ...m, est: estimateRange(m.spec, guide) }));

  const mark = (n: number | undefined) =>
    typeof n === "number" ? roundTen(n) : null;
  const acc = (key: string, name: string) => {
    const low = guide.accessoriesLow[key];
    if (typeof low !== "number") return null;
    const r = accessoryRange(name, low);
    return `${money(roundTen(r.from))}-${money(roundTen(r.to))} ₪`;
  };
  const plus = (n: number | undefined) => {
    const v = mark(n);
    return v ? `+ בערך ${money(v)} ₪` : "לפי בדיקה";
  };

  const upgrades: {
    name: string;
    gives: string;
    price: string;
    scope: string;
  }[] = [
    {
      name: "זיכרון 16GB (במקום 8)",
      gives: "פחות תקיעות עם הרבה לשוניות וקבצים. השדרוג הכי משתלם",
      price: plus(guide.ramAdd["16"]),
      scope: "נייד ונייח",
    },
    {
      name: "זיכרון 32GB",
      gives: "עבודה כבדה: עריכה, תכנות, קבצים גדולים",
      price: plus(guide.ramAdd["32"]),
      scope: "נייד ונייח",
    },
    {
      name: `אחסון ${storageLabel(512)} (במקום 256)`,
      gives: "מקום לספרים, תמונות וקבצים בלי למחוק",
      price: plus(guide.storageAdd["512"]),
      scope: "נייד ונייח",
    },
    {
      name: `אחסון ${storageLabel(1000)}`,
      gives: "ארכיון גדול של קבצים ותמונות",
      price: plus(guide.storageAdd["1000"]),
      scope: "נייד ונייח",
    },
    {
      name: `אחסון ${storageLabel(2000)}`,
      gives: "למי שמחזיק הכול על המחשב",
      price: plus(guide.storageAdd["2000"]),
      scope: "נייד ונייח",
    },
    {
      name: "מסך מגע",
      gives: "נוחות לעבודה עם האצבע או עט",
      price: plus(guide.touchAdd),
      scope: "נייד",
    },
    {
      name: "מסך 17 אינץ'",
      gives: "מסך גדול ונוח לקריאה; המחשב כבד וגדול יותר",
      price: plus(guide.screen17Add),
      scope: "נייד",
    },
    {
      name: "מסך 14 אינץ'",
      gives: "קטן וקל לנשיאה; פחות מקום על המסך",
      price: "בדרך כלל ללא תוספת",
      scope: "נייד",
    },
    {
      name: "מסך עד 24 אינץ'",
      gives: "מסך רגיל לעמדה",
      price: acc("monitor", "מסך") ?? "לפי בדיקה",
      scope: "נייח",
    },
    {
      name: "מסך 27 אינץ'",
      gives: "מסך גדול לעבודה נוחה",
      price: acc("monitor27", "מסך") ?? "לפי בדיקה",
      scope: "נייח",
    },
    {
      name: "מסך מיוחד (מגן עיניים, מט וכו')",
      gives: "נוח לעיניים בעבודה ארוכה",
      price: "המחיר ייבדק",
      scope: "נייח",
    },
    {
      name: "מקלדת ועכבר אלחוטיים",
      gives: "בלי חוטים על השולחן",
      price: acc("keyboardMouse", "מקלדת ועכבר") ?? "לפי בדיקה",
      scope: "נייח",
    },
    {
      name: `תיק (15 / 15.6 / 16 אינץ')`,
      gives: "תיק למחשב נייד, בלי רווח",
      price: `${money(STORE_STANDARD_BAG_ILS)} ₪ קבוע`,
      scope: "נייד",
    },
    {
      name: "תיק ל-14 אינץ' או דגם מסוים",
      gives: "תיק ספציפי לפי בקשת הלקוח, בלי רווח",
      price: "המחיר ייבדק",
      scope: "נייד",
    },
  ];

  const th =
    "border-b border-card-border bg-[#f4f6f9] px-3 py-2 text-right text-xs font-bold text-muted";
  const td =
    "border-b border-card-border px-3 py-2.5 align-top text-sm text-ink";

  return (
    <div>
      <h1 className="mb-4 flex items-center gap-1.5 text-[21px] font-extrabold text-ink">
        <Compass className="h-5 w-5" />
        כיוון מחירים
      </h1>
      <StoreTabs isOwner={Boolean(scope?.isOwner)} />

      <p className="mb-4 max-w-3xl text-sm text-muted">
        סקירה מהירה לפני שמדברים עם הלקוח. המחירים הם <b>כיוון בלבד</b> (הערכה
        לפי מחירי השוק היום) - המחיר המדויק ללקוח מגיע מהיועץ אחרי בדיקת מלאי.
      </p>

      <h2 className="mb-2 text-base font-bold text-ink">סוגי מחשבים</h2>
      <div className="card mb-6 overflow-x-auto !p-0">
        <table className="w-full min-w-[640px] border-collapse">
          <thead>
            <tr>
              <th className={th}>דגם</th>
              <th className={th}>מפרט</th>
              <th className={th}>מתאים ל</th>
              <th className={th}>כיוון מחיר</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <td className={`${td} font-bold`}>
                  {r.label}
                  <span className="mt-0.5 block text-xs font-normal text-muted">
                    {r.notes}
                  </span>
                </td>
                <td className={`${td} text-xs`}>
                  מעבד {r.spec.cpu} · {r.spec.ramGb}GB ·{" "}
                  {storageLabel(r.spec.storageGb ?? 256)} SSD
                  {r.spec.kind === "laptop"
                    ? ` · ${r.spec.screenInches}"`
                    : " · המחשב בלבד"}
                </td>
                <td className={td}>{r.suits}</td>
                <td
                  className={`${td} whitespace-nowrap font-bold text-teal-dark`}
                >
                  {r.est
                    ? `${money(r.est.fromILS)}-${money(r.est.toILS)} ₪`
                    : "לפי בדיקה"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mb-2 text-base font-bold text-ink">
        אפשרויות שדרוג וציוד
      </h2>
      <div className="card overflow-x-auto !p-0">
        <table className="w-full min-w-[640px] border-collapse">
          <thead>
            <tr>
              <th className={th}>שדרוג</th>
              <th className={th}>מה זה נותן</th>
              <th className={th}>למי</th>
              <th className={th}>תוספת</th>
            </tr>
          </thead>
          <tbody>
            {upgrades.map((u) => (
              <tr key={u.name}>
                <td className={`${td} font-bold`}>{u.name}</td>
                <td className={td}>{u.gives}</td>
                <td className={`${td} whitespace-nowrap text-xs`}>{u.scope}</td>
                <td
                  className={`${td} whitespace-nowrap font-bold text-teal-dark`}
                >
                  {u.price}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 max-w-3xl text-xs text-muted">
        כל המחשבים מדור 12 ומעלה, חדשים. נייד: מסך 15.6 אינץ&apos; ובלי מסך מגע אלא
        אם נאמר אחרת. המחירים משתנים עם השוק.
      </p>
    </div>
  );
}
