// Shared domain types - mirrors the existing Firestore schema used by app.html.
// IMPORTANT: keep collection names and field names in sync with the live app.
// Do not rename fields here without also updating app.html and Firestore data.

export type BranchType = "computers" | "rentals" | "coworking";
export type UserRole = "owner" | "partner" | "employee";
export type CollectionProvider =
    | "manual"
  | "nedarim_plus"
  | "tranzila"
  | "cardcom"
  | "payplus"
  | "meshulam"
  | "other";
export type ReceiptsProvider = "none" | "icount" | "green_invoice" | "ezcount";
export type DepositsTo = "owner" | "branch";
export type RouteStatus = "not_connected" | "connected" | "paused";

/** collection: n_branches */
/**
 * מחירון ברירת המחדל של סניף השכרות (`n_branches.rentalPricing`).
 * מוגדר פעם אחת לסניף, וכל מחשב/סטיק בסניף יורש ממנו כל מחיר שלא הוזן לו ידנית.
 * 0 = לא הוגדר.
 */
export interface BranchRentalPricing {
  laptop: {
    dayPrice: number;
    weekPrice: number;
    monthPrice: number;
    /** מחירי "בלי סטיק"; 0 = כמו המחיר עם סטיק */
    noInternetDayPrice: number;
    noInternetWeekPrice: number;
    noInternetMonthPrice: number;
  };
  stick: {
    day1: number;
    /** 0 = כמו המחיר היומי השוטף (day3plus) */
    day2: number;
    day3plus: number;
    weekPrice: number;
    monthPrice: number;
  };
}

/** שורה אחת בפירוט עלות ההקמה של חדר מחשבים (מוטמעת בתוך מסמך `n_branches`). */
export interface SetupCostItem {
  /** תיאור ההוצאה, למשל "12 מחשבים" או "ריהוט" */
  label: string;
  amount: number;
}

export interface Branch {
    id: string;
    name: string;
    location?: string;
    phone?: string;
    founded?: string; // ISO date
  /** תאריך פתיחת הסניף (ISO date). כל חישוב הכנסות/הוצאות של הסניף מתחיל מהחודש הזה בלבד -
   *  חודשים שלפניו מוצגים ריקים ולא נסגר עליהם קיזוז מול השותף. כשלא הוגדר, המערכת נופלת
   *  ל-`founded`, ואם גם הוא ריק - לחודש הראשון שיש בו נתון אמיתי בסניף. סניף שאין בו לא תאריך
   *  ולא נתונים נחשב "טרם נפתח" ולא נוצרת לו שום שורת עלות מהתעריפון. */
  openedAt?: string;
  /** "הסניף עדיין לא התחיל לפעול" - סימון ידני שגובר על הכל: גם אם כבר הוזנו לסניף נתונים
   *  (מחשבים, הוצאה בודדת, שורה שנרשמה בטעות), הוא לא נכנס לשום חישוב ואין לו העברה לבעלים,
   *  עד שמורידים את הסימון. נועד לסניף שנפתח על הנייר אבל טרם התחיל לעבוד. */
  notStarted?: boolean;
  branchType: BranchType;
    isMine: boolean;
    partnerName?: string;
    partnerEmail?: string;
    myPct: number;
    partnerPct: number;
  parentPct?: number;
  /** סך עלות ההקמה של החדר. כשיש `setupItems` זהו בדיוק סכום השורות שלהן - השדה נשמר כמספר
   *  מוכן כדי שכל מי שקורא אותו היום (תחזית ההון ב-tx-data, מסך ההשקעה מול הרווח) ימשיך
   *  לעבוד בלי לדעת על הפירוט. חדר ישן שיש לו רק מספר בלי פירוט נשאר תקף. */
  setupCost?: number;
  /** פירוט עלות ההקמה: שורה לכל הוצאה (מה נקנה וכמה). ריק/חסר = לא הוזן פירוט ו-`setupCost`
   *  הוא מספר שהוזן ידנית. */
  setupItems?: SetupCostItem[];
  /** האם עלות ההקמה של הסניף נספרת בהנה"ח הראשית.
   *
   *  **ברירת המחדל כאן הפוכה מ-`countsToMain` הרגיל**: `undefined` = כן נספר. זה מכוון ולא
   *  פליטה. הדגל הרגיל מתחיל כבוי כדי ששורות שהוזנו לפני שהוא נולד לא ייסחפו לספר הראשי
   *  בדיעבד; לעלות הקמה אין "שורות שהוזנו" - יש שדה אחד לסניף, גלוי בטופס, והבעלים ביקש
   *  במפורש שעלויות ההקמה ייכנסו לראשי. הכיבוי כאן הוא ההחרגה, לא ההצטרפות.
   *  הקריאה עוברת תמיד דרך `setupCostCountsToMain()` ב-`apps/web/lib/counts-to-main.ts`. */
  setupCountsToMain?: boolean;
    notes?: string;
    /** sub-branch model: set when this branch rolls up under a head partner's branch */
  parentBranchId?: string | null;
  collectionRouteId?: string | null;
  allowCollection?: boolean;
  allowReceipts?: boolean;
  /** rentals branches only: default price list every laptop/stick in the branch inherits */
  rentalPricing?: BranchRentalPricing;
  /** soft-delete: "deleting" a branch sets this instead of removing the Firestore doc, so its
   *  accounting history (expenses/transfers/income already tied to its branchId) stays intact
   *  and resolvable by name. Every active-branch query in the app must filter this out; only the
   *  accounting history view intentionally includes deleted branches. */
  deleted?: boolean;
  deletedAt?: string;
  /**
   * מדיניות התשלום של הסניף (פרק יד׳) - who fronts the cash for each recurring cost category.
   *
   * The branch manager enters FACTS (what, how much, when, the receipt); who pays is a TERM of
   * the agreement and is derived from here, never typed per expense. Moving the decision up to
   * the branch is what makes 30 branches comparable: the split stops depending on who happened
   * to type the row.
   */
  expensePolicy?: Partial<Record<ExpensePolicyKey, "owner" | "partner">>;
  /**
   * התאריך שבו הסניף הפסיק לפעול (פרק טו׳). NOT the same as `deletedAt`, which is when someone
   * got around to pressing "delete": a branch that closed on 15 July and was only marked deleted
   * in September must stop accruing from July, or it collects two months of internet, filtering
   * and advertising it never used - the same failure `openedAt` already fixed at the other end.
   */
  closedAt?: string;
}

/**
 * The recurring cost categories a branch can have a payment policy for. Deliberately a closed
 * list: it is the vocabulary of the agreement with a branch, not free text.
 */
export type ExpensePolicyKey = "ads" | "internet" | "filtering" | "rent" | "electricity" | "print";

/** מפתחות ההרשאה למודולים. משוכפל כטיפוס נגזר ב-`apps/web/lib/perms.ts` (`PermKey`). */
export type PermissionKey =
  | "branches"
  | "computers"
  | "rentals"
  | "coworking"
  | "accounting"
  | "tasks"
  | "charging"
  | "store"
  | "duxus"
  | "investment";

/**
 * כובע אחד של משתמש: תפקיד בסניף מסוים, עם ההרשאות שנלוות לתפקיד הזה.
 *
 * הסיבה שזה קיים: אותו אדם יכול להיות שותף שמנהל סניף השכרות **וגם** עובד תחזוקה בחדר
 * מחשבים. עד כה `AppUser` החזיק `role` אחד ו-`branchId` אחד, ולכן אי אפשר היה לבטא את זה
 * בלי לבחור איזה מהשניים "מנצח" — ובחירה כזו תמיד נותנת לו או יותר מדי (תפקיד שותף בחדר
 * המחשבים) או פחות מדי (הוא לא מגיע לסניף השני בכלל).
 *
 * `branchType` נשמר על השיוך עצמו ולא נקרא מ-`n_branches` בכל בקשה: הוא מה שמאפשר להכריע
 * **איזה כובע חל באיזה מודול** בלי שאילתה נוספת בכל רינדור. הוא דנורמליזציה מכוונת, ומי
 * שמעדכן את סוג הסניף אחראי לשמור עליו מסונכרן (טופס המשתמשים כותב אותו מחדש בכל שמירה).
 */
export interface UserAssignment {
  role: UserRole;
  branchId: string;
  /** סוג הסניף של `branchId` בזמן השמירה — ראה הערת הטיפוס. */
  branchType?: BranchType;
  perms?: Partial<Record<PermissionKey, boolean>>;
}

/** collection: n_users */
export interface AppUser {
    id: string;
    name: string;
    email: string;
    pass: string; // legacy plaintext - replace with proper auth before any customer-facing exposure
  /**
   * **התפקיד הראשי.** נשאר השדה הקנוני של המשתמש גם אחרי שנוסף `assignments`: `app.html`
   * ו-`n_approved_emails` קוראים אותו, ולכן הוא תמיד משקף את `assignments[0]`.
   */
  role: UserRole;
  /** **הסניף הראשי.** `"all"` לבעלים. משקף תמיד את `assignments[0].branchId` — ראה `role`. */
    branchId: string;
  /** **ההרשאות הראשיות.** משקפות תמיד את `assignments[0].perms` — ראה `role`. */
  perms?: Partial<Record<PermissionKey, boolean>>;
  /**
   * כל הכובעים של המשתמש (רשות). חסר או באורך 1 = משתמש עם כובע אחד, בדיוק ההתנהגות
   * ההיסטורית; במקרה כזה `apps/web/lib/perms.ts` גוזר שיוך יחיד מ-`role`/`branchId`/`perms`
   * ואין שום הבדל התנהגותי. שני שיוכים ומעלה = אדם עם כמה תפקידים, וההכרעה איזה מהם חל
   * בכל מודול נעשית לפי `branchType` (ראה `resolveModuleScope`).
   *
   * השדה הזה **מוסיף** ולא מחליף: `role`/`branchId`/`perms` ממשיכים לשקף את השיוך הראשון,
   * כך ש-`app.html` והדאטה הקיים עובדים בלי מיגרציה.
   */
  assignments?: UserAssignment[];
  viewClientBranchIds?: string[];
}

/** collection: n_fixed_expenses */
export interface FixedExpense {
    id: string;
    branchId: string;
    name: string;
    amount?: number;
    variableAmount?: boolean;
    lastAmount?: number;
    startDate: string;
    endDate?: string;
    payer?: string;
  category?: string;
  paidBy?: string;
  owedBy?: string;
  /** ראה `COUNTS_TO_MAIN_DOC` למטה. הוצאה קבועה נספרת מהחודש של `startDate` והלאה. */
  countsToMain?: boolean;
  /**
   * רלוונטי רק כש-`branchId` הוא סנטינל של הוצאה משותפת (`shared-computers` וכו'): רשימת
   * הסניפים שההוצאה באמת מתחלקת ביניהם. שדה חסר (או ריק) = כל סניפי המודול, כולל סניפים
   * שייפתחו בעתיד — זו ההתנהגות ההיסטורית וגם ברירת המחדל. ראה `lib/expense-shared-scope.ts`.
   */
  branchIds?: string[];
  /**
   * **רק כש-`branchId` הוא סנטינל של הוצאה משותפת** (`shared-rentals` וכו'): כמה אחוז
   * מההוצאה על הבעלים, והסניפים שב-`branchIds` מתחלקים בשאר שווה בשווה. זה בדיוק מה
   * ש-`owedBy` לא ידע לבטא — הוא מכיר רק בעלים / שותף / חצי-חצי — ובגללו נולד בשעתו
   * `n_multi_branch_expenses` ככולקשן נפרד.
   *
   * **השדה הזה הוא גם המתג**: קיים = ההוצאה מתחלקת בין הסניפים ונכנסת לספר של כל אחד
   * מהם; חסר = ההתנהגות ההיסטורית של הספר המשותף — ההוצאה נספרת בספר הבעלים בלבד ואינה
   * מגיעה לאף סניף. `owedBy` נקרא רק כשהשדה הזה חסר. ראה `lib/expense-shared-scope.ts`.
   */
  ownerPct?: number;
  /** "עדכון מחיר": השורה הזו נפתחה כגרסה חדשה של השורה `revisedFromId`, שנסגרה בחודש שלפני
   *  `startDate` שלה. לתיעוד בלבד - כל שורה נספרת לבד בתקופה שלה. ראו `lib/fixed-expense-revision.ts`. */
  revisedFromId?: string;
}

/** collection: n_var_expenses */
export interface VariableExpense {
    id: string;
    branchId: string;
    amount: number;
    desc: string;
    category?: string;
    payer?: string;
  paidBy?: string;
  owedBy?: string;
    date: string;
    month: string; // YYYY-MM
  /** ראה `COUNTS_TO_MAIN_DOC` למטה. */
  countsToMain?: boolean;
  /** id of the matching n_ah_expenses doc auto-created for the owner's economic burden
   *  (ownerExpenseBurden of amount/owedBy) when this expense was added; undefined if the
   *  owner's burden was 0 (e.g. owedBy === "partner"). Deleted together with this expense. */
  linkedAhExpenseId?: string;
  /** כמו ב-`FixedExpense`: הסניפים שהוצאה משותפת מתחלקת ביניהם. חסר = כל סניפי המודול. */
  branchIds?: string[];
  /**
   * **רק כש-`branchId` הוא סנטינל של הוצאה משותפת** (`shared-rentals` וכו'): כמה אחוז
   * מההוצאה על הבעלים, והסניפים שב-`branchIds` מתחלקים בשאר שווה בשווה. זה בדיוק מה
   * ש-`owedBy` לא ידע לבטא — הוא מכיר רק בעלים / שותף / חצי-חצי — ובגללו נולד בשעתו
   * `n_multi_branch_expenses` ככולקשן נפרד.
   *
   * **השדה הזה הוא גם המתג**: קיים = ההוצאה מתחלקת בין הסניפים ונכנסת לספר של כל אחד
   * מהם; חסר = ההתנהגות ההיסטורית של הספר המשותף — ההוצאה נספרת בספר הבעלים בלבד ואינה
   * מגיעה לאף סניף. `owedBy` נקרא רק כשהשדה הזה חסר. ראה `lib/expense-shared-scope.ts`.
   */
  ownerPct?: number;
  /** ראה `RecurringPurchaseType`: מסמן שהרכישה הזו היא עוד קנייה של אותו מוצר חוזר. */
  expenseTypeId?: string;
}

