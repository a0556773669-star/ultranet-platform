/**
 * יעדים וכללי תקציב לסניפי השכרת ניידים — תפוסה ופרסום. קבועים טהורים, בלי תלות בנתונים.
 *
 * ── יעד תפוסה ──
 * יעד ראשי אחד לכולם (`OCCUPANCY_TARGET`, 55%). מי שמתחתיו — אדום.
 * בנוסף לכל סניף **יעד אישי אוטומטי**: מי שרחוק מהיעד מקבל יותר זמן להגיע אליו. הקצב קבוע —
 * `OCCUPANCY_MONTHLY_STEP` (5 נקודות אחוז בחודש) — ולכן יעד החודש של סניף = התפוסה בחודש שקדם לו
 * + 5 נקודות, עד תקרה של היעד הראשי. מספר החודשים עד היעד = הפער ÷ 5 (מעוגל למעלה).
 * סניף שלא היה לו חודש קודם עם ימי זמינות — אין לו יעד אישי (רק הראשי).
 *
 * ── תקציב פרסום ──
 * בשני החודשים הראשונים של סניף — פרסום באישור המזכירה בלבד (אין תקרה מספרית, והמסך מסמן "באישור").
 * מהחודש השלישי: עד `AD_BUDGET_PER_COMPUTER` ₪ לחודש לכל מחשב בסניף (סניף עם 10 מחשבים — עד 1,000 ₪).
 * הסכום הוא כל הוצאת הפרסום (לא רק חלק מסוים בה); חריגה מסומנת באדום.
 */

export const OCCUPANCY_TARGET = 0.55;
export const OCCUPANCY_MONTHLY_STEP = 0.05;
export const AD_BUDGET_PER_COMPUTER = 100;
export const AD_APPROVAL_MONTHS = 2;

/** היעד האישי לחודש, מהתפוסה של החודש הקודם. null = אין חודש קודם להתבסס עליו. */
export function personalOccupancyTarget(prevMonthOccupancy: number | null): number | null {
  if (prevMonthOccupancy === null) return null;
  return Math.min(OCCUPANCY_TARGET, prevMonthOccupancy + OCCUPANCY_MONTHLY_STEP);
}

/** כמה חודשים נשארו עד היעד הראשי בקצב הקבוע. 0 = כבר בו או מעליו. */
export function monthsToOccupancyTarget(occupancy: number | null): number | null {
  if (occupancy === null) return null;
  const gap = OCCUPANCY_TARGET - occupancy;
  return gap <= 0 ? 0 : Math.ceil(gap / OCCUPANCY_MONTHLY_STEP - 1e-9);
}

/**
 * האם שורת הוצאה היא פרסום. בנתונים הקיימים הקטגוריה היא "שיווק ופרסום" (בחלק מהשורות הישנות אין
 * קטגוריה או "אחר"), ובקוד הקטגוריות החדש "פרסום ושיווק" — לכן בודקים את שתיהן, ובנוסף את התיאור.
 */
export function isAdvertisingExpense(desc: string | undefined, category: string | undefined): boolean {
  if (category === "שיווק ופרסום" || category === "פרסום ושיווק") return true;
  return !!desc && desc.includes("פרסום");
}

/** אינדקס החודשים בין שני חודשי YYYY-MM (חיובי = `month` אחרי `start`). */
export function monthsSince(start: string, month: string): number {
  const [sy, sm] = start.split("-").map(Number) as [number, number];
  const [y, m] = month.split("-").map(Number) as [number, number];
  return (y - sy) * 12 + (m - sm);
}

/** האם החודש הוא אחד משני חודשי ההפעלה הראשונים (או לפני תחילת הפעילות) — פרסום באישור בלבד. */
export function isAdApprovalMonth(branchStartMonth: string | null, month: string): boolean {
  if (!branchStartMonth) return true;
  return monthsSince(branchStartMonth, month) < AD_APPROVAL_MONTHS;
}