/**
 * collection: n_branch_income (manual/rental/coworking income entries for partner branches).
 * Also used for:
 *  - rentals branches: owner-only manual income log (/dashboard/rentals/expenses/[id]) that IS
 *    merged into the branch's real income figures/partner-settlement calc
 *    (computeBranchFinancials, lib/branch-accounting-data.ts) exactly like a real rental
 *    payment - `collectedByOwner` says who currently holds that cash, same meaning as a real
 *    rental's payment method/route for that calc.
 *  - computer-room branches' monthly income tracking row (/dashboard/computer-rooms-accounting):
 *    one manual row per branch per month, purely for viewing setup-investment vs. profit per
 *    branch - NOT merged into any calculation there.
 * Deliberately NEVER written to n_ah_income in either case - it does not reconcile into the main
 * ledger or the home dashboard totals.
 */
export interface BranchIncome {
    id: string;
    branchId: string;
    amount: number;
    desc: string;
    date: string;
    month: string;
    collectionRouteId?: string | null;
    paymentMethod?: string;
    /** rentals only: true if the owner already personally holds this cash (mirrors
     *  isCollectedByOwner for real rentals) - affects the partner-settlement direction. */
    collectedByOwner?: boolean;
    /** computer rooms only: how the row got here. Absent (=== manual) on every row typed into
     *  the form, `import` on a row created from an uploaded monthly-income spreadsheet. The
     *  import is idempotent per month by rewriting only its own rows, so a hand-typed row for
     *  the same month is never touched by a re-upload - hence the marker rather than a date
     *  match. It also lets the whole import be cleared in one action once the historical
     *  back-fill is done. */
    source?: "manual" | "import";
}

/** collection: n_tasks */
export interface Task {
    id: string;
    branchId: string;
    name: string;
    due?: string;
    urgency?: "low" | "med" | "high";
    recurrence?: "none" | "weekly" | "monthly";
    done: boolean;
}

/** collection: n_sub_locations */
export interface SubLocation {
    id: string;
    branchId: string;
    name: string;
}

/** collection: n_devices */
export interface Device {
    id: string;
    branchId: string;
    number: string;
    name: string;
    user?: string;
    pass?: string;
}

/** collection: n_laptops */
export interface Laptop {
    id: string;
    branchId: string;
    name: string;
    dayPrice: number;
    weekPrice: number;
    monthPrice: number;
  hasStick?: boolean;
  simNumber?: string;
  /** legacy: true אם הוגדרו למחשב מחירי "בלי סטיק". נגזר אוטומטית בשמירה; התמחור עצמו
   *  מסתמך על ערכי `noInternet*` ולא על הדגל הזה. */
  altPricing?: boolean;
  noInternetDayPrice?: number;
  noInternetWeekPrice?: number;
  noInternetMonthPrice?: number;
  /** ISO date - when this computer was added; used for per-computer profit tracking */
  addedDate?: string;
  /** true if a partner (not the owner) gets a cut of this specific computer's rental income */
  hasPartner?: boolean;
  /** free text - who the partner is; falls back to a generic label in the settlement report if empty */
  partnerName?: string;
  /** percent of this computer's (and its linked stick's) rental income owed to the partner; defaults to 15 */
  partnerPct?: number;
  /** n_items doc id of the physical machine this catalogue entry stands for (שכבה 2).
   *  Set when the computer was shipped to the branch from a real purchase; that item carries the
   *  real `unitCost`. Unset for computers registered before the asset layer existed - those are
   *  listed as "מחשב בלי רכישה משויכת" on the integrity screen. */
  itemId?: string;
  /** מספר המחשב. השם נגזר ממנו תמיד: "מחשב 145", ובמחשב גרפיקה "מחשב 56 גרפיקה"
   *  (`laptopDisplayName`, `apps/web/lib/laptop-names.ts`). חסר = מחשב שנרשם לפני הכלל ועוד לא
   *  עבר האחדת שמות - `name` שלו הוא עדיין טקסט חופשי. */
  number?: number;
  /** מחשב גרפיקה: משנה את השם ("... גרפיקה") ואת עלות ההוספה שנזקפת לסניף
   *  (`n_laptop_cost_rates`, `kind: "graphics"`). */
  isGraphics?: boolean;
  /** מצב המחשב. חסר = `active`. מחשב שנמכר או הוצא מהסניף **לא נמחק** - הוא נשאר במסמך כדי
   *  שההשכרות שלו, העלות שנזקפה לסניף ומספר המחשבים בחודשים שעברו יישארו נכונים; הוא רק
   *  יוצא מכל רשימה פעילה (לוח ההשכרות, השכרה חדשה, מלאי, ספירת מחשבים מהחודש שאחרי). */
  status?: LaptopStatus;
  /** ISO date. מתי יצא מהסניף (מכירה או הוצאה). נספר במעקב עד סוף החודש הזה כולל. */
  endedAt?: string;
  /** הוצאה (לא מכירה): הערה חופשית של הבעלים - לאן לקח את המחשב. */
  endNote?: string;
  /** `"branch_closed"` = המחשב הוצא כי הסניף נסגר (`closeBranch`), ולא ידנית. "פתיחה מחדש" של
   *  הסניף מחזירה בדיוק את המחשבים האלה. */
  endReason?: LaptopEndReason;
}

export type LaptopEndReason = "branch_closed";

export type LaptopStatus = "active" | "sold" | "removed";

/**
 * collection: n_laptop_sales — מכירת מחשב מתוך סניף השכרות.
 *
 * **המכירה כולה של הבעלים (100%)**: המחיר לא מתחלק עם השותף ולא נכנס לאחוזים מהברוטו. השותף
 * הוא שמחזיק בכסף (הוא מכר), ולכן המחיר נוסף **במלואו** להתחשבנות החודשית שלו מול הבעלים -
 * "צריך להעביר" של אותו חודש (`computeBranchFinancials`, `lib/branch-accounting-data.ts`).
 * לא נכתב ל-`n_ah_income`: לספר הראשי הוא מגיע רק כשהבעלים מסמן שההעברה החודשית בוצעה.
 */
export interface LaptopSale {
  id: string;
  branchId: string;
  laptopId: string;
  /** השם בזמן המכירה - המחשב עצמו עוד עשוי לעבור שינוי שם */
  laptopName: string;
  /** ISO date */
  date: string;
  /** YYYY-MM */
  month: string;
  /** המחיר הכולל של כל מה שנמכר יחד */
  price: number;
  /** מה נמכר יחד עם העסקה */
  items: LaptopSaleItems;
  /** רק כשנמכר סים: האם הסים הועבר על שם הקונה */
  simTransferred?: boolean;
  /** רק כשנמכר סים: האם נטפרי הועבר על שם הקונה */
  netfreeTransferred?: boolean;
  buyerName?: string;
  notes?: string;
  createdAt: string;
  createdBy?: string;
}

export interface LaptopSaleItems {
  laptop: boolean;
  charger: boolean;
  stick: boolean;
  sim: boolean;
  bag: boolean;
}

/**
 * collection: n_laptop_repairs — **תקופת תיקון של מחשב נייד** (2026-10, אפיון שדרוג v2 סעיף 5).
 *
 * לא כל דיווח תקלה פותח תיקון: רק הפעולה המפורשת "הוצאת מחשב לתיקון" יוצרת מסמך כאן, ו"חזר
 * מתיקון" ממלא את `to` + `closedAt`/`closedBy`. כל תקופה היא מסמך נפרד — מחשב שנשלח לתיקון
 * שלוש פעמים מחזיק שלושה מסמכים, ולא נמחקים. תקופה בלי `to` = **פתוחה**: המחשב לא ניתן
 * להשכרה חדשה (`createRentalAction`) ומוצג "בתיקון". השכרה פעילה לא מסתיימת מתיקון — פתיחת
 * תיקון נחסמת כל עוד יש למחשב השכרה פעילה.
 *
 * גבול יום: המחשב לא זמין ביום `from`, וזמין שוב ביום `to` (ראו `lib/equivalent-computers.ts`).
 * אין תאריך חזרה צפוי ואין עלות תיקון — נדחו במפורש (פריטים 13/14 באפיון ההמשך).
 */
export interface LaptopRepair {
  id: string;
  laptopId: string;
  /** הסניף של המחשב ברגע פתיחת התיקון (לבדיקת הרשאה ולסינון) */
  branchId: string;
  /** שם המחשב ברגע הפתיחה — לתצוגה בלבד */
  laptopName?: string;
  /** YYYY-MM-DD — יום היציאה לתיקון */
  from: string;
  /** YYYY-MM-DD — יום החזרה מתיקון; חסר = התיקון עדיין פתוח */
  to?: string;
  /** הערה חופשית (מה התקלה / למה נשלח) */
  note?: string;
  /** רשות (פריט 12): שם המעבדה */
  lab?: string;
  /** רשות (פריט 12): איש קשר במעבדה */
  labContact?: string;
  /** רשות (פריט 12): תיאור הטיפול */
  treatment?: string;
  /** הערה ברגע החזרה */
  returnNote?: string;
  createdAt: string;
  createdBy?: string;
  closedAt?: string;
  closedBy?: string;
}

/** שורה אחת בפירוט עלות מחשב (תיק, סטיק, מטען...). */
export interface LaptopCostItem {
  label: string;
  amount: number;
}

/**
 * collection: n_laptop_cost_rates — כמה עולה לי מחשב שנוסף לסניף השכרות, לפי סוג ותאריך.
 *
 * כל מסמך הוא **גרסת מחיר**: מאיזה תאריך היא חלה (`from`), לאיזה סוג מחשב, ופירוט השורות.
 * עדכון מחיר הוא מסמך חדש עם `from` חדש, לעולם לא עריכה של הקיים - מחשב שנוסף לפני העדכון
 * ממשיך לעלות את מה שעלה ביום שנוסף. העלות של מחשב = הגרסה של הסוג שלו עם ה-`from` המאוחר
 * ביותר שעדיין לא אחרי `addedDate` שלו; מחשב שנוסף לפני הגרסה הראשונה מקבל את הראשונה.
 *
 * העלות נזקפת **לבעלים בלבד** (שילם הבעלים, החוב על הבעלים, `countsToMain: false`): היא נכנסת
 * ל"ההוצאות שלי" / "ששילמתי בפועל" בהנה"ח של ההשכרות, ולא לספר הראשי, לא להתחשבנות מול השותף
 * ולא לרווח התפעולי במעקב (היא רכש). ראו `lib/laptop-costs.ts`.
 */
export interface LaptopCostRate {
  id: string;
  kind: "standard" | "graphics";
  /** ISO date - הגרסה חלה על מחשבים שנוספו מהתאריך הזה והלאה */
  from: string;
  items: LaptopCostItem[];
  /** סכום השורות, נשמר מוכן */
  total: number;
  createdAt: string;
}

/** collection: n_sticks */
export interface Stick {
    id: string;
    branchId: string;
    name: string;
    sim?: string;
    /** מחיר היום הראשון */
    day1: number;
    /** מחיר היום השני; 0/ריק = כמו המחיר מהיום השלישי ואילך */
    day2: number;
    /** מחיר לכל יום מהיום השלישי ואילך (המחיר היומי השוטף) */
    day3plus: number;
    /** מחיר לשבוע (רשות; 0/ריק = אין מדרגת שבוע לסטיק הזה) */
    weekPrice?: number;
    /** מחיר לחודש (רשות; 0/ריק = אין מדרגת חודש לסטיק הזה) */
    monthPrice?: number;
    linkedLaptopId?: string | null;
    /** סטיק עצמאי (ללא `linkedLaptopId`): מספר רץ בסניף, שם התצוגה הוא "סטיק עצמאי N".
     *  סטיק עצמאי אינו מחשב — לא נספר במעקב הרווח למחשב, אבל ההכנסות/הוצאות שלו נספרות כרגיל. */
    number?: number;
    /** n_items doc id of the physical stick this catalogue entry stands for (שכבה 2). */
    itemId?: string;
  /** כמו `Laptop.status`: סטיק שנמכר (יחד עם מחשב) או הוצא יחד עם המחשב שלו יוצא מהרשימות
   *  הפעילות, ולא נמחק. חסר = `active`. */
  status?: LaptopStatus;
  endedAt?: string;
  /** כמו `Laptop.endReason`. */
  endReason?: LaptopEndReason;
}

/** collection: n_rental_clients */
export interface RentalClient {
    id: string;
    branchId: string;
    name: string;
    phone?: string;
    idNum?: string;
    address?: string;
  email?: string;
  signedTerms?: boolean;
  depositType?: "none" | "check" | "credit";
  cardLast4?: string; // display-only reference, never store full PAN
  cardExpiry?: string; // MM/YY, non-sensitive
  gatewayToken?: string; // set by payment gateway tokenization (Nedarim Plus), never raw card data
  /** n_collection_routes id the saved gatewayToken was tokenized under (which business/merchant
   *  account owns this card-on-file). A token is only valid for the merchant that created it, so
   *  this can't be repointed without the client re-entering their card under a different route.
   *  Unset for clients saved before per-client routing existed - they keep resolving via the
   *  branch's route (see resolveNedarimCreds). */
  collectionRouteId?: string | null;
  referralSource?: string; // free text: how the client found us
  /**
   * הערה בולטת ללקוח (מ-2026-10-15, מסמך המשך 1 סעיפים 4 ו-8) — הערה מעשית על **הלקוח**
   * ("להתקשר רק אחרי 17:00"), שמוצגת בכרטיס ובשורת ההשכרה הפעילה. נפרדת מ-`Rental.notes`
   * שהיא הערה על **ההשכרה**. רשות; הערות ישנות נשארות במקומן ולא מועתקות לכאן.
   */
  pinnedNote?: string;
}

/** collection: n_rentals */
export interface Rental {
  id: string;
  branchId: string;
  clientId: string;
  itemId: string;
  kind: "laptop" | "stick";
  pricingVariant?: "normal" | "noInternet";
  startDate: string;
  endDate?: string;
  calcPrice: number;
  finalPrice?: number;
  priceOverrideReason?: string;
  notes?: string;
  status: "active" | "returned";
  paid: boolean;
  paymentMethod?: string;
  receiptIssued?: boolean;
  receiptPdfLink?: string;
  collectionRouteId?: string | null;
  pickupLoc?: string;
  returnLoc?: string;
  returnDate?: string;
  /**
   * תאריך החזרה משוער (YYYY-MM-DD, רשות; מסמך המשך 1 סעיף 43) — לתכנון בלבד. **אינו** תאריך
   * החזרה בפועל, לא שריון, לא משנה מחיר ולא מסיים השכרה אוטומטית.
   */
  expectedReturnDate?: string;
  /** מסירה משותפת (רשות; מסמך המשך 1 סעיף 42): כמה פריטים שנמסרו יחד ללקוח באותה פעולה
   *  מקבלים אותו מזהה. כל פריט נשאר השכרה נפרדת — מוחזר, מתומחר ומשולם בנפרד. */
  deliveryId?: string;
  /** בדיקת ציוד (רשות; מסמך המשך 1 סעיף 3): מה סומן כנמסר בפתיחה ומה כהוחזר בהחזרה —
   *  מפתחות מתוך `laptop` / `charger` / `bag` / `stick`. רישום בלבד; לא מבצע החזרה או חיוב. */
  handoverItems?: string[];
  returnItems?: string[];
  /**
   * **המחירון שבתוקף ברגע פתיחת ההשכרה** (מ-2026-10-15). לקוח ששכר "על דעת 40 ליום" ממשיך
   * לשלם לפיו גם אם המחירון של המחשב/הסניף עודכן אחר כך: ההחזרה מחשבת מכאן ולא מהמחירון
   * הנוכחי. רשות — השכרות שנפתחו לפני השדה (או ב-app.html) אין להן צילום, ומחושבות לפי
   * המחירון הנוכחי עם סימון גלוי; לא ממלאים להן צילום בדיעבד.
   */
  ratesSnapshot?: RentalRatesSnapshot;
}

/** המחירון שנשמר על השכרה בפתיחתה. בדיוק אחד מ-`laptop` / `stick` מוגדר, לפי `Rental.kind`. */
export interface RentalRatesSnapshot {
  /** מתי נשמר הצילום (ISO). */
  at: string;
  laptop?: {
    dayPrice: number;
    weekPrice: number;
    monthPrice: number;
    noInternetDayPrice: number;
    noInternetWeekPrice: number;
    noInternetMonthPrice: number;
  };
  stick?: { day1: number; day2: number; day3plus: number; weekPrice?: number; monthPrice?: number };
}

/** collection: n_inventory */
export interface InventoryItem {
    id: string;
    branchId: string;
    name: string;
    qty: number;
    minQty: number;
    unit?: string;
}

/** collection: n_tickets */
export interface Ticket {
    id: string;
    branchId: string;
    desc: string;
    urgency?: "low" | "med" | "high";
    deviceId?: string;
    status: "open" | "resolved";
}

/** collection: n_printers */
export interface Printer {
    id: string;
    branchId: string;
    name: string;
    ip?: string;
    url?: string;
    tonerPct?: number;
    paperStatus?: string;
}

/** How a cost-rate line's quantity is derived for a branch, before any manual override. */
export type CostQtySource = "laptops" | "sticks" | "sims" | "one" | "manual";

/**
 * collection: n_cost_rates - the price list ("תעריפון") behind the per-branch operating-cost
 * breakdown in /dashboard/accounting/overview. One doc per cost category (computer, bag, stick,
 * SIM filtering, advertising, printing...). `owedBy` is the DEFAULT split for the category and
 * can be overridden per branch via n_branch_cost_settings.
 */
export interface CostRate {
  id: string;
  key: string;
  label: string;
  unitCost: number;
  /** "once" = a one-time purchase per unit (equipment), "monthly" = a recurring monthly charge */
  kind: "once" | "monthly";
  owedBy: "owner" | "partner" | "shared";
  qtySource: CostQtySource;
  order?: number;
}

/**
 * collection: n_branch_cost_settings - per-branch override of one cost rate.
 * Deterministic doc id `${branchId}__${rateKey}` so a save is always an upsert.
 * Every field is optional: what's absent falls back to the rate's own value.
 */
export interface BranchCostSetting {
  id: string;
  branchId: string;
  rateKey: string;
  qty?: number;
  unitCost?: number;
  owedBy?: "owner" | "partner" | "shared";
  paidBy?: "owner" | "partner";
  /** false = don't count this category for this branch at all */
  enabled?: boolean;
}

/**
 * collection: n_ad_areas - one advertising campaign shared by every branch in the same city/area
 * (e.g. "קרית ספר"). The owner carries `ownerPct`% of `monthlyCost`; whatever is left is split
 * evenly between the `branchCount` branches of the area, so each branch pays
 * `monthlyCost * (100 - ownerPct) / 100 / branchCount`.
 *
 * The only automatic advertising line a branch can get: the price list (n_cost_rates) no longer
 * carries a flat "פרסום" rate, because the amount changes every month. A branch outside every
 * area - or one that typed its own advertising expense - is charged only what was entered by
 * hand. See apps/web/lib/ad-areas.ts.
 */
export interface AdArea {
  id: string;
  /** the city / area the campaign runs in */
  name: string;
  /** the campaign's full cost per month, before any split */
  monthlyCost: number;
  /** the owner's share of the campaign, in percent (50 = half) */
  ownerPct: number;
  /** how many branches share the rest; falls back to branchIds.length when unset */
  branchCount?: number;
  /** the branches the per-branch share is actually charged to */
  branchIds: string[];
  /** YYYY-MM, inclusive; before it the campaign isn't charged */
  startMonth?: string;
  /** YYYY-MM, inclusive; after it the campaign isn't charged */
  endMonth?: string;
  /** who fronts the cash for the campaign (affects settlement only, not the split) */
  paidBy?: "owner" | "partner";
  note?: string;
}

/**
 * collection: n_multi_branch_expenses
 *
 * הוצאה חד-פעמית אחת שמתחלקת בין כמה סניפים, עם אחוז שהבעלים לוקח על עצמו.
 * Generalises the AdArea split above (see apps/web/lib/ad-areas.ts) from "advertising only,
 * recurring monthly" to "any one-off expense": the owner carries `ownerPct`% of the total and
 * the branches in `branchIds` divide the rest equally between them.
 *
 * Deliberately NOT stored as N separate n_var_expenses rows: `owedBy` can only express
 * owner / partner / 50-50, so a free percentage (e.g. 30% on the owner) has no representation
 * there. Kept as one doc and expanded into a per-branch line at read time
 * (expandExpenseLines, apps/web/lib/branch-accounting-data.ts) - same approach as n_ad_areas.
 */
export interface MultiBranchExpense {
  id: string;
  /** which module's branches this expense belongs to */
  module: "rentals" | "computers" | "coworking";
  desc: string;
  category?: string;
  /** the expense's full cost, before any split */
  amount: number;
  /** the owner's share of it, in percent (50 = half). The branches divide the rest equally. */
  ownerPct: number;
  /** the branches the per-branch share is charged to */
  branchIds: string[];
  /** who fronted the cash (affects the settlement direction only, never the split) */
  paidBy?: "owner" | "partner";
  /** ISO date the expense was made */
  date: string;
  /** YYYY-MM the expense is charged in (derived from `date`) */
  month: string;
  /** ראה `COUNTS_TO_MAIN_DOC` למטה. */
  countsToMain?: boolean;
  /** id of the matching n_ah_expenses doc auto-created for the owner's share, when the owner
   *  is the one who paid. Deleted together with this expense. */
  linkedAhExpenseId?: string;
  /** ראה `RecurringPurchaseType`: מסמן שהרכישה הזו היא עוד קנייה של אותו מוצר חוזר. */
  expenseTypeId?: string;
}

/**
 * collection: `n_expense_types` — **סוג רכישה חוזרת**.
 *
 * נייר למדפסת, שקיות אשפה, פחיות. כל קנייה כזו היא באמת הוצאה חד-פעמית — קונים כשנגמר,
 * בסכום אחר ובתאריך לא צפוי — ולכן היא נשארת שורה ב-`n_var_expenses` או
 * `n_multi_branch_expenses` בדיוק כפי שהייתה. מה שחסר הוא לא מקום אחר לרשום בו, אלא
 * **הידיעה ששתי השורות האלה הן אותו מוצר**: שלוש קניות נייר של 300 ₪ מפוזרות על השנה
 * נראות כלום, וביחד הן 900 ₪ שראוי לדעת עליהם.
 *
 * הסוג הוא רק המזהה הזה. הוא לא מחזיק סכומים, לא משנה איך ההוצאה נספרת בהנה"ח ולא מחלק
 * כסף בפועל — **החלוקה ל-12 חודשים ובין הסניפים היא חישוב של הדוח בלבד**
 * (`apps/web/lib/recurring-purchases.ts`). הכסף יצא בחודש שהוא יצא, וכך הוא נשאר בספר.
 */
export interface RecurringPurchaseType {
  id: string;
  /** "נייר למדפסת", "שקיות אשפה" */
  name: string;
  category?: string;
  /**
   * המודול שבו הסוג נוצר. **תיעוד בלבד** — הסוגים גלובליים, ואותו "נייר למדפסת" מוצע
   * ומחובר בכל המודולים. סינון לפי השדה הזה היה יוצר סוג כפול באותו שם בכל מודול,
   * ומפצל בדיוק את המספר שהסימון נועד לאחד.
   */
  module: "computers" | "rentals" | "coworking" | "general";
  /** הופסק: לא מוצע יותר בטפסים, אבל כל ההיסטוריה שלו נשארת בדוח. */
  archived?: boolean;
  note?: string;
  mainSync?: InvestmentMainSync;
  createdAt: string;
}

/** collection: n_cw_stations */
export interface CoworkingStation {
    id: string;
    branchId: string;
    name: string;
    price: number;
}

export interface CoworkingPayment {
    month: string;
    amount: number;
    date: string;
    paymentMethod?: string;
    collectionRouteId?: string | null;
    /** ראה `COUNTS_TO_MAIN_DOC`. כשמסומן, התשלום נספר כהכנסה בהנה"ח הראשית. */
    countsToMain?: boolean;
}

/** collection: n_cw_clients */
export interface CoworkingClient {
    id: string;
    branchId: string;
    name: string;
    phone?: string;
    stationId: string;
    /** מספר העמדה כפי שהלקוח מכיר אותו. `stationId` הוא המזהה הטכני; זה מה שמוצג. */
    stationNumber?: string;
    startDate: string;
    endDate?: string;
    /** העלות החודשית של הלקוח. גובר על `CoworkingStation.price`. */
    customPrice?: number;
    /** היום בחודש שבו מגיע התשלום. כשלא הוגדר - נגזר מיום ה-`startDate`. */
    payDay?: number;
    payments: CoworkingPayment[];
}

/**
 * collection: n_ah_income (owner-only manual accounting).
 * The only income entries that reconcile into the main ledger (and the home dashboard totals)
 * come from 3 manual entry types, entered via /dashboard/accounting:
 *  - "laptops": a laptop-rental branch's income, tied to `branchId` (a `rentals` branch).
 *  - "credit": card-clearing income from the business as a whole (typically logged around the
 *    10th of the month), no `branchId`.
 *  - "cash": cash pulled from a computer-room branch's till, tied to `branchId` (a `computers`
 *    branch = which till/קופה it came from).
 * "fixed"/"variable" are legacy type values kept only so old records still render correctly;
 * new entries are never created with them.
 */
export interface AccountingIncome {
    id: string;
    amount: number;
    desc: string;
    business: "computers" | "rentals" | "coworking" | "other" | "general";
    /** "other" = a free-category manual entry added from /dashboard/accounting/overview */
    type: "fixed" | "variable" | "cash" | "laptops" | "credit" | "sale" | "other";
    date: string;
    month: string;
    /** set for type "laptops" (rentals branch) and type "cash" (computers branch / till) */
    branchId?: string;
    /** free-text category picked from ACCOUNTING_INCOME_CATEGORIES (apps/web/lib/accounting-categories.ts) */
    category?: string;
    /** type "sale" (מכירת מחשבים) - למי נמכר */
    soldTo?: string;
    /** type "laptops" - האם הוצאנו קבלה על ההכנסה הזו */
    receiptIssued?: boolean;
    /** מספר המסמך שחזר מ-EZcount כשהקבלה הופקה דרך המערכת */
    receiptDocNumber?: string;
    /** קישור ל-PDF של הקבלה שהופקה */
    receiptPdfUrl?: string;
    /** שם ומייל הלקוח שעבורו הופקה הקבלה (נשמר כדי שאפשר יהיה לשלוח שוב) */
    receiptClientName?: string;
    receiptClientEmail?: string;
}

/** collection: n_ah_expenses */
export interface AccountingExpense {
    id: string;
    amount: number;
    desc: string;
    business: "computers" | "rentals" | "coworking" | "general";
    date: string;
    month: string;
    /** free-text category picked from ACCOUNTING_EXPENSE_CATEGORIES (apps/web/lib/accounting-categories.ts) */
    category?: string;
    /** ראה `COUNTS_TO_MAIN_DOC`. שורות "הוצאות נוספות" נוצרות עם `true`; שורות ישנות `undefined`. */
    countsToMain?: boolean;
    /** "הוצאות נוספות": רכישה מלאה שתקושר בהמשך לסניפים ללא התחשבנות (רשימת שמות חופשית). */
    linkedBranchIds?: string[];
    /**
     * סימון "זו רכישה חוזרת" - מפנה ל-`n_expense_types`. אותו שדה בדיוק קיים על
     * `VariableExpense` ו-`MultiBranchExpense`, וזה מה שמחבר את אותה קנייה בכל מקום
     * בעסק. לא משנה שום חישוב: הכסף נשאר בחודש שבו יצא.
     */
    expenseTypeId?: string;
}

/**
 * collection: `n_ah_fixed_expenses` — **הוצאה קבועה של העסק עצמו**.
 *
 * הוצאות נוספות נבנו לרכישה חד-פעמית (`n_ah_expenses`) ולהוצאה חוזרת שהסכום שלה משתנה
 * (`n_recurring_var_expenses`, `scope: "main"`). מה שנפל בין השתיים הוא הדבר הפשוט
 * מכולם: הוצאה של העסק שחוזרת כל חודש **באותו סכום** — שכירות משרד, רואה חשבון,
 * מנוי תוכנה. בלי קולקשן משלה היא נרשמה כרכישה חד-פעמית בכל חודש מחדש (שורה חדשה
 * לתמיד, ואי אפשר לראות אותה כשורה אחת) או כקבועה משתנה שמבקשת סכום כל חודש
 * לנצח למרות שהסכום ידוע.
 *
 * זו המקבילה של `FixedExpense` לספר הראשי: אותה סמנטיקה בדיוק (סכום חודשי שנצבר
 * מהחודש של `startDate` ועד `endDate`/היום), רק בלי `branchId` — ההוצאה היא של העסק
 * ולא של סניף, ולכן היא לא יכולה ליפול מהמסכים כשסניף נמחק (`lib/leftovers.ts`).
 * הצבירה עצמה ב-`lib/main-fixed-expenses.ts`, ושורה לכל חודש נכנסת לספר הראשי.
 */
export interface AccountingFixedExpense {
    id: string;
    name: string;
    /** הסכום ה**חודשי**, לא הסכום הכולל */
    amount: number;
    business: "computers" | "rentals" | "coworking" | "general";
    /** free-text category picked from ACCOUNTING_EXPENSE_CATEGORIES (apps/web/lib/accounting-categories.ts) */
    category?: string;
    /** YYYY-MM-DD — ההוצאה נספרת מהחודש הזה והלאה, החודש הראשון במלואו */
    startDate: string;
    /** YYYY-MM-DD — החודש הזה הוא האחרון שנספר; חסר = ההוצאה עדיין פעילה */
    endDate?: string;
    /** ראה `COUNTS_TO_MAIN_DOC`. הטופס נפתח מסומן, כי זו הוצאה של העסק עצמו. */
    countsToMain?: boolean;
    /** ISO timestamp, לתצוגה בלבד */
    createdAt?: string;
  /** "עדכון מחיר" - כמו `FixedExpense.revisedFromId`. */
  revisedFromId?: string;
}

/** collection: n_collection_routes */
export interface CollectionRoute {
    id: string;
    name: string;
    branchScope: string | null; // null = available to all branches
  provider: CollectionProvider;
    terminalId?: string;
    supplierNumber?: string;
    apiKey?: string;
    apiSecret?: string;
    env?: "production" | "test";
    currency?: string;
    receiptsProvider: ReceiptsProvider;
    receiptsCompanyId?: string;
    receiptsApiKey?: string;
    receiptsApiSecret?: string;
    embedded?: boolean;
    depositsTo: DepositsTo;
    feePct?: number;
    feeFixed?: number;
    notes?: string;
    status: RouteStatus;
    /** if true, this route is pre-selected when staff save a NEW rental client's card or take a
     *  fresh (no-token) charge - lets the owner steer newly-collected revenue to a given business
     *  by default while existing saved cards keep charging through whichever route they were
     *  tokenized under. At most one route should carry this flag. */
    defaultForNewCards?: boolean;
}

/** collection: n_branch_transfers - monthly partner<->owner settlement records */
export interface BranchTransfer {
  id: string;
  branchId: string;
  month: string; // YYYY-MM
  /** positive = partner should transfer this to owner; negative = owner owes partner */
  netToOwner: number;
  incomeShareToOwner: number;
  expenseNetToOwner: number;
  transferred: boolean;
  transferredAt?: string;
  note?: string;
  /** Actual ₪ amount recorded as having changed hands for this branch/month, same sign convention
   *  as netToOwner (positive = partner paid owner, negative = owner paid partner). Lets the owner
   *  log partial or catch-up payments that don't match the computed netToOwner exactly. Older
   *  records that only have `transferred: true` (no amount) are treated as fully settled for
   *  netToOwner - see `lib/branch-ledger.ts`. */
  transferredAmount?: number;
  /** id of the matching n_ah_income doc (type "laptops") auto-created for this branch/month when
   *  transferredAmount is positive (partner/branch paid the owner) - see lib/branch-income-ledger.ts.
   *  Kept in sync (updated/deleted) whenever transferredAmount changes; undefined if the recorded
   *  amount is 0 or negative (owner owes the branch/partner - not owner income). */
  linkedAhIncomeId?: string;
  /** ISO timestamp of when this branch/month's statement was emailed to the branch. Set by the
   *  monthly report run (lib/branch-report-send.ts) and used to skip a month that already went
   *  out, so re-triggering the run never mails the same statement twice. */
  reportSentAt?: string;
  /** true once a receipt was issued for this branch/month's transfer, owner-marked. */
  receiptIssued?: boolean;
}

// --- חנות סניפים (התאמת מחשב ללקוח, מנהל הסניף -> הבעלים/מזכירה) ---

export type StoreDeviceKind = "laptop" | "desktop";
/** "spec" = הלקוח יודע מה הוא רוצה · "guided" = התאמה לפי שאלות */
export type StoreRequestMode = "spec" | "guided";
/** מחזור החיים: new -> in_review -> answered (הצעה לסניף) -> stock_check (הלקוח רוצה, בדיקת מלאי)
 *  -> stock_confirmed (מלאי אושר + מחיר סופי) -> deal_closed (הסניף סגר) -> shipped -> delivered -> closed.
 *  `no_stock` = אין מלאי / הלקוח לא מעוניין - הבקשה חוזרת לטיפול. */
export type StoreRequestStatus =
  | "new"
  | "in_review"
  | "answered"
  | "stock_check"
  | "stock_confirmed"
  | "deal_closed"
  | "shipped"
  | "delivered"
  | "closed"
  | "no_stock";
export type StoreCpuTier = "i3" | "i5" | "i7";

/** המפרט המבוקש/המותאם. שדה חסר = הלקוח לא קבע (ולכן מותר להציע בו שדרוג). */
export interface StoreSpec {
  kind: StoreDeviceKind;
  cpu?: StoreCpuTier;
  ramGb?: number;
  storageGb?: number;
  screenInches?: number;
  touch?: boolean;
  /** דור מעבד מינימלי (למשל 12); חסר = הדורות הרגילים של העסק */
  minGeneration?: number;
  /** ציוד נלווה שהלקוח רוצה (מסך/מקלדת/עכבר/סטיק/רמקולים/תיק) - בנייד ובנייח */
  extras?: string[];
  /** נייח: גודל המסך באינצ'ים וביקש מיוחד (מגן עיניים, מט וכו') - כשיש "מסך" ב-extras */
  monitorInches?: number;
  monitorNote?: string;
  /** מקלדת/עכבר: true = אלחוטיים, false = חוטיים */
  wireless?: boolean;
  /** נייד: תיק. `bagInches` = גודל המחשב שהתיק מיועד לו; `bagNote` = בקשה ספציפית (דגם/סוג). חסר = אין תיק */
  bagInches?: number;
  bagNote?: string;
}

/** אפשרות אחת שהבעלים/המזכירה מחזירים לסניף. מחירי השוק אינם מחיר סופי - ראו `lib/store-pricing.ts`. */
export interface StoreRequestOption {
  label: string;
  /** "as_requested" = בדיוק מה שהלקוח ביקש · "upgrade" = מחשב טיפה טוב יותר */
  kind: "as_requested" | "upgrade";
  /** "ai" = הצעה אוטומטית מהצ'אט (לפי המחירון), "owner" = נקבעה ע"י הבעלים */
  source?: "ai" | "owner";
  /** פירוט האביזרים באפשרות (צ'אט) */
  accessoriesText?: string;
  specText: string;
  /** הסבר למנהל הסניף במה האפשרות הזו טובה יותר (לשדרוג) */
  whyBetter?: string;
  marketLowILS?: number;
  quotedFromILS?: number;
  quotedToILS?: number;
}

/** ציוד נלווה בהצעה (מסך/מקלדת ועכבר...) - מרווח נפרד מהמחשב, ראו `lib/store-pricing.ts` */
export interface StoreAccessoryQuote {
  name: string;
  marketLowILS?: number;
  quotedFromILS?: number;
  quotedToILS?: number;
}

/** סוגי מוצר לעמלה - `laptop`/`desktop` לפי סוג המחשב בבקשה, `accessory` לציוד נלווה. */
export type StoreCommissionCategory = "laptop" | "desktop" | "accessory";

/** collection: n_store_commission_rules - מסמך לכל קטגוריה (המזהה הוא הקטגוריה).
 *  `fixed` = סכום קבוע בשקלים לעסקה · `percent` = אחוז מהמחיר הסופי של אותה קטגוריה. */
export interface StoreCommissionRule {
  id: StoreCommissionCategory;
  /** `fixed` בקטגוריית `accessory` = סכום **לכל אביזר** (סטיק, מקלדת, עכבר, מסך...) */
  kind: "fixed" | "percent";
  value: number;
}

/** גבייה בסגירת עסקה. `by: "branch"` = הסניף גבה (זכאי לעמלה, והסכום שגבה נכנס להתחשבנות החודשית
 *  מול הבעלים); `by: "owner"` = הבעלים גובה ישירות (אין עמלה). אין כאן שום פרט כרטיס אשראי. */
export interface StoreCollection {
  by: "branch" | "owner";
  method?: "cash" | "card" | "transfer";
  /** שולם אונליין דרך נדרים פלוס באתר (`StoreRequest.payment`). כשהכסף נכנס לחשבון של הבעלים (מסלול גלובלי) - `by: "owner"` */
  online?: boolean;
  /** `by: "owner"` + `online`: הסניף זכאי לעמלה (המכירה שלו) והבעלים חייב לו אותה; בלי זה - אין עמלה כשהבעלים גובה */
  commissionToBranch?: boolean;
  /** הסכום שנגבה בפועל - ברירת המחדל: המחיר הסופי של העסקה */
  amountILS: number;
  at: string; // ISO
  /** החודש (YYYY-MM) שבו העסקה נכנסת להתחשבנות */
  month: string;
}

/** collection: n_store_glossary - מושגים שהבעלים מלמד את יועץ ה-AI ("חידושי תורה = Word בסיס בלבד") */
export interface StoreGlossaryTerm {
  id: string;
  term: string;
  /** הנחיה חופשית למודל: מה המושג אומר, מה לשאול, מה להסביר ללקוח */
  guidance: string;
  active: boolean;
}

/**
 * מחירון שוק פנימי לחנות סניפים - מסמך יחיד `n_store_settings/price_guide`, כולו ב-₪ **מחיר שוק נמוך** (בלי מרווח).
 * הבסיס הוא מחשב ייחוס: 8GB זיכרון, 256GB אחסון, מסך 15.6 בלי מגע (בנייח: המחשב בלבד, בלי מסך).
 * מהמחירון נגזר טווח הערכה בצ'אט הסניפים: מחיר שוק + מרווח (`lib/store-pricing.ts`).
 * שדה חסר = אין הערכה לפריט (הצ'אט יגיד שהמחיר יימסר אחרי בדיקה).
 */
export interface StorePriceGuide {
  laptopBase: Partial<Record<StoreCpuTier, number>>;
  desktopBase: Partial<Record<StoreCpuTier, number>>;
  /** תוספת מעל 8GB: מפתח = גודל הזיכרון */
  ramAdd: Partial<Record<"16" | "32", number>>;
  /** תוספת מעל 256GB: מפתח = גודל האחסון ב-GB */
  storageAdd: Partial<Record<"512" | "1000" | "2000", number>>;
  touchAdd?: number;
  screen17Add?: number;
  /** מחיר שוק נמוך לאביזרים: monitor, keyboardMouse, keyboard, mouse, stick, speakers */
  accessoriesLow: Partial<Record<string, number>>;
  /** מחיר שוק נמוך **מדויק** לתצורות נפוצות (מפתח = `specKey`) - גובר על חישוב הבסיס+תוספות כשיש התאמה מלאה */
  specPrices?: Record<string, number>;
  note?: string;
  updatedAt?: string;
}

/** collection: n_store_faq - שאלות חוזרות שהיועץ עונה עליהן בלי לפנות למודל (בלי עלות).
 *  `approved: false` = נלמדה אוטומטית מתשובת היועץ וממתינה לאישור הבעלים - עד אז היא לא משמשת לתשובה ישירה. */
export interface StoreFaqEntry {
  id: string;
  question: string;
  answer: string;
  keywords: string[];
  approved: boolean;
  source: "owner" | "ai";
  hits: number;
  createdAt: string; // ISO
}

/** מוצר שנמצא בחנות ישראלית (קישור אמיתי מתוצאות החיפוש) */
export interface StoreListing {
  store: string;
  title: string;
  priceILS: number;
  url: string;
  /** true = המחיר אומת מול דף המוצר; false = האתר חוסם בדיקה אוטומטית והמחיר מהחיפוש בלבד (ייתכן ללא מע"מ) */
  verified?: boolean;
}

export interface StorePayment {
  provider: "nedarim_plus";
  amountILS: number;
  /** מזהה העסקה בנדרים פלוס */
  transactionId: string;
  routeId?: string;
  paidAt: string; // ISO
  /** נעשה במצב בדיקה (Sandbox) - לא חיוב אמיתי */
  test?: boolean;
}

/** collection: n_store_requests - בקשת התאמת מחשב שמנהל סניף שלח מ-`/dashboard/store` */
export interface StoreRequest {
  id: string;
  createdAt: string; // ISO
  createdByEmail: string;
  createdByName: string;
  branchId: string;
  branchName: string;
  mode: StoreRequestMode;
  /** "chat" = נוצרה מצ'אט היועץ (עם הצעות אוטומטיות) · חסר/"form" = טופס */
  createdVia?: "chat" | "form";
  customerName: string;
  customerPhone?: string;
  /** מייל הלקוח (רשות) - נרשם ע"י הסניף */
  customerEmail?: string;
  /** תקציב שהלקוח אמר (רשות) */
  budgetILS?: number;
  spec: StoreSpec;
  /** שדות שהלקוח קבע בוודאות - לא משנים אותם בשדרוג */
  lockedFields: (keyof StoreSpec)[];
  /** שאלות ותשובות (באשף השאלות) */
  answers: { question: string; answer: string }[];
  notes?: string;
  status: StoreRequestStatus;
  options?: StoreRequestOption[];
  responseNote?: string;
  respondedAt?: string;
  respondedBy?: string;
  /** ציוד נלווה (נייח): מסך, מקלדת ועכבר וכד' */
  accessories?: StoreAccessoryQuote[];
  /** שלב ב': האפשרות (אינדקס ב-`options`) שהלקוח אישר ובגללה התבקשה בדיקת מלאי */
  chosenOptionIndex?: number;
  stockCheckAt?: string;
  /** המחיר הסופי שהבעלים אישר עם המלאי - המחיר שבו הסניף סוגר את העסקה */
  finalPriceILS?: number;
  /** מחיר סופי לציוד הנלווה (נייח), אם יש - נפרד כי העמלה עליו לפי הקטגוריה "accessory" */
  accessoriesFinalILS?: number;
  /** הגבייה בסגירת העסקה */
  collection?: StoreCollection;
  /** תשלום באשראי דרך נדרים פלוס (שלב הסגירה). **אף פעם לא פרטי כרטיס** - רק מזהה עסקה */
  payment?: StorePayment;
  /** איפה הכי זול להזמין את המחשב (מהחיפוש שנעשה כשהלקוח ביקש בדיקת מלאי) - לבעלים, למקרה שאין מלאי אצל היבואנים */
  listings?: StoreListing[];
  listingsAt?: string;
  /** העמלה שהסניף צבר על העסקה - נקבעת בסגירה לפי כללי העמלה, והבעלים רשאי לעדכן.
   *  נספרת רק כש-`collection.by === "branch"`. */
  commissionILS?: number;
  commissionNote?: string;
  /** עמלה שהבעלים קבע לעסקה הזו לפני שליחת תשובת בדיקת המלאי - גוברת על כללי העמלה בסגירה. */
  commissionOverrideILS?: number;
  stockNote?: string;
  stockConfirmedAt?: string;
  dealClosedAt?: string;
  shippedAt?: string;
  shippingNote?: string;
  deliveredAt?: string;
  updatedAt: string; // ISO
}

// --- משימות ונהלים (נהלים + סלעים ואבני דרך) ---
//
// החלטת היסוד של המודול: **אבן דרך נוצרת פעם אחת בלבד.** רבעון, חודש ושבוע אינם
// עותקים של המשימה אלא *שיוכים* (`PeriodAssignment`) של אותה אבן דרך לתקופות עבודה.
// לכן סטטוס הביצוע נשמר פעם אחת ב-`Milestone.status`, ושינוי בו משתקף מיד בכל
// התצוגות - אין `completedMonthly`/`completedWeekly` ואין שכפול רשומות.

export type ProcedureStatus = "draft" | "active" | "superseded" | "archived";

/** collection: n_procedures - נהלים ברורים למודול "משימות ונהלים" (עורך עשיר, כמו הדרכות) */
export interface Procedure {
  id: string;
  title: string;
  content: string; // HTML עשיר
  category?: string;
  /** תיאור קצר לכרטיס ולחיפוש */
  summary?: string;
  /** מספר גרסה שהמשתמש מנהל ידנית ("1.2"); העלאת גרסה חדשה לא מוחקת את הקודמת */
  version?: string;
  status?: ProcedureStatus;
  ownerName?: string;
  /** הנוהל שהוחלף על ידי הנוהל הזה (שרשרת גרסאות, בלי מחיקה) */
  supersedesId?: string | null;
  /** קובץ מצורף כ-data URL בתוך המסמך (אותו דגם כמו קבצי ההדרכות, מתחת למגבלת ה-1MB) */
  attachmentName?: string;
  attachmentDataUrl?: string;
  order?: number;
  createdAt: number;
  updatedAt: number;
  createdBy?: string;
  updatedBy?: string;
  /**
   * מי רשאי לצפות (מ-2026-10-15, אפיון שדרוג v2 סעיף 12). **חסר = ההרשאה של היום בדיוק**: כל מי
   * שיש לו את מודול "משימות ונהלים" (`duxus`) — כך שאף נוהל קיים לא נפתח ולא נסגר בגלל השדה.
   * נוהל חדש נשמר כברירת מחדל `owner` (הנהלה בלבד). ראו `lib/procedure-access.ts`.
   */
  audience?: ProcedureAudience;
}

/** "duxus" = מי שיש לו את מודול המשימות (ההתנהגות הוותיקה) · "owner" = הנהלה בלבד ·
 *  "branch_managers" = כל מנהלי הסניפים (שותפים) · "users" = משתמשים נבחרים לפי מייל ·
 *  "store" = כל מי שיש לו את הרשאת "חנות סניפים" (`store`). */
export interface ProcedureAudience {
  mode: "duxus" | "owner" | "branch_managers" | "users" | "store";
  /** רק כש-`mode === "users"`: מיילים באותיות קטנות. */
  userEmails?: string[];
}

export type QuarterStatus = "active" | "archived";

/** collection: n_quarters - רבעון עבודה במודל EOS. מזהה המסמך **הוא** ה-`quarterKey`
 *  שמופיע על `Rock`/`Milestone`, כך שנתונים ותיקים עם מפתח לועזי ("2026-Q3") ממשיכים
 *  לעבוד בלי מיגרציה - מסמך רבעון נוצר עבורם בשליפה ראשונה (`ensureQuarter`). רבעון חדש
 *  שנפתח מהמסך מקבל מפתח משלו ותווית חופשית (למשל "ראש חודש אלול - ראש חודש כסלו").
 *  רבעון ב-`status: "archived"` הוא לקריאה בלבד - כל פעולת כתיבה עליו נחסמת בשרת. */
export interface Quarter {
  id: string;
  /** תווית חופשית להצגה, למשל "ראש חודש אלול - ראש חודש כסלו" */
  label: string;
  status: QuarterStatus;
  /** "YYYY-MM-DD" (רשות) - לתצוגה בלבד, לא משמש לחישובים */
  startDate?: string;
  endDate?: string;
  /** מיון ציר הזמן; ככל שגדול יותר - חדש יותר */
  order: number;
  /** החודש ה"פתוח" ברבעון - מה שמוצג במסך החודש. ריק = עוד לא נפתח חודש. */
  activeMonthKey?: string;
  /** השבוע ה"פתוח" ברבעון - מה שמוצג במסך השבוע. ריק = עוד לא נפתח שבוע.
   *  פתיחת שבוע חדש דוחפת את הקודם ל"שבועות קודמים" - היא לא מוחקת ולא נועלת אותו. */
  activeWeekKey?: string;
  /** הרבעון שממנו גולגל רבעון זה ב-"פתיחת רבעון חדש" */
  rolledFromKey?: string | null;
  createdAt: number;
  createdBy?: string;
}

export type RockStatus = "active" | "done" | "dropped";

/** collection: n_rocks - סלעים רבעוניים ותתי-סלעים (מודל EOS-style, מודול "משימות ונהלים").
 *  `parentRockId` ריק = סלע רבעוני עצמו; מוגדר = תת-סלע תחת סלע קיים (עומק אחד בלבד).
 *  `status` **מחושב** מאבני הדרך שמתחתיו ואינו מסומן ידנית כ"הושלם" - רק `dropped` (ביטול)
 *  הוא החלטה ידנית. */
export interface Rock {
  id: string;
  title: string;
  description?: string;
  /** מזהה המסמך ב-`n_quarters` - הרבעון שבו נוצר הסלע */
  quarterKey: string;
  parentRockId?: string | null;
  ownerUserId?: string;
  ownerName?: string;
  status: RockStatus;
  /** "YYYY-MM-DD" (רשות) - תאריך יעד לתת-סלע/סלע */
  dueDate?: string;
  order?: number;
  /** מזהה הסלע/תת-הסלע המקורי שממנו שוכפל בגלגול רבעון (שמירת ההקשר ההיסטורי) */
  rolledFromId?: string | null;
  /** מחיקה לוגית - סלע עם היסטוריה או ילדים לעולם לא נמחק פיזית */
  deletedAt?: number | null;
  /** אצוות ייבוא חד-פעמי שיצרה את הרשומה (למשל `quarter_1_legacy_import`) */
  importBatch?: string;
  /** מזהה המקור היציב בתוך האצווה - הוא שהופך ייבוא חוזר ל-idempotent */
  importKey?: string;
  createdAt: number;
  createdBy?: string;
  updatedAt?: number;
}

/** @deprecated הדלי הישן של אבן הדרך (לפני מודל `PeriodAssignment`). נקרא לצורך תאימות
 *  לאחור בלבד - קוד חדש לא כותב אותו. */
export type MilestoneStage = "backlog" | "month" | "week";

/** מקור אבן הדרך/המשימה: `rock` = נגזרה מסלע (ברירת מחדל, כולל כל הדאטה הישן שאין בו את
 *  השדה), `adhoc` = משימה שוטפת שלא קשורה לאף סלע. */
export type MilestoneSource = "rock" | "adhoc";

/** באיזו תקופה נוספה אבן הדרך - כדי שההיסטוריה תדע להפריד בין "תוכנן מראש" לבין
 *  "נוסף במהלך החודש/השבוע" (סעיף 11 באפיון). */
export type MilestoneOrigin = "quarter" | "month" | "week";

/** סטטוס הביצוע של אבן דרך - **המקור היחיד לאמת**. רק אבן דרך מקבלת סטטוס ידני;
 *  סלע ותת-סלע מחושבים ממנה. */
export type MilestoneStatus = "not_started" | "in_progress" | "waiting" | "done" | "cancelled";

export type MilestonePriority = "low" | "normal" | "high";

/** collection: n_milestones - אבני הדרך (המשימות בפועל) תחת סלע/תת-סלע. `quarterKey` מוכפל
 *  מהסלע-אב כדי לאפשר שאילתת שוויון יחידה בלי אינדקס מורכב. לצידן חיות **משימות שוטפות**
 *  באותה קולקשן עם `source: "adhoc"` ובלי `rockId`.
 *
 *  השיוך לתקופות **אינו** יושב כאן אלא ב-`n_period_assignments`, כדי שאותה אבן דרך תוכל
 *  להיות משויכת לרבעון, לחודש ולכמה שבועות בלי להשתכפל. */
export interface Milestone {
  id: string;
  /** ריק (`""`) כשמדובר במשימה שוטפת (`source: "adhoc"`) שלא תלויה בסלע */
  rockId: string;
  quarterKey: string;
  title: string;
  description?: string;
  ownerUserId?: string;
  ownerName?: string;
  /** המקור היחיד לאמת לגבי ביצוע. דאטה ישן בלי השדה נגזר מ-`done`. */
  status: MilestoneStatus;
  /** שיקוף היסטורי של `status === "done"` - נשמר כדי ששאילתות ישנות ("מה הושלם")
   *  ימשיכו לעבוד. לעולם לא לעדכן אותו בנפרד מ-`status`. */
  done: boolean;
  priority?: MilestonePriority;
  /** "YYYY-MM-DD" (רשות) */
  dueDate?: string;
  /** הערה חופשית קצרה שמוצגת בשורה */
  notes?: string;
  /** חובה כש-`status === "waiting"` - במי/במה תלוי הביצוע */
  waitReason?: string;
  /** "YYYY-MM-DD" (רשות) - תאריך מעקב להמתנה */
  waitUntil?: string;
  /** חובה כש-`status === "cancelled"` */
  cancelReason?: string;
  doneAt?: number;
  completedBy?: string;
  /** כמה פעמים נפתחה מחדש אחרי שהושלמה */
  reopenCount?: number;
  /** כמה פעמים שובצה מחדש לתקופה נוספת בלי להסתיים */
  carryOverCount?: number;
  /** ברירת מחדל `"rock"` כשהשדה חסר (כל הדאטה שנוצר לפני מודל המשימות השוטפות) */
  source?: MilestoneSource;
  /** ברירת מחדל `"quarter"` - איפה נוספה אבן הדרך */
  origin?: MilestoneOrigin;
  /** מזהה אבן הדרך המקורית שממנה שוכפלה בגלגול רבעון */
  rolledFromId?: string | null;
  /** תיבת קליטה (אפיון המשך, סעיף 25): רעיון שממתין לבחירה בישיבה. נכתב `true` רק
   *  ביצירה מתוך "תיבת קליטה" (תמיד `source: "adhoc"`, בלי סלע ובלי שיוך לתקופה), ויורד
   *  ל-`false` כשהרעיון נבחר בישיבה לחודש/לשבוע. חסר = לא בתיבת קליטה (כל הדאטה הקיים). */
  inbox?: boolean;
  /** הפעולה הבאה (סעיף 26): פעולה מעשית קצרה, רשות. מוצגת בשורה. חסר/ריק = לא הוגדרה. */
  nextAction?: string;
  /** פיצול משימה גדולה (סעיף 30): מזהה אבן הדרך שממנה נוצר הצעד הזה בפעולת "פיצול
   *  לצעדים". המקור נשמר כמות שהוא ואינו מסומן כהושלם אוטומטית. חסר = לא צעד מפוצל. */
  splitFromId?: string;
  /** תלות (סעיף 49): מזהי אבני דרך שאבן הדרך הזו "תלויה ב־" הן. תצוגה בלבד - אין חסימה
   *  אוטומטית. השרת דוחה תלות עצמית ותלות מעגלית. חסר/ריק = אין תלות. */
  dependsOnIds?: string[];
  order?: number;
  /** מחיקה לוגית - אבן דרך עם היסטוריה או שיוך לתקופה לא נמחקת פיזית */
  deletedAt?: number | null;
  /** אצוות ייבוא חד-פעמי שיצרה את הרשומה (למשל `quarter_1_legacy_import`) */
  importBatch?: string;
  /** מזהה המקור היציב בתוך האצווה - הוא שהופך ייבוא חוזר ל-idempotent */
  importKey?: string;
  createdAt: number;
  createdBy?: string;
  /** נעילה אופטימית: הלקוח שולח את הערך שראה, והשרת דוחה עדכון על גרסה ישנה */
  updatedAt?: number;
  updatedBy?: string;

  /** @deprecated הדלי הישן; נקרא לתאימות לאחור (סינתזת שיוכי תקופה לדאטה שקדם למודל). */
  stage?: MilestoneStage;
  /** @deprecated "2026-08" - הדלי החודשי הישן */
  monthKey?: string;
  /** @deprecated מפתח שבוע פנימי ישן ("W1234") */
  weekKey?: string;
}

export type PeriodType = "quarter" | "month" | "week";

/** תוצאת ההתחייבות לתקופה. `open` כל עוד התקופה פתוחה; בסיום התקופה התוצאה ננעלת כדי
 *  שההיסטוריה תישאר נכונה גם אם המשימה תושלם אחר כך בתקופה אחרת. */
export type AssignmentOutcome = "open" | "done" | "missed" | "cancelled";

/** collection: n_period_assignments - **השיוך של אבן דרך לתקופת עבודה, לא עותק שלה.**
 *
 *  מזהה המסמך דטרמיניסטי: `${milestoneId}__${periodType}__${periodKey}` - וכך אילוץ
 *  הייחודיות "אבן דרך אחת לכל תקופה" נאכף ברמת בסיס הנתונים ולא רק בממשק (סעיף 14). */
export interface PeriodAssignment {
  id: string;
  milestoneId: string;
  /** מוכפל מאבן הדרך כדי לאפשר שליפת כל שיוכי הרבעון בשאילתת שוויון יחידה */
  quarterKey: string;
  periodType: PeriodType;
  /** מפתח התקופה: quarterKey / "2026-08" / "W1234" */
  periodKey: string;
  assignedAt: number;
  assignedBy?: string;
  outcome: AssignmentOutcome;
  /** מתי ננעלה התוצאה (סוף התקופה) */
  closedAt?: number;
}

export type TaskEntityType = "quarter" | "rock" | "milestone" | "procedure" | "personal_task";

export type TaskActivityAction =
  | "create"
  | "update"
  | "assign"
  | "unassign"
  | "status"
  | "complete"
  | "reopen"
  | "cancel"
  | "move"
  | "delete"
  | "restore"
  /** פתיחה ראשונה של משימה אישית - מתי היא נראתה בפועל (סעיף 15 באפיון המשלים) */
  | "view"
  /** הערה שנוספה לשרשור ההערות של משימה אישית */
  | "comment"
  /** החלטה מפורשת על משימה פתוחה ב"ניהול ישיבה" (סעיף 29 באפיון ההמשך): `newValue` הוא
   *  אחד מ-`MeetingDecision`, `field` הוא סוג התקופה (week/month), `note` הערה חופשית */
  | "decision";

/** ההחלטה על משימה שלא הושלמה בישיבה: להמשיך לתקופה הנוכחית, להחזיר לתכנון (חודש /
 *  רבעון) או להשהות. ההשהיה **אינה** סטטוס חדש - המשימה נשארת פתוחה בלי שיוך חדש,
 *  וההחלטה נרשמת ביומן בלבד. */
export type MeetingDecision = "continue" | "replan" | "pause";

/** collection: n_task_activity - יומן פעולות לכל ישות במודול. אינו ניתן לעריכה דרך
 *  הממשק; כל פעולה משמעותית נרשמת כאן עם מי ומתי (סעיף 16 באפיון). */
export interface TaskActivity {
  id: string;
  entityType: TaskEntityType;
  entityId: string;
  action: TaskActivityAction;
  /** שם השדה שהשתנה בפעולת `update` */
  field?: string;
  oldValue?: string;
  newValue?: string;
  /** הקשר לשליפה מהירה של יומן אבן דרך / רבעון */
  milestoneId?: string;
  /** הקשר מקביל למשימות ה"משימות ליוני" - שליפת יומן בשאילתת שוויון יחידה בלי אינדקס מורכב */
  personalTaskId?: string;
  quarterKey?: string;
  /** סיבה/הערה חופשית (ביטול, פתיחה מחדש, המתנה) */
  note?: string;
  userName?: string;
  at: number;
}

export type RockReviewPeriod = "quarterly" | "monthly" | "weekly";

/** collection: n_rock_reviews - סיכום ישיבת רבעון/חודש/שבוע. מזהה דטרמיניסטי
 *  `${period}_${periodKey}` כך שיש רשומה אחת בלבד לכל תקופה (upsert). */
export interface RockReview {
  id: string;
  period: RockReviewPeriod;
  periodKey: string;
  notes: string;
  /** משתתפי הישיבה (שמות חופשיים) */
  participants?: string[];
  /** "YYYY-MM-DD" - מתי התקיימה הישיבה */
  meetingDate?: string;
  /** ישיבה נעולה = סיכום סופי, לא נערך יותר מהמסך הרגיל */
  locked?: boolean;
  createdAt: number;
  updatedAt: number;
  createdBy?: string;
}

/** collection: n_task_settings - הגדרות המודול. מסמך יחיד במזהה `default`.
 *  שבוע העבודה ומועד האזהרה הם הגדרה ולא קבוע בקוד (סעיף 19 באפיון). */
export interface TaskSettings {
  id: string;
  /** 0=ראשון ... 6=שבת - היום שבו מתחיל שבוע העבודה */
  weekStartDay: number;
  /** 0=ראשון ... 6=שבת - מהיום הזה בבוקר מוצגת אזהרה כתומה על משימת שבוע שטרם התחילה */
  warningWeekday: number;
  /** ברירת המחדל שהשיטה ממליצה עליה; חריגה אפשרית אחרי אזהרה */
  recommendedRocksPerQuarter: number;

  /* --- גישה לטאב "משימות ליוני" (סעיף 4 באפיון המשלים) ---
   *
   * הטאב הוא רשימת העבודה האישית של אדם אחד, ולכן הוא **אינו** נפתח לכל מי שיש לו
   * הרשאת `duxus`: הגישה נקבעת בשמות משתמש (דוא"ל ה-session) שנשמרים כאן. שלוש
   * רשימות ריקות = המודול עוד לא הוגדר, ואז רק בעלים יכולים להיכנס כדי להגדיר אותו. */

  /** יוני - כל הפעולות, כולל מחיקה לוגית, ביטול והיסטוריה */
  personalOwnerEmails: string[];
  /** המזכירה - יצירה, עריכת משימות פעילות, הערות, דחיפות ותאריך יעד. בלי מחיקה */
  personalEditorEmails: string[];
  /** צפייה בלבד - הרשאה שניתנת במפורש (למשל למנכ"ל), ברירת המחדל היא בלי גישה */
  personalViewerEmails: string[];

  updatedAt: number;
  updatedBy?: string;
}

export const DEFAULT_TASK_SETTINGS: Omit<TaskSettings, "id" | "updatedAt"> = {
  weekStartDay: 0,
  warningWeekday: 3,
  recommendedRocksPerQuarter: 3,
  personalOwnerEmails: [],
  personalEditorEmails: [],
  personalViewerEmails: [],
};

/* ------------------------------------------------------------------ *
 * טאב "משימות ליוני" - משימות קצרות שהמזכירה מזינה ויוני מסמן שבוצעו.
 *
 * מכוון **לא** משתמש ב-`Rock` / `Milestone` / `PeriodAssignment`: אין כאן רבעון,
 * אין שיוך לתקופות ואין תכנון - רק רשימה אחת נקייה שנכנסת אליה משימה ויוצאת
 * ממנה כשהיא בוצעה (סעיף 2 באפיון המשלים). מה שכן משותף למודול האסטרטגי הוא
 * תשתית המשתמשים, ההרשאות ויומן הפעילות (`n_task_activity`).
 * ------------------------------------------------------------------ */

/** רמת הגישה של המשתמש הנוכחי לטאב. נגזרת בשרת מ-`TaskSettings` ולעולם לא נשלחת
 *  מהלקוח - הלקוח מקבל אותה רק כדי להסתיר כפתורים. */
export type PersonalTaskAccess = "owner" | "editor" | "viewer" | "none";

/** `normal` רגילה · `important` חשובה · `urgent` דחופה (סעיף 5) */
export type PersonalTaskPriority = "normal" | "important" | "urgent";

/** `new` נוצרה וטרם נפתחה · `open` נפתחה וטרם התחיל טיפול · `in_progress` בטיפול ·
 *  `waiting` ממתין לגורם אחר · `done` הושלמה · `cancelled` בוטלה (סעיף 9). */
export type PersonalTaskStatus = "new" | "open" | "in_progress" | "waiting" | "done" | "cancelled";

/** collection: n_personal_tasks */
export interface PersonalTask {
  id: string;
  /** השדה היחיד שחובה למלא בהזנה מהירה (סעיף 20) */
  title: string;
  description?: string;
  /** שם הלקוח/הפונה שביקש את הטיפול */
  contactName?: string;
  /** נשמר כטקסט חופשי - פורמט לא תקין לא חוסם שמירה (סעיף 17) */
  contactPhone?: string;
  priority: PersonalTaskPriority;
  status: PersonalTaskStatus;
  /** "YYYY-MM-DD" (רשות). ריק = בלי תאריך יעד, ואז המשימה לעולם אינה "באיחור" (סעיף 8).
   *  נשמר כמחרוזת ולא כחותמת זמן - בדיוק כמו `Milestone.dueDate` - כדי ש"היום" יהיה
   *  אותו יום בשרת ובדפדפן בלי תלות באזור זמן. */
  dueDate?: string;
  /** "HH:MM" (רשות) - שעת היעד בתוך `dueDate`. ריק = תאריך בלבד */
  dueTime?: string;
  /** מוצמדת לראש הרשימה - גוברת על כל כללי המיון (סעיף 8) */
  pinned?: boolean;
  /** שיקוף ההערה האחרונה לתצוגה בשורה, בלי שליפת שרשור ההערות לכל שורה */
  lastNote?: string;
  createdBy?: string;
  createdAt: number;
  /** מתי המשימה נפתחה לראשונה על ידי בעל הרשימה - זה מה שמסיר את חיווי "חדש" */
  viewedAt?: number | null;
  completedBy?: string;
  completedAt?: number | null;
  cancelledBy?: string;
  cancelledAt?: number | null;
  /** חובה בביטול (סעיף 4) */
  cancelReason?: string;
  /** כמה פעמים נפתחה מחדש אחרי השלמה */
  reopenCount?: number;
  /** מחיקה לוגית בלבד - המידע נשמר לצורכי שחזור (סעיף 17) */
  deletedAt?: number | null;
  deletedBy?: string;
  /** נעילה אופטימית: הלקוח שולח את הערך שראה, והשרת דוחה עדכון על גרסה ישנה (סעיף 18) */
  updatedAt: number;
  updatedBy?: string;
  /** אצוות ייבוא חד-פעמי שיצרה או מיזגה את הרשומה (למשל `yoni_tasks_legacy_import_01`) */
  importBatch?: string;
  /** מזהה המקור היציב בתוך האצווה - הוא שהופך ייבוא חוזר ל-idempotent */
  importKey?: string;
  /** (רשות, 2026-10-15) סניף ההשכרות שהמשימה נוצרה עבורו בהחלת תבנית פתיחת סניף.
   *  חסר בכל משימה רגילה/ישנה. */
  branchId?: string;
  /** (רשות, 2026-10-15) התבנית (`n_branch_templates`) שממנה נוצרה המשימה. יחד עם `branchId`
   *  זה מה שמזהה "התבנית כבר הוחלה בסניף הזה" - בלי שדה נוסף על הסניף. */
  templateId?: string;
}

/** צעד אחד בתבנית פתיחת סניף. */
export interface BranchTemplateStep {
  title: string;
  note?: string;
}

/**
 * collection: n_branch_templates (חדש, 2026-10-15, מסמך המשך סעיף 50) - תבנית צעדים לפתיחת
 * סניף השכרות. נוצרת ונערכת בידי בעלים בלבד; השמירה היא האישור (`approvedBy`/`approvedAt`).
 * החלה על סניף **מעתיקה** את הצעדים כמשימות ב-`n_personal_tasks` (עם `branchId`+`templateId`) -
 * עריכת התבנית לאחר מכן לא משנה משימות שכבר נוצרו, וההחלה לא משנה את התבנית.
 */
export interface BranchTemplate {
  id: string;
  name: string;
  steps: BranchTemplateStep[];
  approvedBy?: string;
  approvedAt?: number;
  createdBy?: string;
  createdAt: number;
  updatedAt: number;
  updatedBy?: string;
  /** הוצאה משימוש (לא מחיקה) - לא מוצעת להחלה, נשארת לתיעוד */
  archivedAt?: number | null;
}

/** collection: n_personal_task_comments - הערות כרונולוגיות על משימה אישית */
export interface PersonalTaskComment {
  id: string;
  taskId: string;
  body: string;
  createdBy?: string;
  createdAt: number;
  editedAt?: number | null;
}

/** ברירות המחדל של משימה חדשה - כותרת ודחיפות מספיקות ליצירה מהירה (סעיף 6). */
export const PERSONAL_TASK_DEFAULTS = {
  priority: "normal" as PersonalTaskPriority,
  status: "new" as PersonalTaskStatus,
};

/** הסטטוסים שנחשבים "רשימה פעילה" - כל מה שאינו הושלם, בוטל או נמחק (סעיף 9). */
export const ACTIVE_PERSONAL_TASK_STATUSES: readonly PersonalTaskStatus[] = [
  "new",
  "open",
  "in_progress",
  "waiting",
] as const;

/* ================================================================== *
 * מודל שלוש השכבות — שכבה 2 (נכסים) ושכבה 1 (תנועות)
 *
 * The three questions the business is asked, each answered by its own layer, so a shekel is
 * recorded once and looked at from as many angles as needed:
 *   שכבה 1 · כסף     — "איפה הכסף שלי עכשיו?"          -> Transaction (n_tx)
 *   שכבה 2 · נכסים   — "מה יש לי, איפה, וכמה זה עלה?"  -> Purchase / Item / ItemMove
 *   שכבה 3 · רווחיות — "כמה הרווחתי, ואיפה?"           -> the branch book (existing collections)
 *
 * The founding rule: buying equipment is NOT an expense, it is a conversion of money into an
 * asset. A capital transaction stops at layer 2 and becomes items; the items carry their cost
 * with them from the warehouse to a branch WITHOUT a single new shekel being recorded. That is
 * why per-branch investment and the owner's cash-out can both be true at once, and why neither
 * can double-count the other.
 * ================================================================== */

/** What a physical unit is. `other` covers anything bought that doesn't fit the four staples. */
export type ItemKind = "laptop" | "stick" | "bag" | "sim" | "other";

/** Where an item currently is: a branch id, or the warehouse sentinel (`"warehouse"`). */
export type ItemLocation = string;

/**
 * An item never leaves the books, it only changes status (פרק יג׳). Deleting a sold or broken
 * unit would break the balance of כלל 4 AND erase the knowledge that money was lost there, so
 * `sold` / `writeoff` / `lost` are terminal states, not removals.
 */
export type ItemStatus = "active" | "repair" | "sold" | "writeoff" | "lost";

/** Why an item moved. Deliberately has no amount attached anywhere - see ItemMove. */
export type ItemMoveReason =
  | "allocation"
  | "return"
  | "transfer"
  | "repair"
  | "writeoff"
  | "sale"
  | "branch_closed"
  | "initial";

/** One line of a supplier invoice: N units of one kind at one unit price. */
export interface PurchaseLine {
  kind: ItemKind;
  /** free-text name for the line, e.g. "Lenovo T480". Falls back to the kind's Hebrew label. */
  label?: string;
  qty: number;
  unitCost: number;
}

/**
 * collection: n_purchases — the supplier invoice itself (שכבה 2).
 *
 * Invariant enforced on write and re-checked by the integrity screen:
 *   Σ(line.qty × line.unitCost) === total === the linked transaction's amount
 * Creating a purchase creates exactly one capital Transaction and `Σ qty` Item documents; it
 * never creates an expense in any branch's book.
 */
export interface Purchase {
  id: string;
  /** ISO date of the invoice */
  date: string;
  /** YYYY-MM, derived from `date` */
  month: string;
  supplier: string;
  invoiceNo?: string;
  /** the invoice total, in ₪ */
  total: number;
  /** id of the capital n_tx document this purchase created (שכבה 1) */
  txId?: string;
  lines: PurchaseLine[];
  /** link/reference to the scanned invoice, if the owner has one */
  doc?: string;
  note?: string;
  createdAt: number;
}

/**
 * collection: n_items — one physical unit, with its REAL cost and its current location (שכבה 2).
 *
 * `unitCost` is the field the whole model rests on: it is what this specific unit actually cost
 * on its invoice, not a flat price-list estimate (n_cost_rates `kind: "once"`, now retired).
 * Investment in a branch = Σ unitCost of the items whose `location` is that branch - which is
 * why shipping equipment to a branch records no money at all.
 *
 * An item may be linked to the rental catalogue (n_laptops / n_sticks) so the same physical
 * machine isn't described twice: the item is the asset record, the laptop/stick doc is the
 * rental-pricing record.
 */
export interface Item {
  id: string;
  kind: ItemKind;
  label?: string;
  serial?: string;
  /** the invoice this unit came from; empty only for units back-filled without one */
  purchaseId?: string;
  /** what this unit actually cost, in ₪ */
  unitCost: number;
  /** ISO date the unit entered the business */
  acquiredAt: string;
  /** branch id, or WAREHOUSE_LOCATION. Mandatory - an item is in exactly one place (כלל 5). */
  location: ItemLocation;
  status: ItemStatus;
  /** n_laptops doc id this unit is the physical machine for */
  linkedLaptopId?: string;
  /** n_sticks doc id this unit is the physical stick for */
  linkedStickId?: string;
  /** ISO date the unit left the business (sold, written off or lost) */
  soldAt?: string;
  /** this unit's share of the sale proceeds; 0 for a write-off or a loss */
  soldPrice?: number;
  /** the incoming capital transaction the sale created; absent for a write-off */
  saleTxId?: string;
  /**
   * The branch the unit was in when it left (פרק יג׳). MANDATORY on any exit.
   *
   * Once a unit is sold, `location` no longer points at a branch - so without remembering where
   * it came from, the proceeds cannot be attributed and that branch's capital-return figure is
   * wrong forever. This is the single field that is easiest to forget and most expensive to omit.
   */
  lastBranchId?: string;
  note?: string;
}

/**
 * collection: n_item_moves — an item went from one place to another, and when.
 *
 * There is no amount field here, on purpose, forever (כלל 2): the cost travels with the item
 * itself, so a move can never create money. A screen that offers a sum field on a shipment is
 * the exact moment double counting is born.
 */
export interface ItemMove {
  id: string;
  itemId: string;
  from: ItemLocation;
  to: ItemLocation;
  /** ISO date */
  date: string;
  reason: ItemMoveReason;
  note?: string;
  createdAt: number;
}

/* ------------------------------------------------------------------ *
 * שכבה 1 — התנועה
 * ------------------------------------------------------------------ */

/**
 * Which layer a movement belongs to. This single field is the whole classification:
 *  - `operating` — real running income/cost. Goes to the branch book, splits with the partner.
 *  - `capital`   — equipment. Stops at the asset layer, NEVER enters a branch's operating book
 *                  and is never split with a partner (כלל 7). It is the owner's own capital.
 *  - `transfer`  — settling a debt (the partner's monthly transfer, a move between the owner's
 *                  own accounts). Neither income nor expense (כלל 8): the income it settles is
 *                  already recorded in the branch's book, so counting it again would duplicate.
 */
export type TxNature = "operating" | "capital" | "transfer";

export type TxDirection = "in" | "out";

/** Which unit of the business a transaction hangs on, in the profit-centre tree (פרק ה׳). */
export type TxBusiness = "rentals" | "computers" | "coworking" | "hq";

/**
 * The node a transaction hangs on. Tag at the LOWEST node actually known: when the branch is
 * unknown, `"shared"` (the business-wide parent node) is a correct answer, not a sloppy one.
 */
export interface TxNode {
  business: TxBusiness;
  /** a branch id, `"shared"` (the whole business unit) or `"hq"` (headquarters/overheads) */
  branchId: string;
}

/** One branch's slice of a transaction. Σ amount over allocations must equal tx.amount (כלל 3). */
export interface TxAllocation {
  branchId: string;
  amount: number;
}

/** A transaction that repeats monthly, expanded into per-month lines at read time. */
export interface TxRecurring {
  /** YYYY-MM, inclusive */
  from: string;
  /** YYYY-MM, inclusive; empty = still running */
  to?: string;
  /** day of month the charge falls on (1-31); display only */
  dayOfMonth?: number;
}

/**
 * collection: n_tx — every shekel that moves, recorded exactly once (שכבה 1, כלל 1).
 *
 * Replaces, as the single write path, what used to be seven separate sources: n_ah_income,
 * n_ah_expenses, n_var_expenses, n_fixed_expenses, n_multi_branch_expenses and n_ad_areas.
 * Existing documents in those collections are NOT migrated - they are projected into this same
 * shape at read time (apps/web/lib/tx-data.ts), the same "filter instead of migrate" technique
 * RETIRED_RATE_KEYS uses. New rows are written here.
 *
 * `amount` is ALWAYS the full sum before any split. `ownerShare` says how much of it is the
 * owner's economically - a plain number rather than an owner/partner/50-50 bucket, so a free
 * percentage (30% on the owner) needs no separate collection to express it.
 */
export interface Transaction {
  id: string;
  /** ISO date the money actually moved */
  date: string;
  /** YYYY-MM, derived from `date` */
  month: string;
  direction: TxDirection;
  /** the full amount, in ₪, before any split */
  amount: number;
  nature: TxNature;
  node: TxNode;
  desc: string;
  category?: string;
  /** who physically paid/received the cash. Affects settlement direction only, never the split. */
  paidBy?: "owner" | "partner";
  /** the owner's economic share of `amount`, in ₪ */
  ownerShare: number;
  /** per-branch split; empty/absent = the whole amount sits on `node`. Σ must equal `amount`. */
  allocations?: TxAllocation[];
  /** set when this row stands for a monthly recurring charge rather than a single dated payment */
  recurring?: TxRecurring | null;
  /** set only when `nature === "capital"` - the invoice this outflow paid for */
  purchaseId?: string;
  /** invoice / receipt reference */
  doc?: string;
  note?: string;
  /**
   * Who typed this row (פרק יד׳). Set when a branch manager enters an expense themselves, so the
   * owner's review list can show whose row it is. Absent on the owner's own entries.
   */
  enteredBy?: { userId: string; name: string; branchId: string };
  /**
   * ISO timestamp the owner ticked this row off the review list. The list is a REVIEW, never an
   * approval gate: the row counts in the settlement from the moment it is entered, whether or
   * not this is set. A gate would mean the branch manager has to wait for the owner, which is
   * exactly the friction the whole design avoids.
   */
  reviewedAt?: string;
  /** why the review list surfaced this row - set at entry time, cleared on review */
  flags?: TxFlag[];
  createdAt: number;
}

/**
 * Why a branch-entered row is worth a second of the owner's attention (פרק יד׳). None of these
 * blocks anything; they only sort the review list so the unusual rows float to the top. In an
 * ordinary month the list is almost empty.
 */
export type TxFlag =
  /** more than twice the branch's own average in this category over the last 3 months */
  | "spike"
  /** a category this branch has never had an expense in before */
  | "new_category"
  /** no receipt attached, above the amount threshold */
  | "no_receipt"
  /** dated into a month whose settlement with the partner has already been recorded */
  | "closed_month";

/* ============================================================================
 * הנה"ח ראשית — הכלל המרכזי
 * ==========================================================================*/

/**
 * `COUNTS_TO_MAIN_DOC` — התיעוד של `countsToMain`, שמופיע על כל סוגי ההוצאה וההכנסה.
 *
 * לכל שקל בעסק יש שתי שאלות נפרדות, והן לא אותה שאלה:
 *   1. **על מי הוא נופל בסניף** — זה `paidBy` / `owedBy` / `ownerPct`, וזה חשבון מול שותף.
 *   2. **האם הוא נכנס לספר הראשי** — זה `countsToMain`, וזה חשבון של העסק מול עצמו.
 *
 * עד היום השאלה השנייה נגזרה מהראשונה בכל מסך בדרך משלו, ולכן אותו סכום יכול היה
 * להיספר פעמיים או בכלל לא. עכשיו היא שדה אחד: הוצאה או הכנסה נכנסת לסה"כ של
 * `/dashboard/accounting` **אם ורק אם** `countsToMain === true`. אין נוסחה, אין מראה,
 * אין העתק — יש דגל, והמסך הראשי הוא סכום עליו.
 *
 * `undefined` נחשב `false` בכוונה: כל הדאטה ההיסטורי נכנס למצב "לא מתחשבן בראשי",
 * כך ששום סכום ישן לא מופיע פתאום בשורה התחתונה בלי שמישהו אמר שהוא שייך. את הדגל
 * מסמנים בטופס שבו ההוצאה נרשמת (`components/counts-to-main-field.tsx`).
 */
export type CountsToMain = boolean;

/** באיזה מודול נרשמה הוצאה קבועה משתנה / הוצאה נוספת. */
export type ExpenseScope = "computers" | "rentals" | "coworking" | "main";

/** סכום חודשי בודד של הוצאה קבועה משתנה. */
export interface RecurringVariableAmount {
  /** YYYY-MM */
  month: string;
  amount: number;
  /** ISO timestamp של העדכון האחרון לחודש הזה */
  updatedAt: string;
  note?: string;
}

/**
 * collection: `n_recurring_var_expenses` — **הוצאה קבועה משתנה**.
 *
 * חשמל, משכורת מזכירה, מע"מ. זו לא הוצאה קבועה (הסכום משתנה כל חודש) ולא הוצאה שוטפת
 * (היא חוזרת, ורוצים לראות אותה כשורה אחת לאורך שנה) — זו קטגוריה שלישית, ולכן היא
 * קולקשן שלישי ולא דגל על אחד משני הקיימים.
 *
 * המבנה הוא שורה אחת + סכום לכל חודש (`amounts`). חודש בלי סכום הוא חודש שעדיין לא
 * עודכן, וזה בדיוק מה שמסך התזכורת מחפש: `missingMonths()` ב-`lib/recurring-expenses.ts`.
 */
/**
 * כל כמה זמן ההוצאה נדרשת בפועל. זה לא נתון קוסמטי — הוא קובע באילו חודשים המערכת
 * מבקשת סכום (`dueMonths`), ולכן גם על מה היא מתריעה. ארנונה דו-חודשית שנרשמה כחודשית
 * מייצרת התראה שקרית בכל חודש שני, וזו בדיוק הסיבה שהשדה קיים.
 */
export type RecurringFrequency = "monthly" | "bimonthly" | "quarterly" | "yearly";

/** אורך המחזור בחודשים. `undefined` = חודשי, כדי שרשומות שנכתבו לפני השדה יישארו נכונות. */
export const RECURRING_FREQUENCY_MONTHS: Record<RecurringFrequency, number> = {
  monthly: 1,
  bimonthly: 2,
  quarterly: 3,
  yearly: 12,
};

/**
 * שינוי תדירות באמצע החיים של אותה הוצאה.
 *
 * חשמל שהיה דו-חודשי ועבר לחודשי הוא **אותה הוצאה**, ולכן פתיחת שורה שנייה בשביל
 * התדירות החדשה שוברת את הסיכום שבשבילו המודול קיים. במקום זה נשמר כאן קו-זמן: מהחודש
 * `from` והלאה התדירות היא `frequency`, והמחזור נמדד מחדש מאותו חודש.
 */
export interface RecurringFrequencyChange {
  /** החודש (YYYY-MM) שממנו התדירות החדשה תקפה */
  from: string;
  frequency: RecurringFrequency;
}

export interface RecurringVariableExpense {
  id: string;
  scope: ExpenseScope;
  /** הסניף שההוצאה שייכת לו. ריק/`SHARED_*` = כלל-מודולי; לא רלוונטי ב-scope "main". */
  branchId?: string;
  name: string;
  category?: string;
  /** ההוצאה נספרת מהחודש הזה והלאה */
  startDate: string;
  /** הפסקה: מהחודש הזה ואילך כבר לא מבקשים עדכון */
  endDate?: string;
  /**
   * תדירות החיוב. `undefined` = `monthly` (כל הרשומות שנוצרו לפני השדה). המחזור נמדד
   * מחודש ה-`startDate`: ארנונה דו-חודשית שהתחילה ב-01/2025 נדרשת ב-01, 03, 05 וכן הלאה.
   */
  frequency?: RecurringFrequency;
  /**
   * פריסה: לחלק תשלום רב-חודשי על פני חודשי המחזור שלו בדוחות החודשיים.
   *
   * ביטוח שנתי של 12,000 ₪ ששולם בינואר הוא 12,000 ₪ במזומן בינואר, אבל 1,000 ₪ עלות
   * בכל חודש. בלי פריסה ינואר נראה חודש קטסטרופלי ושאר השנה נראית זולה מכפי שהיא, ואי
   * אפשר להשוות חודש לחודש — וזו כל הסיבה לקיומו של השדה.
   *
   * `undefined` = פרוס (ברירת המחדל לתדירות רב-חודשית); `false` = הכל נופל בחודש התשלום.
   * בתדירות חודשית אין לשדה משמעות — מחזור של חודש אחד נפרס לעצמו.
   */
  spread?: boolean;
  /**
   * שינויי תדירות לאורך הזמן. `frequency` למעלה היא התדירות מ-`startDate`, וכל רשומה כאן
   * מחליפה אותה מחודש מסוים והלאה (חשמל דו-חודשי שעבר לחודשי ב-06/2026). ריק/חסר = תדירות
   * אחת לכל החיים, כפי שהיה לפני השדה. ראה `frequencySegments` ב-`lib/recurring-expenses.ts`.
   */
  frequencyChanges?: RecurringFrequencyChange[];
  /** סכום ברירת מחדל להצעה בעת עדכון חודש חדש */
  defaultAmount?: number;
  /** ראה `COUNTS_TO_MAIN_DOC` */
  countsToMain?: boolean;
  paidBy?: string;
  owedBy?: string;
  amounts: RecurringVariableAmount[];
}

/**
 * collection: `n_partner_payouts` — תשלום שהבעלים העביר לשותף-מחשבים חיצוני
 * (שלמה גולדשמידט וכיוצא בו), פר חודש.
 *
 * מזהה המסמך דטרמיניסטי: `${slug(partnerName)}_${month}`, כך שסימון "העברתי" הוא upsert
 * ולא יכול ליצור שתי רשומות לאותו חודש. מה שלא סומן פשוט לא קיים כאן — ומצטבר,
 * כי החישוב ב-`lib/partner-payouts.ts` מחסיר את מה שכן שולם מהמצטבר של כל החודשים.
 */
export interface PartnerPayout {
  id: string;
  partnerName: string;
  /** YYYY-MM */
  month: string;
  /** כמה שולם בפועל עבור החודש הזה */
  paidAmount: number;
  paidAt?: string;
  note?: string;
}

/* ────────────────────────────────────────────────────────────────────────────
 * תפעול חדרי מחשבים (`/dashboard/operations`)
 * ──────────────────────────────────────────────────────────────────────────── */

/** למי הפריט/המשימה שייכים: לכל הסניפים, או לרשימת סניפים מפורשת. */
export type OpsScope = "all" | "branches";

/**
 * collection: `n_ops_stock_items` — הגדרת פריט מלאי אחד, נקבעת בצד המנהל
 * ("הגדרות תפעול"). הסניף לא מזין כמויות; הוא רק מסמן V/X מול ההגדרה הזו.
 */
export interface OpsStockItem {
  id: string;
  /** שם הפריט כפי שמוצג לסניף (למשל "עטים") */
  name: string;
  /** כמה אמורים להיות תמיד בסניף. טקסט חופשי-כמותי שמוצג ליד הפריט, לא נספר. */
  targetQty: number;
  /** יחידת מידה להצגה (למשל "יח'", "חבילות"). ריק = בלי יחידה. */
  unit?: string;
  scope: OpsScope;
  /** רלוונטי רק כש-`scope === "branches"` */
  branchIds: string[];
  /** סדר הצגה ברשימה (עולה) */
  order: number;
  /** פריט שכבוי לא מוצג לסניפים ולא נספר, אבל ההיסטוריה שלו נשמרת */
  active: boolean;
  createdAt?: string;
}

/** מה הסניף סימן מול פריט מלאי: יש / חסר. */
export type OpsStockMark = "ok" | "missing";

export interface OpsStockMarkEntry {
  status: OpsStockMark;
  /** הערה חופשית, בעיקר כשסומן "חסר" */
  note?: string;
  at: string;
  by?: string;
}

/**
 * collection: `n_ops_stock_checks` — בדיקת המלאי של סניף אחד בחודש אחד.
 *
 * מזהה המסמך דטרמיניסטי: `${branchId}__${periodKey}` (`periodKey` = `YYYY-MM`).
 * **כאן נמצא ה"איפוס בכל ראשון לחודש"**: אין job שמוחק כלום — חודש חדש הוא פשוט
 * מסמך חדש שעוד לא קיים, ולכן כל הסימונים מתחילים ריקים.
 */
export interface OpsStockCheck {
  id: string;
  branchId: string;
  /** YYYY-MM */
  periodKey: string;
  /** מפתח = `OpsStockItem.id` */
  marks: Record<string, OpsStockMarkEntry>;
  updatedAt?: string;
  updatedBy?: string;
}

export type OpsTaskFreq = "weekly" | "monthly";

/**
 * collection: `n_ops_tasks` — הגדרת משימה שבועית/חודשית, נקבעת בצד המנהל.
 * הסניף רק מסמן V על ביצוע בתקופה הנוכחית.
 */
export interface OpsTask {
  id: string;
  name: string;
  /** פירוט/הוראות ביצוע, אופציונלי */
  details?: string;
  freq: OpsTaskFreq;
  scope: OpsScope;
  /** רלוונטי רק כש-`scope === "branches"` */
  branchIds: string[];
  order: number;
  active: boolean;
  createdAt?: string;
}

export interface OpsTaskDoneEntry {
  at: string;
  by?: string;
}

/**
 * collection: `n_ops_task_checks` — ביצועי המשימות של סניף אחד בתקופה אחת.
 *
 * מזהה המסמך דטרמיניסטי: `${branchId}__${periodKey}`, כאשר `periodKey` הוא
 * `YYYY-Www` למשימות שבועיות ו-`YYYY-MM` לחודשיות. לכן לסניף יש בו-זמנית מסמך
 * שבועי ומסמך חודשי, וגם כאן האיפוס הוא מעבר תקופה ולא מחיקה.
 */
export interface OpsTaskCheck {
  id: string;
  branchId: string;
  periodKey: string;
  /** מפתח = `OpsTask.id` */
  done: Record<string, OpsTaskDoneEntry>;
  updatedAt?: string;
  updatedBy?: string;
}

/** collection: n_help_questions — כל שאלה שנשאלה במרכז העזרה (`/dashboard/help`), כדי שהבעלים
 *  יראה במה המשתמשים נתקעים וישפר את ההדרכה. נכתב רק ע"י מרכז העזרה; `app.html` לא קורא אותו. */
export interface HelpQuestion {
  id: string;
  question: string;
  answer: string;
  /** "ai" = תשובת העוזר החכם, "faq" = הותאמה שאלה נפוצה, "none" = לא נמצאה תשובה */
  source: "ai" | "faq" | "none";
  /** מזהי השאלות הנפוצות שהוצעו (במצב faq) */
  matchedIds?: string[];
  /** "owner" = בעלים/מזכירה, "renter" = שותף בסניף השכרות */
  audience: "owner" | "renter";
  userEmail: string;
  userName?: string;
  /** סימון המשתמש: האם התשובה עזרה. חסר = לא סומן */
  helpful?: boolean;
  createdAt: string; // ISO
}

/** שלבי "מדד הסניפים" שהבעלים מסמן ידנית. 1, 4 ו-7 מחושבים אוטומטית ולא נשמרים. */
export type BranchProgressManualStage = "2" | "3" | "5" | "6";

export interface BranchProgressMark {
  done: boolean;
  at?: string;
  by?: string;
}

/**
 * collection: `n_branch_progress` — מדד ההתקדמות של סניף השכרות (`/dashboard/rentals/progress`).
 *
 * מזהה המסמך הוא ה-`branchId`. מחזיק רק את הסימונים הידניים (שלבים 2/3/5/6);
 * שלב 1 (פתיחה), 4 (מחשבים וסימים הוזנו) ו-7 (150 ₪ נטו למחשב) נגזרים מהנתונים בזמן קריאה.
 */
export interface BranchProgress {
  id: string;
  marks: Partial<Record<BranchProgressManualStage, BranchProgressMark>>;
  updatedAt?: string;
}

/**
 * לאן יעד מחובר באתר — מאיפה נלקח הביצוע בפועל.
 *  - `branch`: סניף אחד (`branchId`), לפי סוג הסניף.
 *  - `coworking_all`: כל סניפי המשרד השיתופי יחד.
 *  - `laptop_sales`: מכירות המחשבים מתוך סניפי ההשכרות (`n_laptop_sales`).
 *  - `computer_sales`: הכנסות מסוג "מכירת מחשבים" בהנה"ח הראשית (`n_ah_income`, `type: "sale"`).
 *  - `new_rentals`: סניפי ניידים חדשים — כל סניף השכרות פעיל שאף שורת יעד אחרת לא מחוברת אליו.
 *  - `inactive`: קו עסקי שלא פעיל כרגע — מוצג באפור ולא נכנס לסך היעדים.
 *  - `none`: אין באתר נתון לשורה הזו — היעד מוצג בלבד.
 */
export type GoalLinkKind =
  | "branch"
  | "coworking_all"
  | "laptop_sales"
  | "computer_sales"
  | "new_rentals"
  | "inactive"
  | "none";

/**
 * collection: `n_goals` — שורת יעד חודשית (`/dashboard/goals`), מיובאת מקובץ האקסל של היעדים.
 *
 * כל הסכומים הם **לחודש**. הביצוע בפועל לא נשמר כאן — הוא נגזר מנתוני האתר בזמן קריאה,
 * ראו `apps/web/lib/goals.ts`. ייבוא חוזר מחליף את השורות אבל שומר את החיבור (`linkKind` /
 * `branchId`) של שורה שהשם שלה לא השתנה.
 */
export interface Goal {
  id: string;
  /** השם כפי שמופיע בקובץ, למשל "ניידים צפת" */
  label: string;
  order: number;
  /** יעד מחזור חודשי, ₪ */
  turnover: number;
  /** יעד רווחיות חודשי, ₪ (מידע בלבד) */
  profit?: number;
  /** מספר המחשבים כפי שנרשם בקובץ ("מס כיום") */
  computersNow?: number;
  /** יעד מספר המחשבים ("יעד במספר") */
  computersTarget?: number;
  linkKind: GoalLinkKind;
  branchId?: string;
  updatedAt?: string;
}


/**
 * מה נעשה מול ההנה"ח הראשית עבור שורה בטאב ההשקעה (`lib/investment-main-sync.ts`):
 * `created` — הטאב יצר מסמך בראשי (`collection`/`id`), ועריכה/מחיקה של השורה מעדכנות אותו;
 * `linked` — הסכום נכתב לחודש חסר בהוצאה חוזרת שכבר הייתה בראשי, ושום דבר שם לא נוצר ולא נמחק.
 */
export interface InvestmentMainSync {
  mode: "created" | "linked";
  collection: string;
  id: string;
  /** YYYY-MM — רק ב-`linked` של הוצאה חד-פעמית */
  month?: string;
}

/** סוגי תנועה בספר ההשקעה (`/dashboard/investment`). ראו SPEC, פרק "השקעה — יצחק ברון". */
export type InvestmentEntryKind =
  /** כסף שהמשקיע העביר לפרויקט (הגדלת קרן ההשקעה) */
  | "deposit"
  /** הוצאה של הפרויקט (פיתוח, שיווק, תפעול, שכר מפתחת...) */
  | "expense"
  /** הכנסה של הפרויקט (מזכה בחלוקת רווחים שוטפת) */
  | "income"
  /** תשלום רווחים שוטף למשקיע (25%) */
  | "profit_payout"
  /** החזר מקרן ההשקעה למשקיע (פירעון) */
  | "principal_return";

/**
 * collection: `n_investment_entries` — שורה בספר ההשקעה של הפרויקט מול המשקיע.
 *
 * `expenseType` רלוונטי רק ל-`expense`: `capital` = הקמה/פיתוח שממומן מקרן ההשקעה, `operating` =
 * הוצאה שוטפת שמנוכה מההכנסות לפני חלוקת הרווחים. חסר = `capital`.
 * `source` = `"import"` לשורה שיובאה מהספר הקיים (להגנה מכפילות עם `sourceRef`).
 */
export interface InvestmentEntry {
  id: string;
  kind: InvestmentEntryKind;
  /** YYYY-MM-DD — התאריך שבו הכסף עבר בפועל */
  date: string;
  amount: number;
  description: string;
  category?: string;
  expenseType?: "capital" | "operating";
  /**
   * רק ב-`deposit`: למה ההעברה מיועדת — `entry_fee` דמי כניסה (80,000 ₪) או `costs` עלות פיתוח והוצאות.
   * חסר = נכנס קודם לדמי הכניסה ורק מה שעודף עליהם נחשב עלויות.
   */
  purpose?: "entry_fee" | "costs";
  note?: string;
  /** `recurring` = שורה וירטואלית שנגזרת מ-`InvestmentRecurringExpense` ולא נשמרת ב-Firestore */
  source?: "manual" | "import" | "recurring";
  sourceRef?: string;
  recurringId?: string;
  mainSync?: InvestmentMainSync;
  createdAt: string;
  createdBy?: string;
}

/**
 * collection: `n_investment_recurring` — הוצאה חודשית קבועה בטאב ההשקעה. נרשמת פעם אחת; נצברת
 * כהוצאה אחת לכל חודש מ-`startDate` (באותו יום בחודש, מתוקן לאורך החודש) ועד `endDate` או היום,
 * המוקדם. הסמנטיקה כמו `FixedExpense` של סניף. השורות החודשיות לא נשמרות — נגזרות בכל קריאה.
 */
export interface InvestmentRecurringExpense {
  id: string;
  name: string;
  amount: number;
  /** YYYY-MM-DD */
  startDate: string;
  /** YYYY-MM-DD, רשות — מהחודש הבא אחריו ההוצאה כבר לא נצברת */
  endDate?: string;
  category?: string;
  expenseType?: "capital" | "operating";
  note?: string;
  mainSync?: InvestmentMainSync;
  createdAt: string;
}
