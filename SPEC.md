# איפיון מערכת — ultranet-platform

> מסמך חי. יש לעדכן אותו בכל שינוי פיצ'ר, מודול, מודל נתונים או אינטגרציה
> (ראה כלל תחזוקת התיעוד ב-[`CLAUDE.md`](CLAUDE.md)).
>
> עודכן לאחרונה: 2026-10-15

## תוכן עניינים
1. [סקירה כללית](#1-סקירה-כללית)
2. [ארכיטקטורה](#2-ארכיטקטורה)
3. [סטאק טכנולוגי](#3-סטאק-טכנולוגי)
4. [הרצה והגדרת סביבה](#4-הרצה-והגדרת-סביבה)
5. [תפקידים והרשאות](#5-תפקידים-והרשאות)
6. [אימות (Authentication)](#6-אימות-authentication)
7. [מודל הנתונים (Firestore)](#7-מודל-הנתונים-firestore)
8. [מודולים ופיצ'רים](#8-מודולים-ופיצרים)
9. [אינטגרציות חיצוניות](#9-אינטגרציות-חיצוניות)
10. [עקרונות מפתח והחלטות ארכיטקטורה](#10-עקרונות-מפתח-והחלטות-ארכיטקטורה)
11. [מפת קבצים מרכזיים](#11-מפת-קבצים-מרכזיים)
12. [פרק יד׳ — מה מנהל הסניף מזין בעצמו](#12-פרק-יד-—-מה-מנהל-הסניף-מזין-בעצמו)

---

## 1. סקירה כללית

**אולטרנט (ultranet)** היא מערכת ניהול מאוחדת לעסק המנהל מספר קווי פעילות בכמה
סניפים:

- **חדרי מחשבים** — ניהול מכשירים, מדפסות, קריאות שירות (tickets), משימות ומלאי.
- **השכרות** — השכרת מחשבים ניידים וסטיקים סלולריים ללקוחות, כולל תמחור, גבייה
  והנהלת חשבונות ברמת סניף.
- **משרד שיתופי (coworking)** — ניהול עמדות ולקוחות עם תשלום חודשי.
- **הנהלת חשבונות** — הכנסות/הוצאות, מסלולי גבייה, והתחשבנות שותפים.
- **חנות סניפים** (`/dashboard/store`, הרשאה `store`) — פנימית, **רק לסניפים שהבעלים סימן** (הרשאה בשיוך
  המשתמש). מנהל סניף מתאים מחשב ללקוח (לפי רצון הלקוח / לפי שאלות), הבקשה נשלחת לבעלים/מזכירה שמחזירים
  טווח מחיר הערכה (מחיר שוק + מרווח) ו-1 עד 3 אפשרויות; ובנוסף נהלים והדרכות התקנה. שלב א' בלי מלאי.

המערכת מרובת-סניפים ומרובת-משתמשים, עם הרשאות לפי תפקיד (owner / partner /
employee) ולפי מודול. זהו **הדור הבא של `app.html`** — אפליקציית עמוד יחיד ישנה
שעדיין רצה במקביל על אותו מסד נתונים.

---

## 2. ארכיטקטורה

מונורפו מנוהל ב-**pnpm workspaces + Turborepo**:

```
ultranet-platform/
├── apps/
│   ├── web/            Next.js 14 (App Router) — האפליקציה הראשית
│   └── api/            NestJS — שירות API (על אותו Firestore)
├── packages/
│   └── shared-types/   טיפוסי TS משותפים = סכימת ה-Firestore
├── turbo.json          פייפליין build/dev/lint/typecheck
├── pnpm-workspace.yaml
└── tsconfig.base.json
```

- **`apps/web`** — הלקוח והשרת של המשתמש. משתמש ב-App Router: `page.tsx` הן
  Server Components, מוטציות דרך Server Actions (`actions.ts`), חלקים
  אינטראקטיביים בקומפוננטות `*-client.tsx`. גישה ל-Firestore דרך
  `firebase-admin` (צד שרת בלבד).
- **`apps/api`** — שירות NestJS נפרד שקורא מאותו פרויקט Firestore
  (`ultranet-e94aa`). כרגע כולל מודול `branches` לדוגמה + מודול Firebase.
- **`packages/shared-types`** — מקור אמת יחיד לטיפוסי הדומיין; משקף שם-לשם את
  קולקשני ושדות ה-Firestore.

---

## 3. סטאק טכנולוגי

| שכבה | טכנולוגיה |
|------|-----------|
| שפה | TypeScript (strict), Node ≥ 20 |
| Frontend/SSR | Next.js 14 (App Router), React 18 |
| עיצוב | Tailwind CSS (RTL, ממשק בעברית) |
| אימות | NextAuth 4 (Credentials + Email-code + Google) |
| API נוסף | NestJS |
| DB | Firebase / Firestore (`firebase-admin`) |
| מייל | Resend, EmailJS (`@emailjs/browser`) |
| תשלומים | Nedarim Plus (טוקניזציה + חיוב) |
| קבצים/אקסל | `xlsx` (ייצוא/ייבוא לקוחות) |
| Build | Turborepo, pnpm 9 |

---

## 4. הרצה והגדרת סביבה

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local
pnpm dev        # turbo run dev — מריץ web + api
```

משתני סביבה (`apps/web/.env.example`):

| משתנה | תיאור |
|-------|-------|
| `FIREBASE_PROJECT_ID` | `ultranet-e94aa` |
| `FIREBASE_CLIENT_EMAIL` | חשבון שירות Firebase Admin |
| `FIREBASE_PRIVATE_KEY` | מפתח פרטי של חשבון השירות |
| `NEXTAUTH_SECRET` | סוד NextAuth |
| `NEXTAUTH_URL` | כתובת הבסיס (localhost:3000 בפיתוח) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | אופציונלי — כניסת Google |
| `ANTHROPIC_API_KEY` | אופציונלי — העוזר החכם של מרכז העזרה (`/dashboard/help`). בלעדיו מרכז העזרה עונה מתוך השאלות הנפוצות בלבד |

ל-`apps/api` קובץ `.env.example` נפרד עם פרטי Firebase.

---

## 5. תפקידים והרשאות

מוגדר ב-`apps/web/lib/perms.ts` ו-`packages/shared-types` (`AppUser`).

**תפקידים (`UserRole`):** `owner` · `partner` · `employee`.

**מפתחות הרשאה (`PermKey`):**
`branches` · `computers` · `rentals` · `coworking` · `accounting` · `tasks` · `charging` · `shop` · `store` · `duxus` · `investment`.

### שיוכים — כמה תפקידים לאותו אדם

אותו אדם יכול להיות **שותף שמנהל סניף השכרות וגם עובד תחזוקה בחדר מחשבים**. `role` יחיד
ו-`branchId` יחיד לא ידעו לבטא את זה: כל בחירה ביניהם נותנת לו או יותר מדי (תפקיד שותף גם
בחדר המחשבים) או פחות מדי (הוא לא מגיע לסניף השני בכלל).

לכן `n_users.assignments` (`UserAssignment[]`) מחזיק את **כל הכובעים**, כל אחד עם
`role` + `branchId` + `branchType` + `perms` משלו.

- **אין מיגרציה.** `role` / `branchId` / `perms` נשארים השדות הקנוניים ומשקפים תמיד את
  `assignments[0]` — `app.html` ו-`n_approved_emails` ממשיכים לקרוא אותם כרגיל.
- **משתמש בלי `assignments`** (או עם אחד) מקבל ב-`getAssignments` שיוך יחיד שנגזר מהשדות
  הישנים, ולכן מתנהג בדיוק כמו קודם.
- **איזה כובע חל איפה:** `resolveModuleScope(session, key)` בוחר לפי `branchType` של השיוך
  מול סוג הסניף של המודול (`branches`/`computers`/`tasks` → חדרי מחשבים, `rentals`/`charging`
  → השכרות, `coworking` → משרד שיתופי). מודול שאינו תלוי סניף (`accounting`, `shop`, `duxus`)
  לוקח את כל הכובעים ואת התפקיד החזק שבהם.
- `branchType` הוא **דנורמליזציה מכוונת** על השיוך — בלעדיו כל רינדור היה דורש שאילתה
  נוספת ל-`n_branches`. טופס המשתמשים כותב אותו מחדש בכל שמירה.

**כללי גישה:**
- `owner` — עובר תמיד את כל הבדיקות (branchId = `"all"`).
- `partner` / `employee` — עוברים רק אם ל**כובע שחל במודול הזה** יש `perms[key] === true`.
- `requireModuleAccess(key, opts?)` — שער כניסה למודול; מפנה ל-`/dashboard` בהיעדר
  הרשאה, ול-`/login` בהיעדר session. **מחזיר session שבו `role`/`branchId` הם של הכובע
  שחל במודול** — ולכן כל המסכים ממשיכים לקרוא `session.user?.branchId` כרגיל.
- `requireAnyModuleAccess([keys])` — מסך שמספיקה לו אחת מכמה הרשאות (מסך המשימות).
- `ModuleScope.allows(branchId)` — הבדיקה הנכונה כשלמשתמש יכול להיות יותר מסניף אחד
  במודול. `session.user?.branchId` הוא הסניף הראשי בלבד.
- `scopedSession(key)` — אותו דבר ל-Server Actions (זורק במקום להפנות).
- `roleAtBranch(session, branchId)` — לקוד משותף לכמה סוגי סניפים (`recurring-expenses`),
  שבו הסניף ולא המודול הוא שקובע.
- `requireOwner()` — למסכים ברמת בעלים בלבד (למשל הנהלת חשבונות מרכזית). בעלים בכל אחד
  מהכובעים נחשב בעלים (`isOwnerSession`).
- `viewClientBranchIds` — שיתוף ראייה של לקוחות בין סניפים (cross-branch).
- `charging` — הרשאה נפרדת המתירה חיוב כרטיסים (gate ל-UI וגם בצד שרת).

### עובד מול מנהל בחדרי מחשבים

`managerOnly: true` ב-`requireModuleAccess` הוא הגבול בין **לתפעל** לבין **לראות את הכסף**:

| מסך | מי נכנס |
|---|---|
| `/operations/stock` (עדכון מלאי — **מוסתר מ-2026-10-15**, מפנה למשימות) | הרשאת `computers` — גם עובד |
| `/operations/tasks` (משימות) | הרשאת `computers` **או** `tasks` — גם עובד |
| `/branches` (ניהול סניפים) | `branches` + **בעלים או שותף** |
| `/expenses` (הוצאות הסניף) | `computers` + **בעלים או שותף** |
| `/computer-rooms-accounting` (הנה"ח הסניף) | `computers` + **בעלים או שותף** |

עד השינוי הזה מפתח `computers` — שמוצג בטופס כ"מלאי" — פתח את שלושת הטאבים האחרונים גם
לעובד, כלומר עובד תחזוקה ראה את ההוצאות ואת עלות ההקמה והרווח של הסניף. זה נסגר גם במסכים
וגם ב-Server Actions (`requireBranchAccess` בכל אחד מהם), לא רק בהסתרת הטאב.

(מ-2026-10-15 המפתח `computers` מוצג בטופס המשתמש כ"חדרי מחשבים" ולא כ"מלאי", כי המלאי הוסתר.
המפתח, ההרשאות ומי שמחזיק בהן לא השתנו.)

**שימו לב למשתמשים קיימים:** עובד עם `computers` ממשיך לקבל מלאי ומשימות; ההוצאות
וההנה"ח שלו נסגרות. כדי להחזיר לו אותן יש להגדיר אותו שותף באותו סניף.

מפתח `tasks` היה עד כה **מת** — הוא נשמר, הופיע בטופס ואפשר כניסה ל-layout של חדרי
מחשבים, אבל אף מסך לא נשמר בו והמשתמש הוחזר מיד ל-`/dashboard`. כעת הוא מגן על מסך
המשימות, ומאפשר לתת משימות בלי מלאי.

הניווט (`lib/nav-items.ts`) מסנן פריטים לפי **איחוד ההרשאות של כל הכובעים**
(`unionPerms`) — אחרת מי שיש לו שני תפקידים היה רואה רק את המודול של הראשון. אותו איחוד
משמש בדף הבית, שהוא המסך היחיד שמסתכל על כמה מודולים בבת אחת; שם כל כרטיס מסונן לפי
הכובע של המודול שלו.

**הספר הראשי הוא גבול ההרשאה:** השותף לא "מסונן" מההנה"ח הראשית — פשוט אין לו אליה גישה.
אין שדה להסתיר, אין מסך לחסום, ואין באג הרשאות שממתין לקרות: **כל** מסכי
`/dashboard/accounting` דורשים `requireOwner()`. השותף רואה את הסניף שלו (`/rentals/accounting`,
`/expenses/[id]`, שאליו הוא מגיע בהפניה אוטומטית מ-`/rentals/expenses` לפי ה-session ולא לפי
הטופס). החריגה היחידה, וההכרחית: השותף רואה **כמה** מחשבים וסטיקים יש אצלו, כי הוא חייב
לתפעל אותם — אבל לא כמה הם שווים.

אותו גבול חל גם **בתוך** מסך משותף: ב-`/rentals/accounting` השותף לא מקבל את טבלת ה-`owner*`
של הבעלים מסוננת לשורה אחת, אלא מסך אחר לגמרי — שש משבצות עם החלק שלו וחשבון פתוח. ראו
`PartnerAccountingView` בסעיף 10.

---

## 6. אימות (Authentication)

מוגדר ב-`apps/web/lib/auth.ts` (NextAuth, אסטרטגיית JWT). שלושה providers:

1. **מייל + סיסמה** — נבדק מול `n_users` (השדה `pass`, plaintext legacy — תואם
   ל-`app.html`; יש להחליף לאימות תקין לפני חשיפה חיצונית).
2. **קוד באימייל** (`email-code`) — מייל חייב להופיע ב-`n_approved_emails`; קוד
   חד-פעמי נשמר ב-`n_login_codes` עם תפוגה, ונמחק אחרי שימוש.
3. **Google** — מצליח רק אם כתובת ה-Gmail כבר קיימת ב-`n_users`.

ה-JWT מסנכרן מחדש `role` / `branchId` / `perms` / `viewClientBranchIds`
מ-Firestore כל ~2 דקות, כך ששינויי הרשאה נכנסים לתוקף בלי צורך בכניסה מחדש.
**הערה חשובה למימוש**: `getServerSession()` מריץ את ה-callback אבל אין לו תשובה לכתוב
אליה, ולכן ה-`branchSyncedAt` המעודכן נזרק ולא נשמר בעוגייה — חלון ה-2 דקות שעל הטוקן
לעולם לא נסגר בזמן רינדור. לכן הקריאה ל-`n_users` עצמה מקושרת לפי אימייל באותו חלון
(`loadUserForSync` ב-`lib/auth.ts`); בלי זה כל קריאת session בצד שרת הייתה שאילתה נפרדת,
ובכל דף יש לפחות שתיים (layout ואז `requireModuleAccess`) ועוד אחת לכל Server Action.
פעולות עריכת משתמש קוראות ל-`invalidateUserSyncCache(email)` כדי ששינוי הרשאה ייכנס לתוקף
מיד ולא בסוף החלון. בנוסף קיים אימות מכשיר (`/verify-device`, `lib/device-trust.ts`).

---

## 7. מודל הנתונים (Firestore)

כל השמות בתחילית `n_`. הטיפוסים ב-`packages/shared-types/src/index.ts`.
**אין לשנות שמות שדות/קולקשנים ללא התאמה ל-`app.html` ולדאטה הקיים.**

> **קולקשני שכבות 1–2 (`n_tx`, `n_purchases`, `n_items`, `n_item_moves`, `n_cost_rates`) —
> הדאטה נשאר, המסכים נמחקו (2026-09).** `lib/tx.ts` / `lib/tx-data.ts` / `lib/assets*.ts`
> ממשיכים לשרת את חישוב ההשקעה ב-`/dashboard/computer-rooms-accounting`, אבל מסכי ההזנה
> שלהם (`entries`, `purchases`, `inventory`, `sales`) הוסרו יחד עם מודל שלוש השכבות. אין
> מיגרציה ואין מחיקת דאטה.
>
> **`n_tx` אינו נקרא היום ע"י אף מסך הנה"ח.** `lib/branch-accounting-data.ts` — המקור של
> `/rentals/accounting` ושל ההנה"ח הראשית — קורא `n_fixed_expenses` ו-`n_var_expenses` בלבד.
> לכן `n_tx` הוא כרגע קולקשן היסטורי: יש בו מסמכים, אבל הם לא מגיעים לשום דוח. ראו פרק יד׳.

> **`countsToMain` — שדה רוחבי.** מופיע על `FixedExpense`, `VariableExpense`,
> `MultiBranchExpense`, `RecurringVariableExpense`, `AccountingExpense` ו-`CoworkingPayment`.
> הוא ורק הוא קובע אם השורה נכנסת לסה"כ של ההנה"ח הראשית. `undefined` = `false`.
> ראו `COUNTS_TO_MAIN_DOC` בטיפוסים ואת סעיף ההנה"ח למטה.
>
> **החריג היחיד: `Branch.setupCountsToMain`** (עלות הקמה של סניף) — שם `undefined` = `true`.
> זו אינה שורה שמישהו הזין אלא שדה אחד לסניף שגלוי בטופס, ולכן אין סיכון ששורות ותיקות
> ייסחפו לספר בדיעבד; הבעלים ביקש שעלויות ההקמה ייכנסו לראשי, והצ'קבוקס משמש להחריג סניף
> ולא לצרף אותו. הכלל חי ב-`setupCostCountsToMain()` ב-`apps/web/lib/counts-to-main.ts`
> ואסור לקרוא את השדה ישירות.

| קולקשן | טיפוס | תיאור |
|--------|-------|-------|
| `n_branches` | `Branch` | סניפים; סוג (`computers`/`rentals`/`coworking`), אחוזי בעלים/שותף, `parentBranchId` (בסניף השכרות תמיד `null`: **אין תתי-סניפים** - מ-10/2026 כל סניף השכרות הוא שלי או בשותפות ישירה מולי, האפשרות "תת שותפות" הוסרה מהטופס ו-`parentPct` נמחק בכל שמירה; `parentPct` מעולם לא נכנס לחישוב), מסלול גבייה, דגלי גבייה/קבלות, `phone` (רשות - טלפון ליצירת קשר), `openedAt` (רשות - תאריך פתיחת הסניף; ממנו ואילך מחושבות ההכנסות וההוצאות, ראו "תאריך פתיחה" בסעיף ההנה"ח), `notStarted` (רשות - סימון ידני "עדיין לא התחיל לפעול" שגובר על כל נתון שכבר הוזן), `rentalPricing` (רשות - מחירון ברירת המחדל של סניף השכרות, ראו `/pricing`), `deleted`/`deletedAt` (רשות - soft-delete טכני, ראו סעיף 10 `/branches`), `closedAt` (רשות - **תאריך הסגירה העסקי**, שאינו `deletedAt`: סניף שנסגר ב-15 ביולי וסומן כמחוק רק בספטמבר חייב להפסיק לצבור מיולי; ראו פרק טו׳ בסעיף 8), `expensePolicy` (רשות - מי משלם כל קטגוריה חוזרת בסניף; ממנו נגזר `paidBy` של כל הוצאה שמנהל הסניף מזין, ראו "מה מנהל הסניף מזין" בסעיף 8), `setupCost` (רשות - סך עלות ההקמה של חדר מחשבים), `setupItems` (רשות - `SetupCostItem[]`, פירוט עלות ההקמה: `label` + `amount` לכל שורה; כשהוא קיים `setupCost` הוא בדיוק סכום השורות), `setupCountsToMain` (רשות - האם עלות ההקמה נספרת בהנה"ח הראשית; **ברירת המחדל הפוכה מ-`countsToMain` הרגיל: `undefined` = כן נספר**, ראו סעיף ההנה"ח הראשית) |
| `n_users` | `AppUser` | משתמשים; תפקיד, סניף, `perms`, `viewClientBranchIds`. `assignments` (רשות) - `UserAssignment[]`, **כל הכובעים** של האדם (`role` + `branchId` + `branchType` + `perms` לכל אחד), למי שיש יותר מתפקיד אחד. `role`/`branchId`/`perms` נשארים השדות הקנוניים ומשקפים את `assignments[0]`, ולכן אין מיגרציה ו-`app.html` לא מושפע. ראו סעיף 5 |
| `n_fixed_expenses` | `FixedExpense` | הוצאות קבועות לסניף; `revisedFromId` (רשות) - השורה נפתחה כגרסה חדשה ב"עדכון מחיר" של השורה הזו (ראו "עדכון מחיר" בסעיף 8); `branchIds` (רשות) - רק כש-`branchId` הוא סנטינל משותף (`shared-rentals`/`shared-computers`), רשימת הסניפים שההוצאה מתחלקת ביניהם. חסר/ריק = כל סניפי המודול, כולל סניפים שייפתחו (ההתנהגות ההיסטורית). `ownerPct` (רשות) - **רק על סנטינל משותף**: כמה אחוז מההוצאה על הבעלים, והסניפים מתחלקים בשאר שווה בשווה. השדה הוא גם המתג: קיים = ההוצאה נכנסת לספר של כל סניף שהיא חלה עליו; חסר = נשארת בספר המשותף בלבד ו-`owedBy` הוא שקובע. ראו `lib/expense-shared-scope.ts` |
| `n_var_expenses` | `VariableExpense` | הוצאות משתנות (לפי חודש); `branchIds` ו-`ownerPct` (רשות) - כמו ב-`FixedExpense` |
| `n_branch_income` | `BranchIncome` | הכנסות סניף; שורות הכנסה ידניות owner-only בדף `/dashboard/rentals/expenses/[id]` - מתחשבנות כמו השכרה רגילה בחישוב ההשכרות (`computeBranchFinancials`), וגם שורות ידניות נפרדות בדשבורד "השקעה מול רווח" של חדרי מחשבים (שם לא מחושבות בשום מקום) - בשני המקרים לעולם לא נכתב ל-`n_ah_income`, לא משפיע על הנה"ח הראשית. שדה `source` (`"manual"` \| `"import"`, ריק = ידני) מסמן בחדרי מחשבים שורה שנוצרה מייבוא קובץ אקסל, ומאפשר ייבוא חוזר אידמפוטנטי וניקוי גורף בלי לגעת בשורות שהוקלדו |
| `n_tasks` | `Task` | משימות (דחיפות, חזרתיות, בוצע) |
| `n_sub_locations` | `SubLocation` | תתי-מיקומים בסניף |
| `n_devices` | `Device` | מכשירים/מחשבים בחדרי מחשבים |
| `n_laptops` | `Laptop` | מחשבים ניידים להשכרה + תמחור (יום/שבוע/חודש, וריאנטים); `hasPartner`/`partnerName`/`partnerPct` - שותפות פר-מחשב (ראו סעיף 8); `itemId` (רשות) - הפריט ב-`n_items` שמייצג את המחשב הפיזי ונושא את עלותו האמיתית. **`number`** + **`isGraphics`** (רשות) - מהם נגזר השם תמיד: "מחשב 145" / "מחשב 56 גרפיקה" (`lib/laptop-names.ts`); חסרים = מחשב ותיק שעוד לא עבר "האחדת שמות". **`status`** (`active`/`sold`/`removed`, חסר = `active`) + **`endedAt`** + `endNote` + `endReason` (רשות; `branch_closed` = הוצא בסגירת הסניף) - מחשב שנמכר או הוצא **לא נמחק**, רק יוצא מכל רשימה פעילה ונספר במעקב עד חודש היציאה כולל. `addedDate` קובע גם את עלות ההוספה (`n_laptop_cost_rates`) |
| `n_laptop_sales` | `LaptopSale` | **מכירת מחשב מסניף השכרות** (2026-09): `laptopId`/`laptopName`, `date`/`month`, `price` (על כל מה שנמכר יחד), `items` (`laptop`/`charger`/`stick`/`sim`/`bag`), `simTransferred`/`netfreeTransferred` (רק כשנמכר סים), `buyerName`, `notes`. **100% לבעלים**: לא מתחלק עם השותף ולא נכנס לאחוזים מהברוטו; מתווסף במלואו ל-`settlementNetToOwner` של החודש (השותף מחזיק בכסף). לא נכתב ל-`n_ah_income` — מגיע לספר הראשי רק דרך סימון ההעברה החודשית |
| `n_laptop_repairs` | `LaptopRepair` | **תקופת תיקון של מחשב נייד** (2026-10): `laptopId`, `branchId`, `laptopName` (לתצוגה), `from` (יום היציאה), `to` (רשות — יום החזרה; **חסר = התיקון פתוח**), `note`, ושדות רשות `lab`/`labContact`/`treatment` (פריט 12), `returnNote`, `createdAt`/`createdBy`, `closedAt`/`closedBy`. מסמך לכל תקופה — כמה תקופות לאותו מחשב נשמרות. נכתב רק מפעולה מפורשת ("הוצאת מחשב לתיקון"/"חזר מתיקון" ב-`/laptops`); תקופה פתוחה חוסמת השכרה חדשה של המחשב. לא משנה את `n_laptops` ולא נכנס לחישובי רווח. ראו "מחשב בתיקון" בסעיף ההשכרות |
| `n_laptop_cost_rates` | `LaptopCostRate` | **עלות הוספת מחשב לסניף** (2026-09): כל מסמך הוא גרסת מחיר — `kind` (`standard`/`graphics`), `from` (מאיזה תאריך חלה), `items` (פירוט: מחשב, מטען, תיק, סטיק...), `total`. עדכון מחיר = גרסה חדשה, לעולם לא עריכה. העלות של מחשב = הגרסה של הסוג שלו שבתוקף ב-`addedDate` שלו (לפני הגרסה הראשונה — הראשונה). נזקפת לבעלים בלבד בהנה"ח של ההשכרות — ראו `lib/laptop-costs.ts` |
| `n_investment_entries` | `InvestmentEntry` | **ספר ההשקעה של יצחק ברון** (2026-11, `/dashboard/investment`): שורה לכל תנועה — `kind` (`deposit` העברה מהמשקיע / `expense` הוצאה / `income` הכנסה / `profit_payout` רווחים ששולמו למשקיע / `principal_return` החזר קרן), `date` (YYYY-MM-DD — היום שבו הכסף עבר), `amount`, `description`, ובהוצאה גם `category` ו-`expenseType` (`capital` הקמה/פיתוח מקרן ההשקעה — ברירת מחדל; `operating` שוטפת, מנוכה מההכנסות לפני חלוקת הרווח). ב-`deposit` גם `purpose` (`entry_fee` דמי כניסה / `costs` עלויות פיתוח והוצאות; חסר = ממלא קודם את דמי הכניסה). `source`/`sourceRef` להגנה מכפילות בייבוא. `mainSync` (רשות) — מה נעשה מול הראשי: `created` (נוצר מסמך שם) או `linked` (נכתב חודש בהוצאה חוזרת קיימת). כל המספרים בטאב נגזרים מהשורות (`lib/investment.ts`), אין סכומים שמורים |
| `n_investment_recurring` | `InvestmentRecurringExpense` | **הוצאה חודשית קבועה בטאב ההשקעה**: `name`, `amount` (לחודש), `startDate`, `endDate` (רשות), `category`, `expenseType`. נרשמת פעם אחת ונצברת כהוצאה אחת בכל חודש, ביום של `startDate` (מתוקן לאורך החודש) ועד היום או `endDate`. **השורות החודשיות לא נשמרות** — `expandRecurring()` יוצר אותן בכל קריאה (מזהה `rec:<id>:<YYYY-MM>`), ולכן שינוי סכום משנה גם חודשים שכבר נצברו; לעדכון מחיר מהיום — תאריך סיום + הוצאה חדשה |
| `n_investment_meta` | — | מסמך `report` בלבד: `sentAt`, `to`, `by` — מתי נשלח הדוח האחרון ליצחק |
| `n_sticks` | `Stick` | סטיקים סלולריים + תמחור מדורג (`day1`/`day2`/`day3plus`) ומדרגות `weekPrice`/`monthPrice` (רשות) להשכרת סטיק בלבד; `number` (רשות) - מספר סטיק עצמאי; `linkedLaptopId` מקשר לסטיק שמשוייך למחשב ניתן להשכרה (חסר = סטיק עצמאי) - מסונכרן אוטומטית מ-`n_laptops` (ראו סעיף 8, `/laptops`); `itemId` (רשות) - הפריט ב-`n_items` שמייצג את הסטיק הפיזי; `status`/`endedAt`/`endReason` (רשות) - כמו במחשב: סטיק שנמכר יחד עם מחשב או הוצא איתו יוצא מהרשימות הפעילות |
| `n_rental_clients` | `RentalClient` | לקוחות השכרה; פרטי כרטיס לא-רגישים, `gatewayToken`, `collectionRouteId` (העסק שהטוקן שויך אליו). `pinnedNote` (רשות, 2026-10-15) — הערה בולטת על **הלקוח**, מוצגת בכרטיס, בבחירת לקוח בהשכרה חדשה ובשורת ההשכרה הפעילה; נפרדת מ-`Rental.notes` (הערה על ההשכרה) |
| `n_rentals` | `Rental` | השכרות; פריט, תאריכים, מחיר מחושב/סופי, סטטוס, תשלום. שדות רשות מ-2026-10-15: `expectedReturnDate` (החזרה משוערת — לתכנון בלבד, לא משנה מחיר ולא מסיים), `handoverItems` / `returnItems` (בדיקת ציוד: `laptop`/`charger`/`bag`/`stick` — רישום בלבד), `deliveryId` (כמה פריטים שנמסרו יחד; כל פריט נשאר השכרה נפרדת ונשמרים באצווה אחת — הכול או כלום). `ratesSnapshot` (רשות, מ-2026-10-15) - **המחירון שבתוקף ברגע פתיחת ההשכרה** (`at` + `laptop` או `stick`): ההחזרה מחשבת ממנו ולא מהמחירון הנוכחי, כך שעדכון מחירון לא מייקר השכרה שכבר נפתחה. השכרות ישנות (או מ-`app.html`) בלי השדה מחושבות לפי המחירון הנוכחי עם סימון גלוי בפאנל ההחזרה; לא ממלאים להן צילום בדיעבד |
| `n_ops_stock_items` | `OpsStockItem` | **הגדרת פריט מלאי** במודול התפעול, נקבעת ע"י הבעלים: `name`, `targetQty` (+`unit`) = הכמות שאמורה להיות תמיד בסניף, `scope` (`all`/`branches`) + `branchIds`, `order`, `active`. הסניף לא מזין כמויות — רק מסמן מולה |
| `n_ops_stock_checks` | `OpsStockCheck` | **בדיקת המלאי של סניף בחודש אחד**. מזהה דטרמיניסטי `${branchId}__${YYYY-MM}` (upsert). `marks` = מפה מ-`OpsStockItem.id` ל-`{status: "ok"|"missing", note?, at, by}`. **כאן נמצא ה"איפוס בכל ראשון לחודש"**: אין job שמוחק כלום — חודש חדש הוא מסמך שעוד לא קיים, ולכן הסימונים מתחילים ריקים וההיסטוריה נשמרת |
| `n_ops_tasks` | `OpsTask` | **הגדרת משימה** תפעולית: `name`, `details` (רשות), `freq` (`weekly`/`monthly`), `scope` + `branchIds`, `order`, `active` |
| `n_ops_task_checks` | `OpsTaskCheck` | **ביצועי המשימות של סניף בתקופה אחת**. מזהה דטרמיניסטי `${branchId}__${periodKey}`, כאשר `periodKey` הוא `YYYY-Www` (ISO) למשימות שבועיות ו-`YYYY-MM` לחודשיות — ולכן לסניף יש בו-זמנית מסמך שבועי ומסמך חודשי. `done` = מפה מ-`OpsTask.id` ל-`{at, by}`. גם כאן האיפוס הוא מעבר תקופה, לא מחיקה |
| `n_printers` | `Printer` | מדפסות (טונר, נייר, IP) |
| `n_cw_stations` | `CoworkingStation` | עמדות במשרד שיתופי |
| `n_cw_clients` | `CoworkingClient` | לקוחות משרד שיתופי + היסטוריית תשלומים |
| `n_recurring_var_expenses` | `RecurringVariableExpense` | **הוצאה קבועה משתנה** — חשמל, משכורת מזכירה, מע"מ: שורה אחת + מערך `amounts` של `{month, amount, updatedAt}`. חודש בלי סכום = "עוד לא עודכן" (לא אפס) וזה מה שהתזכורת החודשית מחפשת. `frequency` (`monthly`/`bimonthly`/`quarterly`/`yearly`, ברירת מחדל חודשי) קובע באילו חודשים נדרש תשלום, ו-`spread` אם לפרוס תשלום רב-חודשי על חודשי המחזור בדוחות. `scope` (`computers`/`rentals`/`coworking`/`main`) קובע באיזה מסך הכרטיס מופיע |
| `n_expense_types` | `RecurringPurchaseType` | **סוג רכישה חוזרת** — נייר למדפסת, שקיות אשפה, פחיות. שם + `module` (תיעוד בלבד — הסוגים גלובליים) : הוא לא מחזיק סכומים ולא משנה איך ההוצאה נספרת. `expenseTypeId` על `n_var_expenses` / `n_multi_branch_expenses` / `n_ah_expenses` מחבר את כל הקניות של אותו מוצר בכל העסק, והסיכום מוצג ליד ההוצאות עצמן — אין מסך נפרד |
| `n_partner_payouts` | `PartnerPayout` | תשלום שהועבר פר חודש למי שיש לו אחוז מהברוטו — שותף-מחשבים חיצוני או הסדר פר-סניף (`lib/revenue-shares.ts`); מזהה דטרמיניסטי `${slug(partnerName)}_${month}` (upsert). מה שלא נרשם כאן פשוט מצטבר ביתרה — ראו `lib/partner-payouts.ts` |
| `n_ah_income` | `AccountingIncome` | הכנסות בהנה"ח מרכזית (בעלים); 3 סוגים בלבד - `laptops`/`credit`/`cash`, ראו סעיף 8. שורת `cash` נקראת גם (לתצוגה בלבד, בלי כתיבה חזרה) לדשבורד המעקב של חדר המחשבים שמזוהה ב-`branchId` שלה |
| `n_ah_expenses` | `AccountingExpense` | הוצאות בהנה"ח מרכזית — רכישה/הוצאה **חד-פעמית** של העסק עצמו |
| `n_ah_fixed_expenses` | `AccountingFixedExpense` | `revisedFromId` (רשות) - כמו ב-`FixedExpense`, "עדכון מחיר". **הוצאה קבועה של העסק עצמו** — שכירות משרד, רואה חשבון, מנוי תוכנה: אותו סכום כל חודש, שורה אחת. `name`, `amount` (הסכום ה**חודשי**), `startDate` (נספרת מהחודש הזה והלאה, החודש הראשון במלואו), `endDate` (רשות — החודש האחרון שנספר), `business`, `category`, `countsToMain`. המקבילה של `n_fixed_expenses` לספר הראשי, בלי `branchId`: ההוצאה של העסק ולא של סניף, ולכן גם לא יכולה להפוך ל"שארית" כשסניף נמחק. הצבירה ב-`apps/web/lib/main-fixed-expenses.ts`, והספר הראשי מקבל **שורה לכל חודש** |
| `n_collection_routes` | `CollectionRoute` | מסלולי גבייה (ספק תשלום, קבלות, יעד הפקדה, עמלות, `defaultForNewCards`) |
| `n_store_requests` | `StoreRequest` | **(שלב ב': `status` הרחב, `chosenOptionIndex`, `finalPriceILS`, `stockNote`, `shippingNote`, חותמות זמן לכל שלב, ו-`accessories` לציוד נלווה בנייח)** **בקשת התאמת מחשב** מ"חנות סניפים" (`/dashboard/store`): `branchId`/`branchName`, `createdByEmail`/`createdByName`, `mode` (`spec` = לפי רצון הלקוח, `guided` = לפי שאלות), `customerName`/`customerPhone`, `budgetILS` (רשות), `spec` (`StoreSpec`: `kind` נייד/נייח, `cpu` i3/i5/i7, `ramGb`, `storageGb`, `screenInches`, `touch`, `minGeneration`, `extras` לנייח), `lockedFields` (מה שהלקוח קבע בוודאות — **לעולם לא משנים ולא מציעים בו שדרוג**), `answers`, `notes`, `status` (`new`/`in_review`/`answered`/`closed`), ותשובת הבעלים: `options` (עד 3 `StoreRequestOption`: `kind` `as_requested`/`upgrade`, `specText`, `whyBetter` — ההסבר למנהל הסניף, `marketLowILS`, `quotedFromILS`/`quotedToILS`), `responseNote`, `respondedAt`/`respondedBy`, **גבייה ועמלה (2026-11):** `accessoriesFinalILS` (מחיר סופי לציוד נלווה), `collection` (`StoreCollection`: `by` `branch`/`owner`, `method` מזומן/אשראי/העברה — **אף פעם לא פרטי כרטיס**, `amountILS`, `at`, `month` YYYY-MM לפי שעון ישראל), `commissionILS`/`commissionNote`, `commissionOverrideILS` (עמלה שהבעלים קבע להזמנה לפני תשובת בדיקת המלאי — גוברת על הכללים). נכתב רק מ-`app/dashboard/store/actions.ts`; לא נכנס לשום חישוב כספי |
| `n_store_commission_rules` | `StoreCommissionRule` | **כללי עמלת סניף לכל קטגוריית מוצר** — המזהה הוא הקטגוריה (`laptop`/`desktop`/`accessory`), `kind` (`fixed` = ₪ קבוע למחשב, ובקטגוריית `accessory` **לכל אביזר** / `percent` = אחוז מהמחיר הסופי) ו-`value`. **מסמך חסר = ברירת המחדל** (`DEFAULT_COMMISSION_RULES`: 150 ₪ לכל מחשב, 20 ₪ לכל אביזר); `value: 0` = בכוונה בלי עמלה. נערך ב-`/dashboard/store/commissions` (בעלים). העמלה נקבעת בסגירת העסקה ונשמרת על הבקשה — שינוי כלל לא משנה עסקאות שנסגרו |
| `n_store_glossary` | `StoreGlossaryTerm` | **מושגים ליועץ ה-AI** (`/dashboard/store/glossary`, בעלים): `term` + `guidance` חופשית (מה זה אומר, מה לשאול, מה להסביר) + `active`. חסר לגמרי = `DEFAULT_GLOSSARY` בקוד (`lib/store-glossary.ts`) |
| `n_store_faq` | `StoreFaqEntry` | שאלות חוזרות של יועץ החנות: `question`, `answer`, `keywords`, `approved` (שלא אושרה לא משמשת לתשובה ישירה), `source` (`owner`/`ai`), `hits`. נענית בלי קריאה למודל |
| `n_store_demand` | — | ביקוש לתצורות מחשב (מזין את הסריקה הלילית): `key` (`specKey`), `spec`, `count` (מוגדל ב-`FieldValue.increment`), `lastAt`. מסמך = hash של המפתח. בלי פרטי לקוח |
| `n_store_settings` | `StorePriceGuide` | מסמך `price_guide`: מחירון שוק יומי נמוך (בסיס לנייד/נייח לפי i3/i5/i7, תוספות זיכרון/אחסון/מגע/17", ואביזרים). מקור לטווחי ההערכה בצ'אט |
| `n_branch_transfers` | `BranchTransfer` | התחשבנות חודשית שותף↔בעלים; `transferredAmount` (רשות) - הסכום שבפועל נרשם כהועבר לאותו חודש, באותה מוסכמת סימן כמו `netToOwner` (חיובי = לבעלים, שלילי = מהבעלים) - מאפשר לרשום העברה חלקית/מאוחרת שלא תואמת בדיוק את הסכום המחושב. רשומות ישנות בלי השדה הזה (רק `transferred: true`) מטופלות כמסולקות במלואן, ראו `lib/branch-ledger.ts`. `linkedAhIncomeId` (רשות) - מזהה רשומת `n_ah_income` שנוצרה/מתעדכנת אוטומטית כש-`transferredAmount` חיובי, ראו `lib/branch-income-ledger.ts` בסעיף 9. `receiptIssued` (רשות) - סימון עצמאי "הוצאנו קבלה", לא קשור לסכום |
| `n_approved_emails` | — | מיילים מאושרים לכניסת קוד |
| `n_login_codes` | — | קודי כניסה חד-פעמיים עם תפוגה |
| `n_procedures` | `Procedure` | נהלים ברורים במודול "משימות ונהלים" (`/dashboard/duxus/procedures`) - כותרת, תיאור קצר (`summary`), תוכן HTML עשיר (עורך זהה להדרכות), קטגוריה חופשית, `version` (מספר גרסה ידני), `status` (`draft`/`active`/`superseded`/`archived` - דאטה ישן בלי השדה נחשב `active`), `ownerName`, `supersedesId` (שרשרת גרסאות - גרסה חדשה מסמנת את הקודמת `superseded` ולעולם לא מוחקת אותה), ו-`attachmentName`/`attachmentDataUrl` (קובץ PDF/Word כ-data URL בתוך המסמך, אותו דגם כמו קבצי ההדרכות). `audience` (רשות, 2026-10-15) — **מי רשאי לצפות**: `duxus` / `owner` / `branch_managers` / `users` (+`userEmails`) / `store` (מי שיש לו הרשאת `store` — נהלי והדרכות "חנות סניפים"). **חסר = ההרשאה הוותיקה בדיוק** (כל מי שיש לו `duxus`); נוהל חדש — הנהלה בלבד. נאכף ב-`lib/procedure-access.ts` בכל רשימה, כרטיס, קישור ישיר ופעולת עריכה/ארכוב/מחיקה |
| `n_quarters` | `Quarter` | רבעוני העבודה (`/dashboard/duxus/rocks`). **מזהה המסמך הוא ה-`quarterKey`** שמופיע על `Rock`/`Milestone`: `label` (תווית חופשית, למשל "ראש חודש אלול - ראש חודש כסלו"), `status` (`active`/`archived` - מאורכב = קריאה בלבד, נאכף בשרת), `startDate`/`endDate` (רשות, לתצוגה), `order` (חותמת זמן למיון ציר הזמן), `activeMonthKey`/`activeWeekKey` (החודש/השבוע ה"פתוחים" - מה שמוצג במסכי החודש והשבוע; ריק = עוד לא נפתחו), `rolledFromKey` (הרבעון שממנו גולגל). מפתחות לועזיים ישנים ("2026-Q3") ממשיכים לעבוד בלי מיגרציה - מוצגים כרבעון פעיל וירטואלי, והמסמך נוצר בפועל רק כשמבצעים עליו פעולה |
| `n_rocks` | `Rock` | סלעים רבעוניים ותתי-סלעים (`/dashboard/duxus/rocks`) - `quarterKey` (מזהה מסמך ב-`n_quarters`), `parentRockId` (ריק = סלע עצמו, מוגדר = תת-סלע, עומק אחד), `status` (`active`/`done`/`dropped`; **`done` תמיד מחושב מאבני הדרך ולעולם לא מסומן ידנית** - `dropped` הוא ההחלטה הידנית היחידה, ודורשת סיבה), `dueDate` (רשות), `deletedAt` (מחיקה לוגית - סלע עם ילדים או היסטוריה לא נמחק פיזית), `rolledFromId`, אחראי |
| `n_milestones` | `Milestone` | אבני הדרך (המשימות בפועל) תחת סלע/תת-סלע, וגם המשימות השוטפות. **הסטטוס נשמר כאן פעם אחת בלבד** - `status` (`not_started`/`in_progress`/`waiting`/`done`/`cancelled`) הוא המקור היחיד לאמת, ו-`done` הבוליאני הוא שיקוף שלו שנשמר כדי ששאילתות ישנות ימשיכו לעבוד (לעולם לא לעדכן אותו בנפרד). דאטה ישן בלי `status` נגזר מ-`done` בזמן קריאה. עוד: `quarterKey` (מוכפל מהסלע-אב לשאילתת שוויון יחידה), `description`, `priority`, `dueDate`, `notes`, `waitReason`/`waitUntil` (חובה בהמתנה), `cancelReason` (חובה בביטול), `doneAt`/`completedBy`, `reopenCount`, `carryOverCount` (כמה פעמים שובצה מחדש), `source` (`rock`/`adhoc`), `origin` (`quarter`/`month`/`week` - איפה נוספה, כדי להפריד "תוכנן מראש" מ"נוסף תוך כדי"), `deletedAt` (מחיקה לוגית), `updatedAt` (נעילה אופטימית), ו-`importBatch`/`importKey` (רשומות שנוצרו בייבוא חד-פעמי, ראו "ייבוא רבעון 1"). **שדות רשות חדשים (אפיון המשך, 2026-10) - נכתבים רק בפעולה מפורשת, דאטה קיים בלעדיהם נקרא כברירת מחדל ריקה:** `inbox` (בוליאני - רעיון בתיבת קליטה שממתין לבחירה בישיבה; נכתב `true` רק ביצירה מהתיבה ויורד ל-`false` כשנבחר לחודש/לשבוע), `nextAction` (מחרוזת - "הפעולה הבאה"), `splitFromId` (מזהה אבן הדרך שממנה נוצר הצעד ב"פיצול לצעדים"), `dependsOnIds` (מערך מזהים - "תלוי ב־", בלי תלות עצמית/מעגלית). **השיוך לתקופות אינו כאן** אלא ב-`n_period_assignments`; `stage`/`monthKey`/`weekKey` נשארו כשדות legacy לקריאה בלבד |
| `n_period_assignments` | `PeriodAssignment` | **השיוך של אבן דרך לתקופת עבודה - לא עותק שלה.** מזהה המסמך דטרמיניסטי: `${milestoneId}__${periodType}__${periodKey}`, וכך אילוץ "אבן דרך אחת לכל תקופה" נאכף ברמת בסיס הנתונים ולא רק בממשק. שדות: `milestoneId`, `quarterKey` (**הרבעון שבו נעשה השיוך**, לא בהכרח רבעון הבית של אבן הדרך - כך שאילתת שוויון אחת מחזירה את כל שיוכי הלוח), `periodType` (`quarter`/`month`/`week`), `periodKey`, `assignedAt`/`assignedBy`, `outcome` (`open` כל עוד התקופה פתוחה; בסגירת התקופה ננעל ל-`done`/`missed`/`cancelled`), `closedAt` |
| `n_task_activity` | `TaskActivity` | יומן הפעולות של המודול - כל פעולה משמעותית עם מי, מתי, ומה השתנה: `entityType`, `entityId`, `action` (`create`/`update`/`assign`/`unassign`/`status`/`complete`/`reopen`/`cancel`/`move`/`delete`/`restore`/`view`/`comment`/`decision`), `field`/`oldValue`/`newValue`, `milestoneId`/`personalTaskId`/`quarterKey` (להקשר ולשליפה מהירה בשאילתת שוויון יחידה), `note` (סיבה), `userName`, `at`. `decision` = החלטת "ניהול ישיבה" על משימה שלא הושלמה: `newValue` הוא `continue`/`replan`/`pause`, `field` הוא `week`/`month`. **משרת גם את הטאב "משימות ליוני"** (`entityType: "personal_task"`) - אותו יומן, ישות נוספת. אינו ניתן לעריכה דרך הממשק |
| `n_task_settings` | `TaskSettings` | מסמך יחיד במזהה `default`: `weekStartDay`, `warningWeekday` (מתי מופיעה האזהרה הכתומה) ו-`recommendedRocksPerQuarter`. שבוע העבודה ומועד האזהרה הם **הגדרה ולא קבוע בקוד**. בנוסף שלוש רשימות הגישה לטאב "משימות ליוני": `personalOwnerEmails` (בעל הרשימה - הכול), `personalEditorEmails` (הזנה ועריכה) ו-`personalViewerEmails` (צפייה). נשמרות באותיות קטנות; שלוש רשימות ריקות = הטאב מוצג לבעלים בלבד |
| `n_personal_tasks` | `PersonalTask` | משימות הטאב "משימות ליוני" (`/dashboard/duxus/personal`) - `title` (השדה היחיד שחובה), `description`, `contactName`/`contactPhone` (טלפון כטקסט חופשי; פורמט לא תקין אינו חוסם שמירה), `priority` (`normal`/`important`/`urgent`), `status` (`new`/`open`/`in_progress`/`waiting`/`done`/`cancelled`), `dueDate` ("YYYY-MM-DD") ו-`dueTime` ("HH:MM", רשות) - **מחרוזות ולא חותמת זמן**, בדיוק כמו `Milestone.dueDate`, כדי ש"היום" יהיה אותו יום בשרת ובדפדפן, `pinned` (הצמדה לראש הרשימה), `lastNote` (שיקוף ההערה האחרונה לתצוגה בשורה), `viewedAt` (פתיחה ראשונה - מה שמסיר את חיווי "חדש"), `completedAt`/`completedBy`, `cancelledAt`/`cancelledBy`/`cancelReason` (חובה בביטול), `reopenCount`, `deletedAt`/`deletedBy` (מחיקה לוגית בלבד), `updatedAt` (נעילה אופטימית). **אינן משתמשות ב-`Rock`/`Milestone`/`PeriodAssignment`** - אין כאן רבעון ואין שיוך לתקופות, ו-`importBatch`/`importKey` (רשומות שנוצרו או אוחדו בייבוא חד-פעמי, ראו "ייבוא משימות ליוני"). `branchId`/`templateId` (רשות, 2026-10-15) — רק במשימות שנוצרו בהחלת תבנית פתיחת סניף; משימה רגילה/ישנה בלי השדות |
| `n_branch_templates` | `BranchTemplate` | **חדש (2026-10-15, מסמך המשך סעיף 50)** — תבניות פתיחת סניף השכרות: `name`, `steps[]` (`{title, note?}`), `approvedBy`/`approvedAt` (השמירה בידי הבעלים היא האישור), `createdBy/At`, `updatedBy/At`, `archivedAt` (הוצאה משימוש, לא מחיקה). בעלים בלבד. נכתב רק בפעולה מפורשת ב-`/dashboard/rentals/branches/templates` |
| `n_personal_task_comments` | `PersonalTaskComment` | הערות כרונולוגיות על משימה אישית - `taskId`, `body`, `createdBy`, `createdAt`, `editedAt`. ההערה האחרונה מוכפלת ל-`lastNote` על המשימה, כדי שהרשימה לא תשלוף שרשור לכל שורה |
| `n_rock_reviews` | `RockReview` | סיכום ישיבת רבעון/חודש/שבוע - מזהה דטרמיניסטי `${period}_${periodKey}` (upsert, רשומה אחת לתקופה). בנוסף ל-`notes`: `participants`, `meetingDate` ו-`locked` (ישיבה נעולה = סיכום סופי, עד שנפתחת מחדש במפורש) |
| `n_help_questions` | `HelpQuestion` | כל שאלה שנשאלה במרכז העזרה (`/dashboard/help`): `question`, `answer`, `source` (`ai` = העוזר החכם, `faq` = הותאמה שאלה נפוצה, `none` = לא נמצאה תשובה), `matchedIds` (השאלות הנפוצות שהוצעו), `audience` (`owner`/`renter`), `userEmail`/`userName`, `helpful` (סימון 👍/👎 של השואל; חסר = לא סומן), `createdAt` (ISO). נכתב רק ע"י מרכז העזרה ו-`app.html` לא קורא אותו. הבעלים רואה אותו ב-`/dashboard/help/questions` |
| `n_cost_rates` | `CostRate` | תעריפון עלויות התפעול (`/dashboard/accounting/rates`) - מחשב/תיק/סטיק/סינון וגלישה: `unitCost`, `kind` (`once`/`monthly`), `owedBy` (ברירת מחדל של חלוקת החוב), `qtySource` (מאיפה נגזרת הכמות בסניף). כשהקולקשן ריק מוצגות ברירות המחדל מ-`lib/cost-rates.ts` בזיכרון בלבד עד ששומרים אותן במפורש. **שורות `kind: "once"` (ציוד) הוצאו מהתעריפון** ומסוננות ב-`isRetiredRate` — העלות האמיתית מגיעה מ-`n_items.unitCost`; ראו "מה יצא מהתעריפון" בסעיף 8 |
| `n_branch_cost_settings` | `BranchCostSetting` | דריסה של שורת תעריפון לסניף מסוים - מזהה דטרמיניסטי `${branchId}__${rateKey}` (upsert). כל שדה רשות: `qty`/`unitCost`/`owedBy`/`paidBy`/`enabled` - מה שלא מוגדר נופל חזרה לערך שבתעריפון |
| `n_multi_branch_expenses` | `MultiBranchExpense` | **קולקשן סגור לכתיבה (2026-09).** הוצאה חד-פעמית אחת שמתחלקת בין כמה סניפי השכרות: `amount` (הסכום המלא), `ownerPct` (כמה אחוז ממנה על הבעלים), `branchIds` (בין מי מתחלק השאר, שווה בשווה), `paidBy`, `date`/`month`, `linkedAhExpenseId`. הוא נולד כי `owedBy` יודע לבטא רק בעלים/שותף/50-50 ולא אחוז חופשי — ומאז ש-`ownerPct` יושב על ההוצאה עצמה בספר המשותף אותה שאלה נענית שם, גם בהוצאה קבועה (מה שכאן מעולם לא היה אפשרי), ולכן **טופס היצירה הוסר ואין דרך לכתוב לכאן שורה חדשה**. השורות הקיימות ממשיכות להיפרס לשורת הוצאה פר-סניף בזמן קריאה (`expandExpenseLines`, `lib/branch-accounting-data.ts`) ומוצגות למחיקה בספר המשותף (`legacy-multi-branch.tsx`) |
| `n_ad_areas` | `AdArea` | אזור פרסום - קמפיין אחד המשותף לכמה סניפים באותה עיר (`/dashboard/accounting/ads`): `monthlyCost`, `ownerPct` (חלק הבעלים בקמפיין), `branchIds`/`branchCount` (בין כמה סניפים מתחלק השאר), `startMonth`/`endMonth`, `paidBy`. שורת הפרסום האוטומטית היחידה בסניף (בתעריפון אין שורת פרסום) - אלא אם הסניף הזין פרסום ידנית |
| `n_branch_progress` | `BranchProgress` | **מדד סניפים** (2026-10, `/dashboard/rentals/progress`): מזהה המסמך = `branchId` של סניף השכרות. `marks` = מפה משלב (`"2"`/`"3"`/`"5"`/`"6"`) ל-`{done, at, by}` — רק השלבים שהבעלים מסמן ידנית. שלבים 1/4/7 לא נשמרים כאן: הם נגזרים בזמן קריאה, ראו `lib/branch-progress.ts` |
| `n_goals` | `Goal` | **יעדים** (2026-10, `/dashboard/goals`): שורת יעד חודשית לכל סניף / קו עסקי, מיובאת מקובץ אקסל. `label` (השם בקובץ), `order`, `turnover` (יעד מחזור **לחודש**), `profit` (יעד רווחיות, מידע בלבד), `computersNow`/`computersTarget`, `linkKind` (`branch`/`coworking_all`/`laptop_sales`/`computer_sales`/`new_rentals`/`inactive`/`none`) + `branchId` — מאיפה נלקח הביצוע. הביצוע עצמו לא נשמר, נגזר בזמן קריאה (`lib/goals.ts`) |
| `n_tx` | `Transaction` | **שכבה 1 — כל שקל שזז, פעם אחת.** היעד של כל תנועה חדשה, ומחליף כמסלול הכתיבה את `n_ah_income`/`n_ah_expenses`/`n_var_expenses`/`n_fixed_expenses`/`n_multi_branch_expenses`/`n_ad_areas`. שדות: `amount` (תמיד הסכום המלא לפני חלוקה), `nature` (`operating`/`capital`/`transfer` — קובע לאיזו שכבה התנועה הולכת), `node` (`business` + `branchId`, כשהערכים `shared`/`hq` הם צמתי-אב לגיטימיים), `ownerShare` (חלק הבעלים **בשקלים**, ולכן אחוז חופשי לא צריך קולקשן משלו), `allocations[]` (פיצול בין סניפים; חייב להסתכם ל-`amount`), `recurring` (`from`/`to` — נפרס לשורות חודשיות בזמן קריאה; **שינוי סכום סוגר תקופה ופותח גרסה חדשה, לעולם לא עורך במקום**), `paidBy`, `purchaseId` (רק ב-`capital`), `doc`, `enteredBy` (מי הזין — מוגדר כשמנהל סניף הזין בעצמו), `reviewedAt`/`flags` (רשימת הסקירה של הבעלים, ראו פרק יד׳). **המסמכים הישנים לא עברו מיגרציה** — הם מוקרנים לאותה צורה בזמן קריאה, ראו `lib/tx-data.ts` |
| `n_purchases` | `Purchase` | **שכבה 2 — חשבונית הספק.** `date`/`supplier`/`invoiceNo`/`total`, `txId` (התנועה ההונית שנוצרה איתה), `lines[]` (`kind`/`label`/`qty`/`unitCost`). אילוץ שנאכף בכתיבה ונבדק שוב במסך בדיקת השלמות: `Σ(qty × unitCost) === total === tx.amount`. יצירת רכישה יוצרת תנועה הונית אחת ופריט לכל יחידה — ולעולם לא הוצאה של סניף |
| `n_items` | `Item` | **שכבה 2 — פריט פיזי בודד.** `kind` (`laptop`/`stick`/`bag`/`sim`/`other`), `unitCost` (**מה שהיחידה הזו באמת עלתה בחשבונית שלה** — השדה שכל המודל נשען עליו), `purchaseId`, `acquiredAt`, `location` (מזהה סניף · `warehouse` · `sold`; שדה חובה — פריט נמצא בדיוק במקום אחד), `status` (`active`/`repair`/`sold`/`writeoff`/`lost` — מצבים סופיים, **פריט אף פעם לא נמחק**), `serial`, `linkedLaptopId`/`linkedStickId`. **שדות היציאה** (פרק יג׳): `soldAt`, `soldPrice` (חלקו של הפריט בתמורה), `saleTxId`, ו-`lastBranchId` — **חובה בכל יציאה**: אחרי מכירה `location` כבר לא מצביע על סניף, ובלי לזכור מאיפה הפריט יצא אי אפשר לייחס את התמורה והחזר ההון של הסניף שגוי לנצח |
| `n_item_moves` | `ItemMove` | **שכבה 2 — פריט עבר ממקום למקום, ומקור האמת למיקום.** `itemId`/`from`/`to`/`date`/`reason` (`allocation`/`return`/`transfer`/`repair`/`writeoff`/`sale`/`branch_closed`/`initial`). **אין כאן שדה סכום, בכוונה, לעולם** — העלות נוסעת עם הפריט, ולכן משלוח לא יכול לייצר כסף. `Item.location` הוא **מטמון בלבד** של התנועה האחרונה: אסור לכתוב אליו בלי לכתוב תנועה מתאימה באותו batch, אחרת כל מספר היסטורי הופך לניחוש (פרק טו׳) |

> הערה: `RentalClient` שומר `cardLast4` (תצוגה בלבד), `cardExpiry` (MM/YY,
> לא רגיש) ו-`gatewayToken` — לעולם לא PAN מלא. שדה נוסף: `referralSource`
> (רשות, טקסט חופשי) — מאיפה הלקוח הגיע אלינו, למעקב שיווקי.
>
> **`collectionRouteId`** (רשות) — ה-`n_collection_routes` שהטוקן נוצר תחתיו, כלומר
> לאיזה עסק/מוסד נדרים פלוס הכרטיס השמור שייך. טוקן תקף רק אצל המוסד שיצר אותו ולכן
> אי אפשר "להעביר" אותו בין עסקים — רק ליצור טוקן חדש (הזנת כרטיס מחדש) תחת מוסד אחר.
> לקוחות שנשמרו לפני שהשדה הזה נוסף אין להם ערך (`undefined`) וממשיכים להיפתר לפי
> מסלול הסניף כמו קודם (ראו `resolveNedarimCreds` בסעיף 9) — כך שכרטיסים ישנים ממשיכים
> להיגבות אוטומטית דרך אותו עסק כמו תמיד. כרטיסים **חדשים** נשמרים כברירת מחדל תחת
> המסלול המסומן `defaultForNewCards: true`, עם אפשרות לבחור מסלול אחר מתוך רשימת
> המסלולים המחוברים בזמן שמירת הכרטיס (`client-card-section.tsx`,
> `complete-cards-queue.tsx`). בכל מסך חיוב (`token-charge-button.tsx`,
> `client-charge-section.tsx`, `active-rental-row.tsx`) מוצג באופן קבוע לאיזה עסק
> החיוב מתבצע ("שים לב: זה גובה לעסק X"), ובדף עריכת לקוח עם כרטיס ישן (לא במסלול
> ברירת המחדל) מוצגת הודעת אזהרה שמציעה להעביר את הלקוח (כלומר לבקש ממנו להזין כרטיס
> מחדש) לעסק הנוכחי כברירת מחדל.

---

## 8. מודולים ופיצ'רים

הבסיס תחת `apps/web/app/dashboard/`. **מ-2026-10-15 הניווט הוא תפריט צד מימין** (`side-nav.tsx`,
`lib/nav-items.ts`; אפיון שדרוג v2 סעיף 2), שניתן לצמצם לאייקונים (נשמר בדפדפן) ובמסך צר נפתח
מכפתור "תפריט". אזורי עבודה: בית · השכרות · חדרי מחשבים · משרד שיתופי · כספים (= "הנה"ח" הקודם,
אותו נתיב והרשאה) · משימות (= "משימות ונהלים"). למטה "כלים וניהול": משתמשים (בעלים) · הדרכות ·
עזרה ושאלות · חנות סניפים · בדיקת נתונים (בעלים). הסינון לפי הרשאות זהה לקודם (`visibleFor`); שורת
הלשוניות העליונה (`top-nav.tsx`) הוסרה, וכך גם אריחי "הקטגוריות שלי" בדף הבית. **עיצוב:** אותם כפתורים בדיוק
(`pill-active` / `pill-inactive`, אייקוני lucide בגודל הקודם) רק בטור, והלוגו בראש התפריט בגודל הקודם; גופן וצבעים ללא שינוי.

### חדרי מחשבים (`/dashboard/computer-rooms`) — perm: branches/computers/tasks
מכשירים (`n_devices`), מדפסות, ניהול סניפים (`/branches`), **תפעול** (`/operations`),
הוצאות (`/expenses`) והשקעה-מול-רווח (`/computer-rooms-accounting`).

#### תפעול חדרי מחשבים (`/dashboard/operations`) — perm: `computers`

מודול אחד שהחליף ארבעה מודלים ישנים ומיותרים (מלאי, משימות, פניות, עדכונים).
`/tickets` ו-`/news` בוטלו לגמרי; `/orders` יצא מכאן ויוקם מחדש כמודול עצמאי
בניווט הראשי. הקולקשנים הישנים (`inventory`, `tasks`, `tickets`, `news`
ב-Firestore, בלי תחילית `n_`) לא נמחקו — הם פשוט כבר לא נקראים.

> **2026-10-15 — המלאי מוסתר מהממשק (אפיון שדרוג v2, סעיף 10).** הטאב "עדכון מלאי", כרטיס
> "מלאי - פריטים בחוסר" בדף הבית ואזור "פריטי מלאי" בהגדרות התפעול לא מוצגים, ו-`/operations`
> וגם `/operations/stock` מפנים ל-`/operations/tasks`. הכול נשלט מהמתג `STOCK_MODULE_HIDDEN`
> ב-`apps/web/lib/feature-flags.ts`. **שום נתון לא נמחק:** `n_ops_stock_items`,
> `n_ops_stock_checks`, ה-Server Actions והקוד נשארו כמו שהם, והחזרה היא שינוי שורה אחת. ציוד
> ההשכרה (מחשבים, סטיקים, סימים) ומשימות התפעול **לא** הוסתרו. התיאור למטה מתעד את המסך
> המוסתר כפי שהוא.

שלוש לשוניות (`operations-tabs.tsx`):

- **עדכון מלאי** (`/operations/stock`) — **לא הזנת כמויות**. הבעלים מגדיר מראש
  בהגדרות מה הפריטים וכמה אמורים להיות מכל אחד, והסניף מסמן מול כל פריט **V**
  (יש) או **X** (חסר) בלבד, עם שדה הערה חופשי כשסומן X. הרשימה **מתאפסת בכל
  ראשון לחודש** — לא ע"י job, אלא מפני שהסימונים יושבים על מסמך לפי
  `${branchId}__${YYYY-MM}`, וחודש חדש מתחיל ממסמך ריק.
- **משימות** (`/operations/tasks`) — משימות **שבועיות** ו**חודשיות** בשתי רשימות
  נפרדות, סימון V על ביצוע. שבועית מתאפסת בכל שבוע ISO, חודשית בכל ראשון לחודש,
  באותו מנגנון מפתח-תקופה.
- **הגדרות תפעול** (`/operations/settings`, **owner בלבד**, `requireOwner()`) —
  יצירה/עריכה/מחיקה של פריטי המלאי ושל המשימות. לכל הגדרה יש `scope`:
  **"לכל הסניפים"** או **"סניפים נבחרים"**. זו הנקודה שמונעת עבודה כפולה —
  פריט או משימה "לכולם" נוצרים פעם אחת ומופיעים בכל הסניפים, בלי לשכפל רשומה
  לכל סניף.

**הפרדת סניפים.** `getOpsAccess()` (`lib/operations.ts`) מחזירה את הסניפים
שהמשתמש רשאי לראות: בעלים — כל סניפי `branchType === "computers"`; כל אחד אחר —
`n_users.branchId` שלו בלבד. כל Server Action שמסמן משהו קורא
`assertBranchAllowed()`, כך שההפרדה נאכפת בשרת ולא רק בתצוגה. (נכון להיום עדיין
לא נפתחו למנהלי הסניפים הרשאות בפועל — התשתית מוכנה מראש.)

בעלים רואה בנוסף שני סיכומים חוצי-סניפים: **"מצב הסניפים החודש"** במסך המלאי
(מה סומן X בכל סניף וכמה פריטים טרם סומנו) ו**"התקדמות הסניפים"** במסך
המשימות. (עד 2026-10-15 חוסרי המלאי הוצגו גם בכרטיס בדף הבית; הכרטיס הוסר יחד עם הסתרת המלאי.)

**פיצול לקוח/שרת.** `lib/operations.ts` מייבא `firebase-admin`, ולכן כל העזרים
הטהורים (מפתחות תקופה, `formatPeriod`, `appliesToBranch`, הטיפוס `OpsBranch`)
יושבים ב-`lib/operations-shared.ts`. קומפוננטות `"use client"` מייבאות **משם
בלבד** — ייבוא מ-`lib/operations.ts` גורר את `firebase-admin` לבאנדל הדפדפן ושובר
את ה-build.

**מה מתוכנן ועוד לא מומש:** דיוור שבועי אוטומטי לסניפים, וקו טלפוני ממומשק
שיאפשר עדכון מלאי בלי להיכנס לאתר.

- **`/expenses`** (perm: `computers`) — הוצאות קבועות/חד-פעמיות פר סניף חדר מחשבים
  (`n_fixed_expenses` / `n_var_expenses`, אותו מודל בדיוק כמו ב-`/dashboard/rentals/expenses`).
  לכל הוצאה (קבועה או חד-פעמית) יש כפתור **עריכה** הפותח מודל לעריכת כל השדות - שם/תיאור,
  סכום, תאריך, קטגוריה, ו"מי שילם בפועל"/"על מי החוב" עבור סניפי שותף
  (`updateFixedExpenseAction` / `updateVariableExpenseAction` ב-`actions.ts`). `canManage`
  (עריכה/מחיקה/סיום) פתוח ל-owner **וגם** לשותף בסניף שלו עצמו (`isOwner || isPartner` ב-
  `[id]/page.tsx`) - לא רק ל-owner כמו קודם; ה-Server Actions עצמם אוכפים זאת דרך
  `requireBranchAccess(branchId)` וגם מוודאים ש-`id` שהתקבל שייך בפועל לאותו `branchId`
  (`loadOwnedFixedExpense`/`loadOwnedVariableExpense`) כדי שרשות פעולה על הסניף שלך לא תאפשר
  למחוק/לערוך הוצאה של סניף אחר.
  עריכת הוצאה חד-פעמית כבר לא צריכה לתחזק שום עותק בספר האישי — חלק הבעלים נגזר מהתנועה עצמה
  (ראו "מודל הקריאה המאוחד"). הוצאה ישנה שעדיין נושאת `linkedAhExpenseId` מוחקת אותו יחד איתה,
  כדי שלא יישאר רפאים. פעולות עריכה/מחיקה/סיום (`expense-action-buttons.tsx`,
  `edit-expense-modals.tsx`) קוראות ל-Server Action ישירות מהלקוח (לא דרך `<form action>` פשוט),
  ומריצות `router.refresh()` + הודעת "בוצע בהצלחה" (`lib/toast.tsx`) בסיום - כדי למנוע את
  התופעה שבה `redirect()` לאותו נתיב לא רענן בפועל את הרשימה בלי רענון ידני. בנוסף קיים
  "סניף" מדומה **`shared-computers`** (`SHARED_COMPUTERS_BRANCH_ID`, מיוצא גם בתור
  `SHARED_EXPENSE_BRANCH_ID` מ-`apps/web/lib/computer-room-accounting.ts` לתאימות; המקבילה
  בניידים היא `SHARED_RENTALS_BRANCH_ID`, שתיהן מוגדרות ב-`apps/web/lib/expense-shared-scope.ts`)
  עבור הוצאות המשותפות לסניפי חדרי המחשבים יחד (למשל פרסום/רישיונות משותפים) - עלותן
  מתחלקת שווה בשווה בין הסניפים שההוצאה חלה עליהם בחישוב "הוצאות עד היום" בדשבורד
  ההשקעה-מול-רווח (`/computer-rooms-accounting`, ראו להלן), אך **לא** מתחלקת כשהיא מתחשבנת
  בהנה"ח הראשית (שם היא נספרת פעם אחת במלואה, ראו סעיף 10). נרשמת דרך "הוספת הוצאה"
  ב-`/dashboard/expenses` (האפשרויות "כל הסניפים" / "סניפים נבחרים"). שדות "מי שילם בפועל"/"על מי החוב" (`paidBy`/`owedBy`) מוצגים עם
  שמות אמיתיים - לא "אני"/"השותף" - דרך `apps/web/lib/owner-name.ts`; זה כולל גם את הסניף
  המדומה המשותף, שקודם לא איפשר לבחור כלל מי שילם.

  **מאזן חובות במסך ההוצאות (2026-10):** הקופסה "מאזן חובות" שחושבה מרשימת ההוצאות בלבד (בלי
  הכנסות, בלי העברות, הוצאה קבועה נספרת פעם אחת, הוצאות רב-סניפיות לא נספרות) הוסרה - היא הציגה
  חוב שונה מהחשבון הפתוח האמיתי. בסניף השכרות של שותף היא הוחלפה ב"חשבון פתוח" -
  `buildBranchLedger(...).currentBalance`, אותו מספר שהשותף רואה בהנה"ח שלו. ב"כל הסניפים" ובחדרי
  המחשבים אין ספר כזה ולכן לא מוצג מספר חוב כלל.

  **שינויים (2026-09):**
  - לכל הוצאה (קבועה, חד-פעמית, על כמה סניפים) יש כעת צ'קבוקס **`countsToMain`** —
    `CountsToMainField` — שקובע אם היא נכנסת לספר הראשי. אותה קוביה בדיוק מופיעה בכל טופס
    הוצאה בעסק. הוצאה משותפת (`shared-computers`) שסומנה נספרת בראשי פעם אחת במלואה; לא
    סומנה — היא מתחלקת בין סניפי חדרי המחשבים בדשבורד ההשקעה-מול-רווח בלבד.
  - **מסך `/dashboard/expenses` אינו עוד מסך בחירת סניף** (2026-09). רשימת הסניפים
    (`BranchExpenseTable`, שנשארה בשימוש במודול ההשכרות) והקישור הנפרד "הוצאות על כל
    הסניפים יחד" ירדו ממנו. במקומם שלושה בלוקים, בסדר הזה:
    1. **`AddExpenseModal`** (`expenses/add-expense-modal.tsx`) — כפתור **"הוספת הוצאה"**
       יחיד. הצעד הראשון במודל הוא *על מי ההוצאה*: קובייה לכל סניף קיים, **"כל הסניפים"**
       ו**"סניפים נבחרים"** (שפותח בחירת סניפים). רק אחריו נפתח טופס ההוצאה הרגיל בשני
       הסוגים — קבועה/חודשית וחד-פעמית — עם אותם שדות בדיוק שיש במסך הסניף (קטגוריה,
       `ExpenseTypeField`, `paidBy`/`owedBy` בסניף שותפות, `CountsToMainField`). קודם היה
       צריך לבחור סניף, להיכנס למסך שלו ורק שם למצוא טופס, ולהוצאה על כמה סניפים היה מסלול
       נפרד לגמרי — אותה פעולה בשני מקומות, לפי מה שעוד לא ידעת בהתחלה. "כל הסניפים"
       ו"סניפים נבחרים" נשמרים שניהם תחת `shared-computers` ונבדלים ב-`branchIds` בלבד,
       בדיוק כמו `SharedBranchScopeField` — כך שהוצאה שנרשמה כאן זהה להוצאה משותפת ותיקה.
    2. **`ExpensesDetailPanel`** (`expenses/expenses-detail-panel.tsx`) — כפתור ממורכז
       **"פירוט הוצאות"** שפותח טבלה אחת של **כל** ההוצאות של כל הסניפים ושל הספר המשותף,
       האחרונה למעלה, עם סינון (סניף / קבועה-חד-פעמית / קטגוריה / חיפוש חופשי), סה"כ השורות
       המסוננות, קישור לספר של כל סניף, וכפתור **עריכה** בכל שורה (אותם
       `EditFixedExpenseModal`/`EditVariableExpenseModal`). כשהטבלה פתוחה הכפתור נקרא
       **"סגירת טבלה"**. סגורה כברירת מחדל: למסך הזה מגיעים כדי לרשום הוצאה, לא כדי לקרוא
       היסטוריה.
    3. **`PendingRecurringRows`** (`expenses/pending-recurring-rows.tsx`) — השורות שדורשות
       עדכון: ההוצאות הקבועות-המשתנות (`n_recurring_var_expenses`, scope `computers`) שחסר
       להן חודש שנסגר, כל אחת עם **שם הסניף ושם/קטגוריית ההוצאה** יחד ("חשמל" לבדו אינו
       אומר של מי) ועם שדה הסכום במקום. השורה נעלמת מעצמה ברגע שאין לה חודש חסר — היא נבנית
       מ-`buildReminders()`, לא מרשימה שמורה.
    מסכי הסניף הבודד (`/dashboard/expenses/[id]`, כולל `shared-computers`) לא השתנו והם
    עדיין היעד של "לכל ההיסטוריה", של קישור הסניף בטבלה ושל ההפניה האוטומטית של שותף.
  - **הוצאות על כמה סניפים** — המודל תומך גם בחדרי מחשבים (`MultiBranchExpense.module` הורחב
    ל-`"rentals" | "computers" | "coworking"`, והטופס והפעולות מקבלים את המודול כפרמטר), אבל
    **בעמוד האינדקס של הוצאות חדרי מחשבים הבלוק התחתון הוסר** — גם טופס ההוצאה על כמה סניפים
    וגם רשימת ההוצאות שנרשמו כך. נשארה דרך אחת בלבד להוצאה שחלה על יותר מסניף אחד: הספר
    המשותף שבראש המסך (`shared-computers`), שבו אפשר לבחור לכל הוצאה על אילו סניפים היא חלה.
    רשומות `n_multi_branch_expenses` קיימות עם `module: "computers"` ממשיכות להתפרס לספרי
    הסניפים כרגיל (`expandExpenseLines`) — רק נקודת הקלט ב-UI ירדה. הטופס עצמו
    (`multi-branch-form.tsx`) נשאר בשימוש במודול ההשכרות.
  - כרטיס **הוצאות קבועות משתנות** (`scope: "computers"`) מופיע בעמוד כל סניף.
  - **בחירת הסניפים של הוצאה משותפת + איתור ההוצאות המשותפות.** עד כה הוצאה בספר המשותף
    (`shared-computers`) התחלקה תמיד בין **כל** סניפי המודול, כך שסניף שנפתח היום ירש מיד
    הוצאה קבועה שנרשמה הרבה לפניו ולא נגעה אליו, ולא הייתה דרך להגיע מהסניף אל ההוצאה
    שיצרה את המספר. מה שהשתנה:
    - `FixedExpense.branchIds` / `VariableExpense.branchIds` (רשות): רשימת הסניפים שהוצאה
      משותפת מתחלקת ביניהם. **שדה חסר או ריק = כל הסניפים, כולל עתידיים** - ההתנהגות
      ההיסטורית, ולכן שום מסמך קיים לא משנה משמעות. הלוגיקה כולה ב-
      `apps/web/lib/expense-shared-scope.ts` (`sharedExpenseBranchIds`,
      `sharedExpenseAppliesTo`, `sharedExpenseScopeLabel`, `sharedExpenseBranchIdsFromForm`),
      והרשימה תמיד מוצלבת מול הסניפים הקיימים כדי שסניף מחוק לא ייכנס למחלק.
    - הטופס: `SharedBranchScopeField`
      (`apps/web/components/expenses/shared-branch-scope-field.tsx`) - "כל הסניפים" מול
      "סניפים נבחרים" - מופיע בטופסי ההוספה ובמודלי העריכה של הספר המשותף בלבד. הטופס שולח
      `branchScope` + `branchIds`, ו-Server Action כותב את השדה **רק** כש-`branchId` הוא
      הסנטינל המשותף; חזרה ל"כל הסניפים" מוחקת את השדה (`FieldValue.delete()`).
    - החישוב (`lib/computer-room-accounting.ts`): כל הוצאה משותפת מתחלקת ב**מחלק שלה**
      (`SharedExpenseEntry`) ולא בסך כל הסניפים, והפירוט בדשבורד ההשקעה-מול-רווח מציג
      **שורה נפרדת לכל הוצאה משותפת** במקום שורת "חלק הסניף בהוצאות המשותפות" אחת.
    - איתור: הוצאות הספר המשותף מופיעות בטבלת **"פירוט הוצאות"** תחת הסניף
      "כל הסניפים (ספר משותף)" עם תווית "חל על: ..." בכל שורה (בהשכרות הן עדיין שורת
      `sharedRow` בטבלת `BranchExpenseTable`), בעמוד כל סניף יש כרטיס **"הוצאות משותפות
      שחלות גם על הסניף הזה"** (`shared-expenses-for-branch.tsx`) עם המחלק והחלק של הסניף,
      ומדשבורד ההנה"ח יש קישור לספר המשותף (הקישור שם הצביע קודם על
      `/dashboard/expenses/shared` - מזהה שלא קיים - ותוקן לסנטינל האמיתי).
- **`/computer-rooms-accounting`** (perm: `computers`) — דשבורד "השקעה מול רווח" פר סניף חדר
  מחשבים: **עלות הקמה** (`Branch.setupCost`), **הוצאות עד היום כולל הקמה** (הקמה + הוצאות
  הסניף + חלקו בהוצאות המשותפות), **הכנסות עד היום**, ו**רווח מוחזק** (הכנסות פחות הוצאות).
  **מסך הבחירה של owner הוא טבלה** ולא קובייה לכל סניף: השאלה שם היא השוואה בין הסניפים
  ("מי מחזיר ומי לא"), והקוביות הכריחו לקרוא כל סניף בנפרד ולזכור את המספר של הקודם. ארבע
  קוביות הסה"כ נשארו מעליה. **כל השורה היא הקישור** (`ClickableRow`,
  `apps/web/components/clickable-row.tsx`) ולא רק שם הסניף ו"פתיחה" בקצה: בפועל לוחצים על
  המספר ועל הרווח שבין העמודות, וקודם לא קרה כלום. הקישורים שבתאים נשארו — הם מה שמאפשר
  פתיחה בלשונית חדשה וניווט במקלדת — והרכיב מדלג עליהם כדי לא לנווט פעמיים.
  **ההשקעה נקראת משכבת הנכסים** כשקיימות לסניף רכישות (Σ `unitCost` של הפריטים שבו), ונופלת
  ל-`Branch.setupCost` רק כשאין; המסך מסמן מאיזה מקור הגיע המספר (`setupFromAssets`) ומוסיף
  `payback` — כמה מההשקעה כבר חזרה. עלות ההקמה מוצגת **כאן בלבד**: היא לא נכנסת לספר הראשי
  אלא אם ההוצאה שיצרה אותה סומנה `countsToMain` ככל הוצאה אחרת.
  **פירוט "ממה מורכבות ההוצאות עד היום"** מוצג במסך הסניף (`stats.expenseLines`): שורה לכל
  הוצאה קבועה עם החשבון שהביא אליה (`X לחודש × N חודשים`), שורה לכל הוצאה חד-פעמית, ושורה
  לחלק הסניף בהוצאות המשותפות עם המחלק המפורש. זו הייתה השאלה הנפוצה ביותר על המסך: הסכום
  הוא חישוב חי ולא נתון שמור, והוצאה קבועה מכפילה את עצמה בכל חודש שעובר בלי שנוגעים בה.
  **סניפים מחוקים מסוננים גם כאן** — קודם הם נספרו במחלק של ההוצאות המשותפות בזמן שמסך
  ההוצאות סינן אותם, ואותה הוצאה משותפת הוצגה בשני המסכים בשני סכומים שונים.
  **ההכנסות כאן מגיעות משני מקורות** (`RoomIncomeLine.source` ב-`lib/computer-room-accounting.ts`),
  ושתיהן מוצגות באותה רשימה ונספרות ב"הכנסות עד היום" של המסך:
  - `manual` — שורה שמוזנת כאן (`n_branch_income`, `saveMonthlyBranchIncomeAction`): **מעקב
    סטטוס בלבד**, לא נכתבת ל-`n_ah_income` ולכן לא מתחשבנת בהנה"ח הראשית ולא בדף הבית.
  - `main-cash` — **מזומן שנמשך מקופת הסניף ונרשם בהנה"ח הראשית** (`n_ah_income` מסוג `cash`
    עם ה-`branchId` של הקופה). הכיוון הוא **קריאה בלבד**: המסך הזה קורא את השורה ומציג אותה,
    ולעולם לא כותב חזרה. אותו שקל ממשיך להיספר פעם אחת בלבד — בספר הראשי — וכאן הוא רק
    *מוצג*, כדי שסניף שכל הכנסתו מזומן לא ייראה כאילו לא הכניס כלום. השורה מסומנת "מזומן
    מהקופה · מההנה"ח הראשית", **אין עליה כפתור מחיקה** (מוחקים אותה במקום שבו נרשמה, עם
    קישור לספר הראשי ל-owner), והכרטיס למעלה מפרק את הסכום לשני המקורות כשקיימים שניהם.

  טופס ההזנה **עדיין לא מציע אמצעי תשלום ולא "מזומן"** — זה בדיוק מה שמונע את הכפילות:
  אין צורך להקליד כאן מזומן, הוא מגיע לבדו. `createIncomeAction`/`deleteIncomeAction`
  (`/dashboard/accounting`) מרעננות גם את `/dashboard/computer-rooms-accounting` ואת עמוד
  הסניף, כדי שהשורה תופיע מיד ולא בטעינה הבאה שתעקוף את המטמון.

  **טבלת "הכנסות לפי חודש"** (`summarizeByMonth` בעמוד הסניף) מציגה שורה אחת מסכמת לכל חודש,
  משני המקורות יחד, מהחודש האחרון לראשון — זו התמונה שמחפשים במסך הזה ("איפה הסניף אוחז"),
  והרשימה המפורטת שורה-שורה נשארת מתחתיה.

  **מבנה עמוד הסניף** (`[id]/page.tsx`) — תמונת מצב למעלה, פירוט רק לפי דרישה:
  - **ארבע קוביות בגובה אחיד** ובלי פירוט בתוכן. פירוט עלות ההקמה עבר לחלון קטן שנפתח
    בלחיצה על הקובייה (`setup-cost-card.tsx`, `stats.setupBreakdown`): שורות
    `Branch.setupItems` כשהמספר הגיע מהשדה, או הפריטים שנקנו לפי סוג (`ITEM_KIND_LABEL`,
    כמות ו-Σ `unitCost`) כשהוא נקרא משכבת הנכסים — הפירוט תמיד מאותו מקור שממנו הגיע המספר
    עצמו. קודם הוא ישב בתוך הקובייה, וסניף עם עשר שורות הקמה מתח את כל שורת הקוביות לגובה
    שדחף את שאר המסך מטה.
  - **גרף 12 החודשים** (`monthly-flow-chart.tsx` מעל `stats.monthlyFlow`) — עמודת הוצאות
    ועמודת הכנסות לכל חודש, עם ניווט אחורה/קדימה בקפיצות של הטווח הנבחר (6 / 12 / 24 חודשים)
    וכיבוי-הדלקה של כל סדרה (רווח כבוי כברירת מחדל). ציר הזמן מצויר `dir="ltr"` — הישן בשמאל
    והחדש בימין — גם במסך RTL. **עלות ההקמה לא נכנסת לגרף** בכוונה: היא נקודה אחת בזמן, והיא
    הייתה מוחצת את כל שאר העמודים לגובה אפס.
  - **שלושה טורים מתקפלים** מתחת לגרף, סגורים כברירת מחדל: "ממה מורכבות ההוצאות", "הכנסות לפי
    חודש" ו"שורות הכנסה". כל אחד נפתח בתוך השליש שלו (`items-start` ב-grid) ולא דוחף את
    שכניו, וכולם מוצגים כטבלאות. הפעולות נשארו בדיוק כשהיו — מחיקת שורה ידנית ל-owner,
    קישור לספר הראשי על שורת מזומן, וקישורי ניהול ההוצאות.
  - **טופס ההזנה והייבוא הם כפתור אחד בראש העמוד**, ליד "בחירת סניף אחר"
    (`income-entry-panel.tsx`), שפותח חלון עם הטופס וכלי הייבוא. קודם הם היו פרוסים בתחתית
    העמוד, מתחת לכל הפירוט, למרות שזו פעולה שעושים אחת לחודש.

  **טופס ההזנה הוא חודש אחד לכל הסניפים** (`saveMonthlyBranchIncomeAction`): בוחרים חודש
  למעלה, ומתחתיו שורה לכל סניף עם הסכום שלו. זו הצורה שבה המספרים באמת מגיעים — פעם בחודש,
  לכל הסניפים יחד; הטופס שקדם לו היה שורה בודדת (תאריך + תיאור + סכום) לסניף אחד בכל פעם,
  וכדי לרשום חודש שלם היה צריך לעבור סניף-סניף ולפתוח אותו מחדש בכל אחד. לכן אותו כפתור יושב
  גם במסך בחירת הסניף — שם owner מתחיל ממילא. `branchMonthlyIncomeRows()` מזין אותו:
  - כל שדה **מגיע מלא במה שכבר רשום** לאותו סניף באותו חודש, ולצידו (לתצוגה בלבד) המזומן
    מהקופה של אותו חודש — כדי שלא יוקלד שוב.
  - **שדה ריק = לא נוגעים בסניף הזה**, מספר **מחליף** את שורות המעקב של אותו סניף+חודש
    (אידמפוטנטי: הקלדה חוזרת מתקנת ולא מכפילה, והמסך מראה מספר אחד לחודש), ו-**0 מוחק** את
    החודש. המזומן מהספר הראשי לא נמחק ולא נכתב מכאן לעולם.
  - **תזכורת חודשית במייל** (2026-10, `lib/cr-income-reminder.ts`): ה-cron
    `/api/cron/cr-income-check` רץ ב-1 לחודש (06:00 UTC, `apps/web/vercel.json`) ובודק אילו סניפים
    עוד בלי שורת מעקב לחודש הקודם. מזומן מהקופה לא נחשב מילוי: המספר מסייפר עדיין חסר. אם חסר
    משהו, נשלח לבעלים מייל (Resend, `loadOwnerEmail`) עם רשימת הסניפים וקישור
    `/dashboard/computer-rooms-accounting?enter=YYYY-MM`, שפותח את החלון מיד על החודש החסר. כשהכול
    מולא, לא נשלח כלום. ה-route דורש `Authorization: Bearer $CRON_SECRET` (Vercel שולח אותו לבד);
    בלי `CRON_SECRET` מוגדר הוא מחזיר 401. משיכה אוטומטית מהאתר של סייפר עוד לא קיימת. ה-API
    שלהם בתשלום, ולכן בינתיים הנתונים מוזנים ידנית לפי המייל.
  - ההרשאה נבדקת **לכל סניף בנפרד ב-Server Action** (`requireBranchAccess` +
    `requireComputerRoomBranch`), ולא רק ברשימה שהמסך שלח: owner מזין לכל הסניפים, שותף רק
    לסניף שלו. גם היעד לחזרה (`back`) מסונן לנתיבי המודול בלבד.

  **ייבוא הכנסות חודשיות מאקסל (כלי זמני למילוי היסטוריה)** —
  `importBranchIncomeAction` + `lib/branch-income-excel.ts`, עם תבנית להורדה ב-
  `/api/computer-rooms-accounting/[id]/income-template`:
  - הקובץ הוא שתי עמודות בלבד: **חודש** (`10/24`) ולצידו **סכום**, שורה אחת לכל חודש.
    התבנית נכתבת RTL (`wb.Workbook.Views[0].RTL` — ההגדרה היא ברמת החוברת; `ws["!views"]`
    המקביל פשוט לא נכתב לקובץ), ולכן עמודת החודש היא באמת הימנית.
  - **עמודת החודש מוגדרת מראש כטקסט** (תאים ריקים עם `z: "@"`): בלי זה אקסל היה הופך `10/24`
    ל-24 באוקטובר של השנה הנוכחית, והשנה 2024 הייתה אובדת בשקט. הפרסר בכל זאת מקבל תא-תאריך
    אמיתי, אבל מחזיר עליו **אזהרה** שמוצגת למשתמש ("נקרא כ-10/2024 — ודא שזה החודש הנכון").
  - הפרסר סובלני בכוונה: מזהה את עמודות החודש והסכום לפי הכותרות *או* לפי התוכן (כולל סדר
    עמודות הפוך וקובץ בלי כותרות כלל), מקבל `10/24` / `10/2024` / `2024-10`, סכום עם פסיקים
    או ₪, מדלג על שורות ריקות, מחבר שתי שורות של אותו חודש לשורה אחת, ומחזיר לכל שורה שדולגה
    הודעה עם מספר השורה.
  - **הייבוא אידמפוטנטי לפי חודש**: לפני כתיבת חודש נמחקות שורות ה-`source === "import"`
    הקודמות של אותו חודש בלבד. העלאה חוזרת מתקנת ולא מכפילה, ושורה שהוקלדה ידנית לאותו חודש
    שורדת. `clearImportedBranchIncomeAction` (owner) מוחק בבת אחת את כל שורות הייבוא של
    הסניף, גם כאן בלי לגעת בשורות שהוקלדו.
  - **גם הייבוא הוא מעקב פנימי בלבד** — הוא כותב ל-`n_branch_income` ולעולם לא ל-`n_ah_income`,
    בדיוק כמו הטופס הידני שלצידו.
  - **כיבוי הכלי**: `BRANCH_INCOME_IMPORT=off` בסביבה מסתיר את הכפתורים *וגם* מסרב ב-Server
    Action וב-API של התבנית, כדי שלא יישאר נתיב פתוח אחרי שהכפתור נעלם מהמסך. זו התוספת
    היחידה במסך שנועדה להיעלם אחרי שמילוי ההיסטוריה יסתיים.

  owner רואה סקירת כל הסניפים ונכנס לכל סניף בנפרד; partner עם הרשאת `computers` רואה
  ישירות את הסניף שלו. **עובד אינו נכנס לכאן כלל** (`managerOnly` — ראו סעיף 5): ההנה"ח של
  הסניף היא של מי שמנהל אותו. הזנת הכנסות חודשיות וייבוא מאקסל מותרים ל-owner ול-partner של
  אותו סניף בלבד (אותה בדיקה בדיוק ב-Action, ב-API של התבנית ובמסך); מחיקת שורות — owner בלבד.
- **`/branches` + `/branches/[id]` + `/branches/[id]/edit` + `/branches/new`** (owner בלבד
  לעריכה) — טופס הסניף (`branch-form.tsx`, `branches/actions.ts`).
  **רשימת הסניפים היא קוביות** (`grid`, 2/3/4 טורים לפי רוחב) ולא שורות ברוחב המסך: שורה
  מלאה נותנת לשם הסניף — המידע היחיד שמחפשים ברשימה הזו — שלוש מילים ומטר של רווח לבן,
  ומכריחה לגלול גם בחמישה סניפים. הקובייה מחזיקה שם, מיקום, בעלות/שותפות ואחוזים, וסימון
  "טרם פעיל" כשהסניף `notStarted`.
  **כרטיס הסניף (`[id]`) הוא קריאה בלבד, גם ל-owner**, עם כפתור **עריכה** למעלה שמוביל
  ל-`[id]/edit`. עורכים סניף פעם בשנה ומסתכלים עליו פעם בשבוע, ולכן טופס פתוח היה ברירת
  המחדל הלא-נכונה: כל כניסה לכרטיס הייתה סיכון לשינוי בשוגג של אחוז שותפות או תאריך פתיחה —
  שני שדות שמזיזים את כל החישוב של הסניף. הכרטיס מציג מיקום, בעלות/שותף ואחוזים, תאריך
  פתיחה, סטטוס "טרם פעיל", עלות ההקמה עם פירוט השורות (owner) והערות; `[id]/edit` (owner
  בלבד) מחזיק את הטופס ואת כפתור מחיקת הסניף, ו-`updateBranchAction` מחזיר אחריו לכרטיס
  ולא לרשימה. **עלות ההקמה אינה שדה מספר בודד**: הקמת חדר היא
  מחשבים + ריהוט + חשמל + שילוט, ולכן `SetupCostField` (`branches/setup-cost-field.tsx`) מציג
  את הסכום ולידו כפתור **"פירוט ההוצאות"** שפותח חלון צד שמאלי — שם מוסיפים שורה לכל הוצאה
  (תיאור + סכום), מוחקים שורות, ורואים סה"כ רץ. **הסכום לעולם לא מוקלד** אלא תמיד מחושב כסכום
  השורות, גם בצד הלקוח וגם שוב ב-`parseBranchForm` בשרת, כך ש-`setupCost` ו-`setupItems` לא
  יכולים לסתור זה את זה. חדר ותיק שיש לו רק `setupCost` בלי פירוט מקבל את המספר כשורה ראשונה
  ("עלות הקמה") ברגע שפותחים את החלון, כדי שלא ייעלם. `setupCost` נשאר המספר שכל שאר המערכת
  קוראת (תחזית ההון ב-`tx-data.ts`, `computer-room-accounting.ts`) — הפירוט נוסף לצידו ולא
  במקומו. בתחתית חלון הפירוט יש את הצ'קבוקס **"לחשבן בהנה"ח הראשית"**, שקובע אם עלות ההקמה
  של הסניף נכנסת לספר הראשי (`setupCountsToMain`; **דלוק כברירת מחדל** — ראו סעיף ההנה"ח
  הראשית). הרכיב משותף לחדרי מחשבים ולמשרד השיתופי (`apps/web/components/setup-cost-field.tsx`).

### השכרות (`/dashboard/rentals`) — perm: rentals
- **`/`** — סקירת השכרות (טאבים: `rentals-tabs.tsx`).
- **`/new`** — יצירת השכרה חדשה (`new-rental-form.tsx`). בחירת הלקוח מתבצעת דרך
  `CustomerCombobox` (`customer-combobox.tsx`) — תיבת חיפוש-והשלמה שמסננת בזמן
  הקלדה לפי שם/טלפון מתוך לקוחות הסניף שנבחר (סינון בצד הלקוח על רשימה שכבר
  נטענה), ולא רשימה נפתחת מלאה; בחירת סניף מאפסת את הלקוח שנבחר. מכיוון
  שהשכרה נשארת `status: "active"` ללא תאריך סיום קבוע עד להחזרה מפורשת
  (`markReturnedAction`/`closeRentalAction`), לא ניתן לפתוח השכרה נוספת על אותו
  פריט (מחשב/סטיק) כל עוד יש לו כבר השכרה פעילה: הדף טוען את רשימת ה-`itemId`
  המושכרים כרגע (`n_rentals` עם `status == "active"`) ומעביר אותה ל-`NewRentalForm`,
  שמנטרלת ומסמנת "מושכר כרגע" את האפשרויות המתאימות בתיבת הבחירה ומציגה הודעת
  אזהרה; `createRentalAction` (`../actions.ts`) חוסם את היצירה גם בצד השרת
  (`error=already-rented`) למקרה מרוץ שבו שני משתמשים מנסים להשכיר את אותו
  פריט בו-זמנית. **סטיק "תפוס" מכללת מחשב** - השכרת מחשב עם `pricingVariant`
  שאינו `"noInternet"` (ברירת המחדל) יוצאת ללקוח יחד עם הסטיק המשוייך אליו
  (`n_sticks.linkedLaptopId`), אז הוא לא באמת פנוי להשכרה נפרדת אף שאין לו
  רשומת `n_rentals` משלו - גם רשימת ה-`itemId` התפוסים בעמוד וגם הבדיקה
  בצד השרת ב-`createRentalAction` מתייחסות אליו ככזה. רק השכרת מחשב עם
  `pricingVariant === "noInternet"` (או השכרת הסטיק בעצמו) לא "תופסת" את הסטיק.
  כל פעולת שינוי במודול ההשכרות (`../actions.ts`,
  `laptops/actions.ts`) קוראת ל-`revalidatePath("/dashboard/rentals", "layout")` (ולא רק לנתיב
  הספציפי) - כדי שלקוח/מחשב/סטיק שנוצר עכשיו יופיע מיידית גם ב-`/new`, לא רק בעמוד שבו נוצר;
  בלי זה ה-router cache הצד-לקוח של Next יכול להציג רשימת לקוחות מיושנת ב-`/new` (הבאג של
  "לקוח לא קיים" בניסיון הראשון, שנפתר בפעם השנייה אחרי ניווט חוזר). בנוסף, `NewRentalForm`
  (`new-rental-form.tsx`) כבר לא משתמש ב-`<form action={createRentalAction}>` הטבעי - השליחה
  עוברת דרך `onSubmit` שבונה את ה-`FormData` ישירות מה-state של הקומפוננטה (לא סומך על ה-DOM/
  hidden inputs שה-form אוסף בזמן ה-submit) ומריצה את ה-Server Action דרך `startTransition`;
  שדות חסרים (לקוח/פריט/תאריך) מוצגים כהודעת שגיאה inline מיידית בלי לאבד את שאר הטופס, במקום
  redirect מלא ל-`?error=missing` שהיה מרוקן את כל מה שכבר מולא - זה מה שגרם לתחושת "עובד רק
  בפעם השנייה" גם אחרי שהלקוח כבר נבחר בפועל.
- **`/laptops`** — ניהול מחשבים ניידים + תמחור (CRUD). **המחירים בטופס המחשב הם חריגה
  אופציונלית ממחירון הסניף** (`/pricing`): שדה שנשאר ריק יורש את מחיר הסניף, וה-placeholder
  מציג מה ייגזר ("ברירת מחדל: 50"). מחירון המחשב הוא טבלה של שתי עמודות:
  **עם סטיק (אינטרנט)** = `dayPrice`/`weekPrice`/`monthPrice`, ו**בלי סטיק** =
  `noInternetDayPrice`/`noInternetWeekPrice`/`noInternetMonthPrice`. עמודת "בלי סטיק" היא רשות
  ושדה ריק בה נופל חזרה למחיר "עם סטיק" של אותה מדרגה (`laptopRatesFor`); `altPricing` כבר לא
  תיבת סימון אלא נגזר בשרת - true אם מולא בעמודה הזו מחיר כלשהו. בהשכרה חדשה בוחרים "עם סטיק"/
  "בלי סטיק" (`pricingVariant`), ו"בלי סטיק" גם משאיר את הסטיק פנוי להשכרה נפרדת.
  כשמסמנים "יש סטיק משוייך למחשב זה"
  (`hasStick`), טופס המחשב (`laptop-form.tsx`) חושף גם שדות תמחור סטיק: יום ראשון/יום
  שני/מהיום השלישי ואילך (`stickDay1`/`stickDay2`/`stickDay3plus`) **ובנוסף מחיר שבוע/חודש
  לסטיק** (`stickWeekPrice`/`stickMonthPrice` → `weekPrice`/`monthPrice` ב-`n_sticks`).
  "יום שני" ריק = כמו המחיר היומי השוטף, כך שתמחור "יום ראשון 20, מהיום השני 10" מוזן בשני
  שדות בלבד. בשמירה (`createLaptopAction`/
  `updateLaptopAction`, `../actions.ts`) הפעולה מסנכרנת אוטומטית רשומת `n_sticks` תואמת
  (`syncLinkedStick`) - יוצרת אותה בפעם הראשונה או מעדכנת רשומה קיימת לפי `linkedLaptopId`, בשם
  נגזר ממספר המחשב (למשל מחשב "מחשב 20" → סטיק "סטיק 20"). זה מה שבפועל הופך את "השכרת סטיק"
  ב-`/new` לעובדת: `n_sticks` לא נוצר משום מקום אחר, אז בלי הסינכרון הזה רשימת הסטיקים
  להשכרה תמיד ריקה. הפעולה **לא הורסת** סטיק קיים כשמכבים את `hasStick` - רק מפסיקה
  לעדכן אותו, כדי לא לפגוע בהיסטוריית השכרות/השכרה פעילה קיימת שלו. כפתור owner-only
  "יצירת סטיקים לכל המחשבים" בראש `/laptops` (`syncAllSticksAction`) הוא backfill אידמפוטני
  שרץ על **כל** המחשבים (לא רק אלה עם `hasStick` מסומן) ויוצר סטיק (במחיר 0 עד עריכה) לכל מחשב
  שעדיין אין לו רשומת סטיק מקושרת, ומדליק את `hasStick` עליו אם עוד לא היה מסומן - כדי שכל
  מחשב יהיה זמין להשכרת סטיק ב-`/new` גם אם לא הוגדרו לו מחירים ידנית.
  owner יכול גם לסמן שותפות פר-מחשב (`hasPartner`/`partnerName`/`partnerPct`, ברירת מחדל 15%) -
  ראו `computePartnerSettlement` בהמשך. תצוגת "מלאי מחשבים" (`laptops-list.tsx`) היא טבלה
  (שם/סניף/מחירים/סטיק/שותפות/פעולות), עם אותם בקרי סינון-לפי-סניף ומיון שהיו קודם.
  מ-2026-10: בראש המסך "סיכום ציוד" מתקפל, בכל שורה כפתור "עוד" (תיקון + היסטוריית תיקונים),
  מסנן "בתיקון", ובתחתית "ציוד שלא הושכר זמן רב" — ראו "מחשב בתיקון, סיכום ציוד" למטה.
  **סטיק עצמאי** (2026-12): סניפים שמחזיקים יותר סטיקים ממחשבים (למשל 10 מחשבים ו-12 סטיקים)
  מוסיפים סטיק בלי מחשב דרך "הוסף סטיק (בלי מחשב)" בראש `/laptops` → `/sticks/new` (`stick-form.tsx`).
  זו רשומת `n_sticks` **בלי `linkedLaptopId`** (שם תצוגה "סטיק עצמאי N", שדה רשות `number`); אין שינוי
  סכימה מעבר לשדה הרשות הזה. אותן פעולות: `createStandaloneStickAction`/`updateStandaloneStickAction`
  (סניף מהסשן לא-owner), `removeStandaloneStickAction` (הוצאה רכה, owner, נחסמת כשמושכר) ו-
  `deleteStandaloneStickAction` (owner, רק אם מעולם לא הושכר). מוצג בטבלה נפרדת "סטיקים עצמאיים" עם
  אייקון USB (סטיק של מחשב = Wifi), וכריבוע (פנוי/מושכר, אינדיגו) בלוח `/manage`, וב-`/new` מסומן 🔌.
  **לא נספר כמחשב**: מעקב הרווח-למחשב (`laptop-branch-tracking.ts`) סופר רק `n_laptops`; ההכנסות
  מהשכרות שלו וההוצאות נספרות כרגיל. עלות AI: אין.
- **`/clients`** — לקוחות: מסך הרשימה נפתח ללא טופס הוספה גלוי — כפתור
  "הוספת לקוח" בפינה השמאלית העליונה (`clients-header.tsx`, קומפוננטת
  `use client` שמכילה גם את כותרת העמוד) פותח/סוגר את `client-form.tsx`
  בתצוגה מקומית; לאחר שמירה מוצלחת ה-Server Action מבצע `redirect` חזרה
  ל-`/dashboard/rentals/clients` והטופס חוזר סגור כברירת מחדל. בכשל ולידציה
  (`?error=missing`) הטופס נפתח אוטומטית כדי להציג את השגיאה בהקשר. הטופס
  כולל שדה רשות "מאיפה הגיע אלינו" (`referralSource`, טקסט חופשי) למעקב
  שיווקי. כרטיס לקוח, לכידת כרטיס אשראי וטוקניזציה
  (`nedarim-card-capture.tsx`), חיוב (`client-charge-section.tsx`,
  `nedarim-charge-capture.tsx`), ייצוא/ייבוא אקסל. טבלת הלקוחות
  (`clients-table.tsx`) כוללת כפתורי סינון "הצג את שלי" (הסניף של המשתמש +
  סניפים עם `parentBranchId` שווה לסניף שלו) מול "הצג את של כולם" (כל הלקוחות
  שהמשתמש מורשה לראות לפי ההרשאות הקיימות) - **כפתור "הצג את של כולם" מוצג רק
  ל-`owner`** (`isOwner` מועבר מ-`clients/page.tsx`); partner/employee תמיד
  רואים רק את "שלי" (`myScopeBranchIds`), ללא אפשרות מעבר, כי אין להם ממילא
  שימוש בהרחבה הזו. וכן שדה חיפוש חופשי לפי שם/טלפון
  (סינון בזמן הקלדה על הרשימה שכבר נטענה בצד הלקוח, ללא שאילתה נוספת ל-Firestore)
  לאיתור מהיר של לקוח קיים מתוך רשימה גדולה — למשל כדי לבדוק אם לקוח כבר קיים
  לפני יצירת אחד חדש, או כדי לגשת מהר לכפתור "חייב" שלו. לכל לקוח עם טוקן כרטיס שמור
  (`gatewayToken` + `cardExpiry`) **שנפתר לו מסלול גבייה תקין** (לפי `collectionRouteId`
  שלו, או מסלול הסניף ללקוחות ישנים ללא ערך) מוצג בשורה כפתור "חייב" (מוצג רק ל-`owner`
  או למי שיש לו `perms.charging`), שפותח את `TokenChargeButton` הקיים
  (`../manage/token-charge-button.tsx`) וקורא ל-`/api/rentals/charge` לחיוב
  ישיר דרך הטוקן השמור, ללא הזנת פרטי כרטיס מחדש — עם תווית קבועה מעל הכפתור
  "שים לב: זה גובה לעסק X" (שם המסלול שנפתר). בדף עריכת לקוח בודד
  (`/clients/[id]`) מוצג כפתור "מחק לקוח" (`delete-client-button.tsx`) ל-`owner`
  ול-`partner` בלבד (`deleteClientAction` ב-`../actions.ts` חוסם גם בצד השרת
  תפקידים אחרים ומפנה ל-`?error=forbidden`). באותו דף, `ClientCardSection` מציגה
  לאיזה עסק כרטיס קיים משויך, ואם הוא לא במסלול `defaultForNewCards` הנוכחי — הודעת
  אזהרה שמסבירה שצריך להזין כרטיס מחדש כדי "להעביר" את הלקוח (טוקן קיים לא ניתן
  להעברה בין עסקים); בעת הזנת/עדכון כרטיס יש בורר לבחירת העסק שאליו ישויך הכרטיס
  החדש (ברירת מחדל: המסלול המסומן `defaultForNewCards`). `ClientChargeSection`
  (חיוב מיידי ללא טוקן) כולל אותו בורר עסק ותווית "שים לב: זה גובה לעסק X".
- **`/clients/complete-cards`** — מסך עזר להשלמת טוקניזציה בכמות: מציג בתור
  את כל הלקוחות בהיקף המשתמש שאין להם `cardLast4` שמור, עם `NedarimCardCapture`
  פתוח לכל לקוח בתורו (מתקדם אוטומטית ללקוח הבא אחרי שמירה מוצלחת, ניתן גם
  לדלג), ומציג לאיזה עסק הכרטיס ישמר. מטרתו לאפשר מעבר מהיר בין הרבה לקוחות בלי
  לנווט לדף עריכה נפרד לכל אחד — הכרטיס עדיין מוקלד תמיד ישירות באייפרם המאובטח
  של נדרים פלוס, אף פעם לא דרך שרת האפליקציה. כל כרטיס חדש שנשמר כאן משויך
  למסלול המסומן `defaultForNewCards` (ולא למסלול הסניף כמו קודם).
- **`/manage`** — בראש הדף לוח "מצב מחשבים וסטיקים": **ריבוע** לכל מחשב נייד בסניף (2026-09: רוחב קבוע ~120px
  ב-`auto-fill` במקום שש עמודות מתוחות, אייקון בעיגול, פס צבע עליון ותג סטטוס), רק למחשבים פעילים ולא בסניף סגור, "פנוי"
  (טורקיז) / "מושכר" + שם השוכר (אדום) לפי השכרה `laptop` פעילה תואמת (`n_rentals` עם
  `kind`/`itemId`), או **"בתיקון" + מספר ימים (ענבר)** כשלמחשב לא מושכר יש תקופה פתוחה ב-`n_laptop_repairs`
  (2026-10, ראו "מחשב בתיקון"). מחשב "פנוי" שהסטיק המקושר אליו (`n_sticks.linkedLaptopId`) מושכר בנפרד
  מציג בנוסף שורת אזהרה אדומה "ללא אינטרנט" — כלומר המחשב עצמו זמין להשכרה, אבל בלי הסטיק
  שמספק לו אינטרנט. **סטיקים לא מוצגים בלוח כברירת מחדל** (כדי לא להציף אותו בכפילות מול
  המחשבים) — כרטיסיית סטיק מופיעה רק כשהוא מושכר בנפרד מהמחשב שלו (`kind: "stick"` פעיל),
  אדומה עם "מושכר" ושם השוכר; סטיק פנוי לא מקבל כרטיסייה משלו כלל.
  **2026-10-15 (אפיון שדרוג v2, סעיף 3):** "השכרות שלא שולמו" נקרא עכשיו "חובות פתוחים — השכרות
  שלא שולמו" והוא אזור מתקפל (`<details>`) שפתוח כברירת מחדל כשיש חוב, עם סכום כולל
  (`finalPrice ?? calcPrice` של השורות המוצגות). "היסטוריה אחרונה" סגורה כברירת מחדל ונפתחת לבד
  כשיש חיפוש. בפאנל ההחזרה: הכפתור שנקרא "סגירה" נקרא עכשיו **"החזרה ללא תשלום — השארת חוב"**
  (או **"השלמת ההחזרה"** כשכבר סומן תשלום) — אותה פעולה בדיוק, `closeRentalAction`, שלא נוגעת
  ב-`paid`; ה"סגירה ▲" שבשורה (קיפול בלבד) נקרא "הסתרה ▲". השורה מקבלת את `paid` /
  `paymentMethod` השמורים, כך שהשכרה שסומנה כשולמה לפני ההחזרה מוצגת נכון.
  ניהול השכרות פעילות והיסטוריה, חובות (`unpaid-row-actions.tsx`). מתחת ל"השכרות פעילות" ומעל
  "היסטוריה אחרונה" מוצג קטע נפרד **"השכרות שלא שולמו"** (`rentals-lists.tsx`) - כל השכרה עם
  `paid: false` מתוך **כל** ההיסטוריה (לא רק 500 האחרונות שנשלחות ל"היסטוריה אחרונה" למטה),
  כדי שחוב ישן לא "ייקבר" מתחת לעמודי היסטוריה ותמיד יהיה נגיש בלחיצה אחת - אותה שורה
  (`HistoryRentalRow`) ואותן פעולות סימון-כשולם כמו בטבלת ההיסטוריה הרגילה. **"היסטוריה
  אחרונה"** עצמה (עד 500 השכרות שהוחזרו/הסתיימו לאחרונה, ממוינות מהחדש לישן) עברה מהצגת 20
  הראשונות בלבד לדפדוף בעמודים בצד הלקוח (20 בעמוד, כפתורי "הקודם"/"הבא" + "מציג X–Y מתוך Z"
  כמו בתיבת דואר) - כל 500 הרשומות כבר נטענות מ-Firestore ונשלחות ללקוח ממילא (השאילתה
  ל-`n_rentals` תמיד מביאה הכל), אז הדפדוף הוא רק הצגה מדורגת בצד הלקוח, לא שאילתות נוספות.
  חיפוש לפי שם/טלפון מסנן את שלוש הרשימות (פעילות, לא שולמו, היסטוריה) ומאפס את מספר העמוד.
  כפתור "גבייה מידית" בשורת השכרה פעילה (`active-rental-row.tsx`) גלוי רק
  ל-owner או למי שיש לו `perms.charging`; אם ללקוח יש `gatewayToken`+`cardExpiry`
  שמורים (ומסלול תקין נפתר להם) הוא מחייב ישירות דרך הטוקן
  (`token-charge-button.tsx` → `/api/rentals/charge`, עם תווית "שים לב: זה גובה
  לעסק X"), אחרת נופל חזרה להזנת כרטיס ידנית באייפרם (`nedarim-charge-capture.tsx`)
  עם בורר לבחירת העסק שאליו יירשם החיוב (ברירת מחדל: המסלול `defaultForNewCards`).
  לצד זה כפתור "קבלה (מזומן/העברה)" (`issueCashReceiptAction`, גם הוא מוגבל
  ל-`perms.charging`) מפיק ושולח קבלת EZcount ידנית עבור תשלום מזומן/העברה.
  חיוב אשראי מצליח (דרך `/api/rentals/charge`) מפיק קבלת EZcount אוטומטית
  ושולח אותה במייל ללקוח, כל עוד מוגדר לסניף מסלול עם `receiptsProvider: "ezcount"`.
  בטבלת ה"היסטוריה" כל שורה כוללת כפתור "עריכה" (`history-rental-row.tsx`)
  הפותח טופס inline לעדכון תאריך התחלה, תאריך החזרה, מחיר סופי, הערות ופריט
  (מחשב/סטיק - `updateRentalItemAction`, בודק שהפריט החדש שייך לאותו סניף
  ושאינו מושכר בהשכרה פעילה אחרת), (`updateRentalHistoryAction` ב-`../actions.ts`)
  — פתוח לכל מי שיש לו גישה למודול (לא owner-בלבד, בדומה ל-`closeRentalAction`).
  שורה ששולמה מציגה גם כפתור "ביטול סימון" (`markRentalUnpaidAction`) להחזרתה
  ל"לא שולם" במקרה של טעות - פתוח לכל מי שיש לו גישה, כמו סימון "שולם" עצמו.
  שם הלקוח בכל שורה (פעילה או היסטוריה) הוא קישור לדף עריכת הלקוח
  (`/dashboard/rentals/clients/[id]`) לתיקון שם/פרטים. מחיקת שורת השכרה
  (פעילה או היסטוריה - `deleteRentalAction`, `DeleteHistoryRentalButton`) פתוחה
  ל-owner **וגם** ל-partner (לא employee), כמו `deleteClientAction`; גם בשורה
  פעילה (`active-rental-row.tsx`) אפשר לשנות את הפריט המושכר מתוך התצוגה
  המורחבת, באותה בדיקה.
- **`/mine`** — ההשכרות שלי.
- **`/expenses`** — **מסך ההוצאות היחיד של מודול ההשכרות**, גם לבעלים וגם לשותף. הבעלים רואה
  את טבלת הסניפים; מנהל סניף מופנה משם ישירות ל-`/expenses/[branchId]` של הסניף שלו, כשה-
  `branchId` נלקח מה-session ולא מהטופס. עד 09/2026 ישבה לידו לשונית שנייה, **"ההוצאות שלי"**
  (`/rentals/my-expenses`), שהציעה למנהל הסניף מסלול הזנה מקביל לפי פרק יד׳. היא הוסרה — ראו
  פרק יד׳ בסעיף 12.
  הוצאות סניף השכרות (`n_fixed_expenses`/`n_var_expenses`), כולל "סניף" מדומה
  **`shared-rentals`** (`SHARED_RENTALS_BRANCH_ID`, `apps/web/lib/expense-shared-scope.ts`)
  להוצאות משותפות לכל סניפי ההשכרות יחד. **עמוד האינדקס הוא טבלת הסניפים בלבד**: השורה
  העליונה בה היא הספר המשותף עם המספרים שלו (`sharedRow`), בדיוק כמו בחדרי מחשבים. הבלוק
  התחתון שהיה שם — טופס "הוצאה על כמה סניפים" והרשימה שלו — הוסר, ונשארה דרך אחת בלבד
  להוצאה שחלה על יותר מסניף אחד: הספר המשותף. פריסת העמוד (`branch-expenses.tsx`): שני תיבות
  הוספה זו-לצד-זו (`grid md:grid-cols-2`) עם כותרת מודגשת מעל כל אחת - "הוצאות קבועות /
  חודשיות" מימין, "הוצאות חד פעמיות" משמאל (סדר-DOM קובע צד ב-RTL) - **רק** טופס ההוספה,
  בלי הרשימה. מתחת, בנפרד, עוד שורת שתי-עמודות עם הרשימות עצמן (קבועות מימין, חד-פעמיות
  משמאל), כדי שהתיבות למעלה יישארו קומפקטיות גם כשיש הרבה הוצאות. ראו סעיף 8 (חדרי מחשבים → `/expenses`) ו-10 להסבר
  המלא על איך הוצאות אלה מתחשבנות בהנה"ח הראשית. באותו דף, לכל סניף אמיתי (לא `shared-rentals`)
  יש גם קטע **"הכנסות" - owner בלבד** (`addBranchIncomeAction`/`deleteBranchIncomeAction`,
  `apps/web/app/dashboard/rentals/expenses/actions.ts`): הזנה ידנית של הבעלים (למשל הכנסות
  ישנות שלא נרשמו כהשכרות במערכת), נכתבת ל-`n_branch_income` עם שדה `collectedByOwner` (מוצג
  רק כשלסניף יש שותף - "מי מחזיק כרגע בכסף", אני/השותף). היא **מתנהגת כמו הכנסת השכרה רגילה**:
  `buildManualIncomeLines` (`apps/web/lib/branch-accounting-data.ts`) ממזגת אותה לתוך אותן
  income lines ש-`computeBranchFinancials` בונה מהשכרות אמיתיות, כך שהיא נכנסת ל"הכנסות
  החודש"/"הכנסות עד היום" ולמאזן ההעברה החודשית ב-`/dashboard/rentals/accounting` בדיוק כמו כל
  הכנסת השכרה אחרת. מה שכן נשאר זהה לכל הכנסת השכרה: היא **לעולם לא** נכתבת ל-`n_ah_income`
  ישירות מ-`n_rentals`/`n_branch_income` - מגיעה להנה"ח הראשית רק אם הבעלים מקליד אותה שם
  ידנית (סוג הכנסה `laptops`), **או** דרך המסלול השני, הרשמי, שתואר תחת `/accounting` למטה:
  סימון "הועבר" על ההעברה החודשית עצמה (`syncBranchTransferIncome`) - זה לא סותר את הכלל, זה
  ההבדל בין "הכנסת ניידים גולמית של הסניף" (לעולם לא אוטומטית) לבין "כסף שהבעלים בפועל אישר
  שקיבל" (כן אוטומטית, כי זו פעולה מפורשת של הבעלים בדיוק כמו הקלדה ידנית).

  **הספר המשותף שמתחלק (owner בלבד)** — בתוך `/expenses/shared-rentals`, על ההוצאה עצמה ולא
  בטופס נפרד. לכל שורה שם — **קבועה או חד-פעמית** — יש שדה אחד
  (`SharedExpenseSplitField`, `apps/web/components/expenses/shared-expense-split-field.tsx`)
  שעונה על שתי השאלות שתמיד נשאלות יחד: **על אילו סניפים** (כל הסניפים, כולל כאלה שייפתחו,
  או רשימה נבחרת → `branchIds`) ו**כמה אחוז ממנה עליי** (→ `ownerPct`). הכלל, במילים של בעל
  העסק: *פרסום משותף של 1,000 ₪, חצי עליי, ואם יש שם 5 סניפים הם מתחלקים בחצי השני* —
  500 ₪ עליי, 100 ₪ לכל סניף, ובספר של כל סניף שורה אחת של 200 ₪ שמתוכה 100 ₪ עליי.
  **בטפסי ההוספה המתג דלוק כברירת מחדל** (על כל הסניפים, 50%): הוצאה שנרשמת בספר המשותף
  היא כמעט תמיד הוצאה שחלה על הסניפים. בחלון העריכה ברירת המחדל נגזרת מהשורה עצמה, כדי
  ששורות שנרשמו לפני השינוי לא ישנו התנהגות בשקט.

  `ownerPct` הוא **גם המתג**: שורה משותפת שנושאת אותו נכנסת לספר של כל סניף שהיא חלה עליו
  (`loadBranchAccountingRawData` מוסיף לכל סניף עותק של השורה עם `amount` = הפרוסה שלו,
  ו-`lineOwnerShare` מגיע מ-`ownerPct` במקום מ-`owedBy`), ובמודל התנועה היא מקבלת
  `ownerShare` = חלק הבעלים ו-`allocations` = הפיצול לסניפים (`sharedSplitOf`,
  `lib/tx-data.ts`). שורה בלי `ownerPct` נשארת בדיוק כפי שהייתה: בספר המשותף בלבד, לא
  מגיעה לאף סניף, ו-`owedBy` הוא שקובע את חלק הבעלים. החשבון עצמו הוא
  `splitMultiBranchExpense` (`apps/web/lib/multi-branch-expense.ts`), מודול טהור (בלי
  `firebase-admin`) — אותה פונקציה בדיוק משרתת את התצוגה החיה בטופס, את ההנה"ח ואת מודל
  התנועה, כך שמה שרואים בטופס הוא מה שנרשם. מקבילה מכוונת ל-`splitAdArea`
  (`lib/ad-areas.ts`), שממנה המודל הוכלל.

  זה מה שהחליף את `n_multi_branch_expenses`: הקולקשן ההוא נולד רק כדי לבטא אחוז חופשי,
  לא ידע הוצאות קבועות, וישב בטופס נפרד בתחתית עמוד האינדקס. הוא סגור לכתיבה, והשורות
  שכבר נרשמו בו מוצגות למחיקה בתוך הספר המשותף (`legacy-multi-branch.tsx`).

- **`/accounting`** — הנה"ח ברמת סניף השכרות. **נבנה מחדש (2026-09) לטבלה אחת בלבד.**

  מה שהיה כאן ניסה להיות כל המודול: טבלת התחשבנות חודשית, כרטיסי סניפים, היסטוריית ספר מלאה,
  טפסי הכנסה והוצאה, שליחת דוחות ושורת שותפי מחשבים. כמעט כל זה ענה על שאלות שנשאלות במקום
  אחר — **טבלת ההתחשבנות עברה ל-`/dashboard/accounting/mobile`**, שם היא יושבת ליד הכסף
  שהיא מזיזה; הכנסות נרשמות בספר הראשי; הוצאות במסך ההוצאות.

  מה שנשאר הוא מה שבאמת נשאל כאן — **שורה אחת לכל סניף, חמש עמודות**
  (`branch-summary-table.tsx`):

  | עמודה | מהיכן | מה זה אומר |
  |---|---|---|
  | ההוצאות שלי עד היום | `ownerInvestedToDate` | החלק שלי בעלות, לפי "על מי החוב" של כל שורה |
  | ששילמתי בפועל עד היום | `ownerPaidCashToDate` | כל שורה שאני שילמתי, **במלוא הסכום** — כולל מה ששילמתי עבור הסניף ואמור לחזור אליי |
  | ההכנסות שלי עד היום | `ownerEarnedToDate` | החלק שלי בהכנסות |
  | רווח עד היום | `ownerBalanceToDate` | ההפרש |
  | נכנס החודש | `settlementNetToOwner` | + מגיע אליי · − אני מעביר |

  שתי העמודות הראשונות נראות דומות ואינן: "כמה הוצאתי" ו"כמה מזה באמת שלי" הם שני מספרים
  שונים, ולכן `ownerPaidCashToDate` נוסף ל-`BranchFinancials` ולא נגזר מהקיים.

  **לחיצה על שורה פותחת מתחתיה גרף** (2026-09, לא בחלון): `MonthlyFlowChart` של הסניף — כמה הוצאתי
  (ירוק/אדום: `ownerExpenseThisMonth`, כולל עלות הוספת מחשבים) וכמה הכנסתי (`ownerIncomeThisMonth`: החלק
  שלי בהשכרות + מכירות, אחרי האחוזים) בכל אחד מ-24 החודשים שעד החודש הנבחר; לחיצה נוספת סוגרת.

  **אין כאן טפסים** — המסך נשאל, לא נכתב. בורר חודש בראש, וכפתור **"הצג גם סניפים שנסגרו"**
  (`?closed=1`) שמכניס לטבלה סניפים עם `closedAt`/`deleted`, כדי שההיסטוריה לא תיסגר.

  **הטבלה הזו היא של הבעלים בלבד**, וכך גם בורר החודש וכפתור הסניפים שנסגרו: כל חמש
  העמודות נגזרות מ-`owner*` — החלק של **הבעלים**, מתחת לכותרות בגוף ראשון ("ההוצאות שלי",
  "ההכנסות שלי"). מסך שמראה לשותף את חלקו של הבעלים ומכנה אותו "שלי" הוא לא מסך מסונן, הוא
  מסך של מישהו אחר.

  **partner/employee (לא owner) רואים במקומה `PartnerAccountingView`** (`partner-view.tsx`),
  וזה **כל** מה שיש במסך שלהם:
  - **שש משבצות**, שלוש בכל שורה (RTL — הראשונה מימין): הכנסות / הוצאות / מאזן, פעם אחת
    לחודש הנוכחי ופעם אחת "עד היום". כל סכום הוא **חלקו של השותף**: `incomeThisMonth`,
    `expenseThisMonth`, `balanceThisMonth` ו-`*ToDate` מ-`computeBranchFinancials` — כלומר
    ההכנסה כפול `partnerPct`, וההוצאה כ-`amount - ownerShare` פר שורה. הוצאה שכולה על הבעלים
    יוצאת 0 ואינה מופיעה כלל; הוצאה משותפת נכנסת בחלקו בלבד, בלי קשר למי שילם אותה בפועל
    (מי שילם היא שאלה של החשבון הפתוח, לא של הרווח).
  - **"חשבון פתוח"** מתחתן: `buildBranchLedger(...).currentBalance` — היתרה **המצטברת** על
    פני כל החודשים, אותו מספר בדיוק שמזין את `UnifiedBranchesTable` ב-
    `/dashboard/accounting/mobile`, כדי ששני הצדדים יראו את אותו חוב. חיובי = השותף חייב
    לבעלים, שלילי = הבעלים חייב לו, ויורד ל-0 ברגע שהבעלים מסמן את ההעברה
    (`n_branch_transfers`).
  - אין לשותף בורר חודשים (`?month=` בכתובת לא מזיז לו כלום — תמיד החודש הנוכחי), אין כפתור
    "הצג גם סניפים שנסגרו", ואין טבלה.
  - **הסניפים שלו** נקבעים לפי `user.branchId` **וגם** לפי `Branch.partnerEmail` שמתאים
    למייל שלו, כך ששותף עם כמה סניפים — או כזה שלא הוצמד לו `branchId` — עדיין רואה את שלו.
    סניף שנסגר מוצג לו מסומן "(נסגר)": החשבון הפתוח שלו עדיין שלו.
  - מסלול ה-non-owner **תמיד** מסתיים ב-`return`, גם כשלא נמצא לו אף סניף (אז מוצגת הודעה
    לפנות לבעלים). זהו הגבול עצמו — אין נפילה לגוף העמוד.

  **רווח פר-מחשב** עבר גם הוא: הוא נשאל על פני כל הסניפים יחד ולכן מקומו ב-
  `/dashboard/accounting/mobile` (ראו סעיף ההנה"ח). `ComputerProfitTable` ו-
  `branch-view.tsx`/`owner-overview.tsx` נמחקו.
  **חשוב, ונשמר:** `computersActiveInMonth` יכולה להחזיר `0` (סניף בלי אף מחשב רשום עדיין) -
  `buildComputerProfitTrend` **לא** מחליף את זה ב-1 (זה היה באג שהראה "1 מחשב" לסניף בלי אף
  מחשב אמיתי) - עם 0 מחשבים `profitPerComputer` הוא 0 ו-`isHealthy` תמיד `false`.

- **"בדוק הרשאות השכרות לכל הסניפים"** (`auditRentalPermissionsAction`) — לכל סניף השכרות עם `partnerEmail`:
  אין משתמש → נוצר שותף בסניף עם `rentals` (ועם `assignments`), ונרשם ב-`n_approved_emails` כדי שיוכל להתחבר
  בקוד במייל (אין לו סיסמה). יש משתמש → **לעולם לא דורסים את השיוך הקיים**: בעלים (בכל כובע) מדולג ונספר
  ב-`owners`; כובע קיים באותו סניף מושלם ל-`rentals` (ועובד בו עולה לשותף); אחרת **נוסף שיוך חדש** לסניף.
  השדות הראשיים נכתבים תמיד מחדש מ-`assignments[0]`. (עד 2026-10 הפעולה דרסה את `role`/`branchId` הראשיים —
  בעלים שהמייל שלו הוזן כמייל שותף ירד לשותף, ושותף בשני סניפים "קפץ" ביניהם בכל הרצה.)
- **`/branches`** — ניהול סניפי השכרה + audit הרשאות. טבלה (לא רשימת כרטיסים): סניף/סוג/מיקום/
  **טלפון** (`Branch.phone`, שדה חדש - טלפון ליצירת קשר עם הסניף, נערך ב-`rental-branch-form.tsx`)/
  שותף/**מספר מחשבים**. מספר המחשבים נספר **בזמן אמת** מ-`n_laptops` לפי `branchId`
  (`branches/page.tsx`) - לא מהערכת `computerProfitTrend` - כדי שתמיד יתאים בדיוק למה שבאמת
  רשום ב-`/laptops`. הרשימה כאן (וכל picker/dropdown של סניף בשאר המודול) **מסננת סניפים
  שנמחקו** (`Branch.deleted`).

  **סגירת סניף** (2026-09, owner בלבד, כפתור בדף הסניף — `close-branch-control.tsx` →
  `closeRentalBranchAction` → `closeBranch` ב-`lib/history.ts`): תאריך סגירה עסקי `closedAt`, וכל
  ההוצאות הקבועות **וההוצאות הקבועות המשתנות** של הסניף נעצרות באותו יום, **וכל מחשב/סטיק פעיל
  בסניף יוצא ממנו** (`status: "removed"`, `endedAt` = תאריך הסגירה, `endReason: "branch_closed"`) -
  כך שהסניף הסגור לא מופיע עם מחשבים ב-`/laptops` ובספירות מהחודש שאחרי, וחודש הסגירה וכל מה
  שלפניו נשארים כפי שהיו. סגירה נחסמת כל עוד יש בסניף השכרה פעילה. המעקב נעצר בחודש הסגירה,
  והסניף יוצא מבוררי השכרה חדשה/מחשב חדש ומלוח `/manage`. **לא נמחק כלום**: הסניף נשאר ב-`/branches`
  מסומן "סניף סגור מ-..." (בתחתית הרשימה), ההיסטוריה נשארת, ויתרה פתוחה מול השותף ממשיכה להופיע
  בטבלת ההעברות עד שמסמנים שהועברה. "פתיחה מחדש" (`reopenRentalBranchAction`) מוחקת את התאריך
  ומחזירה למצב פעיל **רק** את המחשבים שהוצאו בסגירה (`endReason`); ההוצאות שנעצרו לא חוזרות לבד. **סניף סגור לא משלם על הוצאות של כלל הסניפים:** מהחודש שאחרי
  הסגירה הוא יוצא מחלוקת הספר המשותף (`shared-rentals`), והסניפים שנשארו מתחלקים בכל הסכום. הוצאה
  קבועה משותפת נחתכת בזמן קריאה לתקופות שבכל אחת מהן קבוצת הסניפים החיים קבועה
  (`loadBranchAccountingRawData`), כך שהחודשים שלפני הסגירה נשארים מחולקים כפי שהיו; הוצאה
  חד-פעמית משותפת מתחלקת בין הסניפים שהיו חיים בחודש שלה. חודש הסגירה עצמו עוד נספר על הסניף.

  **מחיקת סניף = soft-delete, לא מחיקה אמיתית** (`deleteRentalBranchAction`,
  `branches/actions.ts`): קובע `{ deleted: true, deletedAt }` על מסמך ה-`n_branches` במקום
  `.delete()` - כדי שכל ההוצאות/הכנסות/העברות שכבר משוייכות ל-`branchId` שלו (`n_fixed_expenses`,
  `n_var_expenses`, `n_rentals`, `n_branch_transfers`, `n_branch_income`) יישארו ניתנות
  לפתרון-שם ולצפייה בהיסטוריית ההנה"ח (סעיף לעיל) גם אחרי המחיקה - Firestore doc אמיתי לא
  נמחק אף פעם. **כל** שאילתת סניפים פעילה במודול ההשכרות (pickers ליצירת השכרה/לקוח/מחשב/הוצאה,
  רשימת `/branches`, רשימת `/laptops`, טפסי `/branches/[id]`+`/new` וכו') מסננת
  `!b.deleted` - החריג היחיד הוא קטע "היסטוריה מלאה" ב-`/accounting` שמראה גם סניפים שנמחקו
  בכוונה. בטפסי עריכה שיש בהם בחירת סניף לישות קיימת (עריכת מחשב/לקוח) הסניף הנוכחי של הישות
  נשאר ברשימה גם אם נמחק (מתוייג &quot;(נמחק)&quot;) - כדי שלא יקרה שמירה בטעות שמעבירה אותה
  לסניף אחר רק כי הסניף המקורי לא הופיע ברשימה. **הערה:** סניפים שנמחקו *לפני* השינוי הזה
  (בזמן שהמחיקה עוד היתה `.delete()` אמיתי) לא ניתנים לשחזור - השדה `Branch.phone`/`deleted`
  חל רק על מחיקות מכאן ואילך.
- **`/labels`** — הדפסת מדבקות ללקוחות/פריטים + הגדרות לוגו. מחשבים שנמכרו/הוצאו לא מוצעים.
- **`/laptop-costs`** — **"עלויות השקעה בציוד"** (עד 2026-10-15: "עלות להוספה"; owner בלבד, לשונית חדשה 2026-09). ראו "מחזור החיים של מחשב" למטה.
- **`/progress`** — **"מדד סניפים"** (owner בלבד, 2026-10). דשבורד מעקב לכל סניפי ההשכרות הפעילים (לא סגורים/מחוקים), שבעה שלבים לכל סניף:
  1. פתיחת סניף — **אוטומטי**: הסניף לא מסומן `notStarted` ותאריך הפתיחה (`openedAt`/`founded`, אם הוזן) כבר הגיע.
  2. קיבל מחשבים וסימים והכל עובד — ידני.
  3. גרפיקה מוכנה — ידני.
  4. מחשבים וסימים הוזנו לאתר — **אוטומטי**: לפחות מחשב פעיל אחד, ולכל מחשב פעיל עם סטיק (`simNumber`) ולכל סטיק פעיל שאינו צמוד למחשב (`sim`) יש מספר סים.
  5. מפרסמים — ידני.
  6. העסק דופק — ידני.
  7. 150 ₪ נטו למחשב — **אוטומטי**: `isHealthy` של `buildLaptopBranchTracking` (אותו חישוב כמו טבלת המעקב ב-`/accounting/mobile`, יעד `PROFIT_PER_COMPUTER_TARGET`) בחודש הקודם או בחודש הנוכחי.
  למעלה סיכום הרשת: אחוז השלבים שהושלמו מכלל הסניפים × 7, כמה סניפים בשלב 7, משפך "כמה השלימו כל שלב" ופילוח "איפה כל סניף עומד" (השלב הראשון שעוד פתוח). מתחת — כרטיס לכל סניף עם מסלול השלבים; לחיצה על שלב ידני מסמנת/מבטלת (`setBranchStage` ב-`progress/actions.ts`, כותב ל-`n_branch_progress`).

- **`/reports`** — **"דוחות"** (owner בלבד, 2026-11; `app/dashboard/rentals/reports/`, חישוב ב-`lib/rental-reports.ts`).
  דוח ניהולי לכל סניפי ההשכרות או לבחירה (תיבות סימון; **רק `branchType === "rentals"` של שותפים — הסניף הראשי שלי (`isMine`) לא נכלל**, כי החשבון שלו שונה לגמרי;  חדרי מחשבים ומשרד שיתופי
  לא נכנסים, והסטיקים לא נספרים בתפוסה). תקופה: היום · 3 ימים אחרונים · השבוע · חודש (בורר חודש+שנה) · מתחילת
  הפעילות · טווח חופשי; הכל בכתובת (`?p=&m=&from=&to=&b=`), אין קריאה ל-AI ואין שדה/קולקשן חדש ב-Firestore.
  - **תפוסה** = ימי השכרה ÷ ימי זמינות (מחשב שנוסף ועוד לא יצא, לא בתיקון). **שבתות מוחרגות; חגים לא** (אין לוח חגים
    במערכת). מחשב בלי `addedDate` נספר מההשכרה הראשונה שלו.
  - **רווחיות**: `netProfit` (הסניף כולו = שלי + חלק השותף) ו-`myProfit` (שלי אחרי אחוזי שותף/ברוטו), שניהם מ-`computeBranchFinancials`
    (אותו מקור כמו מעקב סניפי הניידים), בלי הורדת מע"מ ובלי רכש. הנה"ח הסניף חודשית, ולכן טווח שאינו חודשים שלמים
    מחולק יחסית לימים ומסומן "משוער" (החודש הנוכחי מחולק בימים שעברו). **רווח למחשב** = רווח ÷ מחשב-חודשים שקולים
    (אותו מכנה של `laptop-branch-tracking.ts`), כך שתקופה ארוכה מתחשבת בכמה מחשבים היו בכל חודש.
  - **מחזור ברוטו**: השכרות ששולמו והוחזרו (לפי תאריך החזרה) + הכנסות ידניות (`n_branch_income`) — לפני הוצאות.
  - **מגמה** (עולה/יורד/יציב + גרף): מול התקופה הקודמת באותו אורך; כשאין תקופה קודמת (למשל "מתחילת הפעילות") — חצי שני מול
    חצי ראשון של הסדרה. הגרף מקובץ לפי יום (עד 14 יום) / שבוע (עד 70) / חודש.
  - **שוכרים ומשך**: לקוחות שונים והשכרות מחשב שהתחילו בתקופה, ממוצע ימים והתפלגות (יום / 2–3 / 4–7 / יותר משבוע);
    השכרה פעילה נספרת עד היום.
  - **בחירת סניפים**: "סמן הכל" / "בטל סימון הכל" (`?b=none`, בלי סניפים בסיכומים ובגרפים).
  - **טבלת פירוט לפי סניף** (`branches-table.tsx`): **תמיד כל סניפי ההשכרות**, לא מושפעת מבחירת הסניפים — רק מהתקופה.
    כמו אקסל: מיון בלחיצה על כותרת (עולה/יורד/ביטול), חיפוש שם, ומינימום לכל עמודה מספרית. הכל בצד הלקוח.
  - **סידור המסך (2026-12)**: למעלה הסינון, אחריו **טבלת הסניפים**, ומתחתיה הגרפים והסיכומים של הסניפים שנבחרו.
  - **יעדי תפוסה** (`lib/rental-targets.ts`): יעד ראשי **55%** לכולם — מתחתיו אדום (בטבלה, בשורת הסיכום ובכרטיס התפוסה).
    **יעד אישי אוטומטי** לכל סניף = התפוסה בחודש הקודם **+ 5 נק׳**, עד 55%; מספר החודשים עד היעד = הפער ÷ 5. סניף בלי חודש
    קודם עם נתונים — אין לו יעד אישי. החודש הנוכחי נספר רק עד היום. הקבועים ניתנים לשינוי בקובץ.
  - **תקציב פרסום**: הוצאה נחשבת פרסום לפי קטגוריה ("שיווק ופרסום"/"פרסום ושיווק") או "פרסום" בתיאור
    (`isAdvertisingExpense`; שדה `advertisingThisMonth` ב-`BranchFinancials`). **שני החודשים הראשונים** של סניף (מהמחשב/השכרה
    הראשונים) — באישור המזכירה, בלי תקרה ("באישור"). **מהחודש השלישי** — עד **100 ₪ למחשב בחודש** (מחשב-חודשים שקולים; 10
    מחשבים = 1,000 ₪); חריגה מסומנת באדום ⚠. ההוצאה מחולקת יחסית לימים, כמו הרווח.
  - **טבלה**: עמודות — סניף, תפוסה, יעד תפוסה לחודש, מחזור, רווח נטו, שלי, נטו למחשב, שלי למחשב, פרסום (תקציב), שוכרים,
    ממוצע ימים. מראה אקסל (רשת, כותרת ועמודה קבועות, שורת סיכום). **לחיצה על שורה** פותחת ניתוח הסניף לפי חודשים בכפתורים:
    תפוסה (עם יעד אישי ומספר חודשים עד היעד) · מחזור · רווח · פרסום · שוכרים ומשך — טבלה חודשית וגרף.
  - **דו"ח חודשי לסניפים** (`branch-month-report.ts`): בתחתית נוסף קטע "מדדי הסניף" — הרווח נטו של השותף מהסניף עד היום
    (`balanceToDate`), אחוז התפוסה בניידים בחודש הדו"ח, והיעד האישי והראשי.
  - לא נכללים: הסניף הראשי (`isMine`), סניפים סגורים/מחוקים. "מתחילת הפעילות" מתחיל במחשב/השכרה הראשונים.

#### מחזור החיים של מחשב — שם, עלות, מכירה, הוצאה (2026-09)

**שם אחיד.** כל מחשב נקרא "מחשב" + מספר, ומחשב גרפיקה מקבל "גרפיקה" בסוף: "מחשב 145", "מחשב 56
גרפיקה". בטופס (`laptop-form.tsx`) מזינים **רק מספר** ומסמנים "מחשב גרפיקה", והשם נגזר בשרת
(`parseLaptopForm` → `laptopDisplayName`, `lib/laptop-names.ts`); `number`/`isGraphics` נשמרים על
המסמך ו-`name` ממשיך להישמר כפי שהיה, כדי ש-`app.html` וכל מסך שקורא `name` לא ישתנו. מספר שכבר
תפוס ע"י מחשב פעיל אחר **באותו סניף** נחסם (`error=duplicate`). למחשבים הקיימים יש כפתור owner
**"האחדת שמות"** ב-`/laptops` (`laptop-rename-tool.tsx`): תצוגה מקדימה של כל שינוי, ורק אז החלה
(`applyLaptopRenameAction`) — המספר הוא רצף הספרות הראשון בשם, "גרפי" בכל מקום בשם מסמן גרפיקה,
והסטיק המקושר מקבל "סטיק N". שם בלי אף ספרה לא משתנה ומוצג לתיקון ידני. הבעלים יכול גם לקבוע
**תאריך הוספה** בטופס (ברירת מחדל: היום), כי הוא קובע את העלות.

**מכירה** (`sellLaptopAction`, כפתור "מכירה" ברשימה — owner **וגם** partner). חלון אחד
(`laptop-exit-modal.tsx`): תאריך, מה נמכר (מחשב / מטען / סטיק / סים / תיק), **כשסומן סים** — שתי
תיבות "העברנו את הסים על שמו" ו"העברנו את נטפרי על שמו", מחיר כולל, שם קונה והערות. נכתבת
רשומת `n_laptop_sales`; המחשב עובר ל-`status: "sold"` (אם "מחשב" לא סומן — נרשמת רק מכירת ציוד
והמחשב נשאר), והסטיק המקושר רק אם סומן סטיק. **המכירה כולה של הבעלים**: היא לא נכנסת להכנסות
של השותף ולא לאחוזים מהברוטו, ומתווספת **במלואה** להתחשבנות החודשית (`settlementNetToOwner`) —
כלומר ב"צריך להעביר" של אותו חודש ובדו"ח החודשי (שורת "מכירות מחשבים החודש"). השותף רואה אותה
בהנה"ח שלו תחת "מכירות מחשבים"; בספר הראשי היא לא מופיעה עד שהבעלים מסמן שההעברה החודשית בוצעה.
מחשב או סטיק שמושכרים כרגע חוסמים את המכירה.

**הוצאה** (`removeLaptopAction`, כפתור "הוצאה" — owner בלבד): "לקחתי מחשבים מהסניף". המחשב
והסטיק שלו עוברים ל-`status: "removed"` עם `endedAt`, והמחשב **לא נמחק**. מאותו יום הוא יוצא
מהרשימות; במעקב הוא נספר עד סוף חודש ההוצאה, ומהחודש שאחריו יש בסניף מחשב אחד פחות
(`laptopActiveInMonth`). העלות שנזקפה עליו נשארת בהשקעה בסניף (החלטת הבעלים).

**"האם להוריד הוצאה חודשית קבועה?"** — נשאלת בסוף שני החלונות. "כן" פותח את ההוצאות הקבועות
הפעילות **של הסניף עצמו** (לא של הספר המשותף), ולכל אחת: **להפסיק** (`endDate` = תאריך היציאה —
החודש הזה הוא האחרון שנספר) או **להוריד ממנה סכום** (650 ₪ על עשרה סימים → 585 ₪) — עדכון מחיר
מהחודש **שאחרי** היציאה, כדי שחודש היציאה ייספר במלואו בדיוק כמו בהפסקה (`applyExpenseChanges`).

**"מחשבים שיצאו מהסניף"** — טבלה מקופלת בתחתית `/laptops`: מה קרה, מתי, ופרטי המכירה (מחיר,
מה נמכר, סים/נטפרי). לבעלים: "החזרה לפעיל" (`reactivateLaptopAction`, תיקון טעות) ו"מחיקת
המכירה" (`deleteLaptopSaleAction`). **כל רשימה פעילה מסננת** לפי `isLaptopActive`: לוח
`/manage`, בוררי הפריט בהשכרה חדשה ובעריכת השכרה, המדבקות, ספירת המחשבים ב-`/branches`;
`createRentalAction`/`updateRentalItemAction` חוסמים גם בשרת.

**עלויות השקעה בציוד** (לשעבר "עלות להוספה"; `/laptop-costs`, `n_laptop_cost_rates`, `lib/laptop-costs.ts`). שני כרטיסים —
**מחשב רגיל** ו**מחשב גרפיקה** — וכל אחד מורכב מסעיפים (מחשב, מטען, תיק מחשב, סטיק, סים — ניתן
לשנות), כמו עלות ההקמה של חדר מחשבים; הסה"כ תמיד מחושב מהסעיפים. **"עדכון מחיר"** פותח גרסה
חדשה מתאריך: מחשב שנוסף לפני התאריך ממשיך לעלות את המחיר הישן. **כל מחשב — גם אלה שכבר היו
רשומים — נזקף אוטומטית** כשורת הוצאה בחודש שנוסף (`laptopCostExpenseLines` ב-
`lib/branch-accounting-data.ts`): הבעלים שילם והחוב כולו עליו, ולכן היא נכנסת ל"ההוצאות שלי"
ו"ששילמתי בפועל" ב-`/rentals/accounting` (עם שורת "מתוכן מחשבים"), **ולא** נוגעת בשותף (0 בחלקו,
0 בהתחשבנות), **לא** בספר הראשי (היא מחושבת בזמן קריאה ולא נכתבת לשום קולקשן הוצאות) ו**לא**
ברווח התפעולי של המעקב (היא רכש). מחשב ותיק בלי `addedDate` נזקף לחודש הפתיחה של הסניף, ואחריו
לחודש ההשכרה הראשונה שלו; מחשב בלי אף אחד מהם מוצג באזהרה עם כפתור לקבוע לו תאריך
(`stampMissingAddedDatesAction`) — **לא** נופלים ל"היום", כי תאריך שזז כל יום היה מזיז את השורה
לחודש הנוכחי מחדש בכל חודש. מחשבים שנקנו בעבר ונרשמו ידנית כהוצאה בסניף ייספרו פעמיים — את
השורות הידניות צריך למחוק.

#### מחשב בתיקון, סיכום ציוד וציוד שלא הושכר (2026-10, אפיון שדרוג v2 סעיף 5 + פריטים 12/16/46)

**תקופות תיקון** (`n_laptop_repairs`, `LaptopRepair`, `lib/laptop-repairs.ts`). לא כל דיווח תקלה
הוא תיקון — רק הפעולה המפורשת **"הוצאת מחשב לתיקון"** פותחת תקופה. הכניסה: כפתור **"עוד"** בשורת
המחשב ב-`/laptops` (`laptop-repair-modal.tsx`) — תאריך יציאה (לא בעתיד), הערה, ובנוסף שדות רשות
של פריט 12: מעבדה, איש קשר, תיאור טיפול. **"חזר מתיקון"** באותו חלון ממלא `to` (לא לפני `from`,
לא בעתיד) + `closedAt`/`closedBy`; תיאור טיפול שלא הוזן ביציאה אפשר להוסיף בחזרה. כל תקופה היא
מסמך נפרד ונשמרת — באותו חלון מוצגת היסטוריית התקופות הקודמות. אין תאריך חזרה צפוי, התראות או
עלות תיקון (פריטים 13/14 נדחו). הרשאות (`openLaptopRepairAction`/`closeLaptopRepairAction`
ב-`laptops/actions.ts`): כמו מכירה — בעלים ושותף (`scope.isManager`) של הסניף (`scope.allows`);
עובד רואה את ההיסטוריה בלבד. `n_laptops` לא משתנה — "בתיקון" נגזר מקיום תקופה בלי `to`.

- **מחשב מושכר לא נשלח לתיקון**: אם יש לו השכרה פעילה, החלון מציג אזהרה והפעולה נדחית גם בשרת
  ("יש להחזיר את ההשכרה, או להחליף לשוכר מחשב אחר, ורק אז להוציא לתיקון"). תיקון לעולם לא מסיים
  השכרה ולא משחרר מחשב מושכר. הפתיחה רצה בטרנזקציה (מחשב פעיל, אין השכרה פעילה, אין תקופה פתוחה).
- **חסימת השכרה חדשה**: `createRentalAction` מפנה ל-`/new?error=in-repair` כשלמחשב יש תקופה
  פתוחה; `updateRentalItemAction` חוסם החלפת פריט של השכרה פעילה **אל** מחשב בתיקון. בטופס
  `/new` המחשב מופיע "— בתיקון" ולא ניתן לבחירה (`repairLaptopIds`). הסטיק המשויך **לא** נחסם —
  סטיק של מחשב בתיקון עדיין ניתן להשכרה נפרדת.
- **תצוגה**: בלוח `/manage` מחשב בתיקון (ולא מושכר) מקבל ריבוע **ענבר** "בתיקון" + מספר הימים;
  ב-`/laptops` תג "בתיקון · N ימים" ליד השם ומסנן **"בתיקון (N)"** (מופיע רק כשיש מחשבים בתיקון).
  ספירת ימים: הפרש קלנדרי בין `from` להיום/`to` (יצא ב-10, היום 15 → 5 ימים; ביום היציאה "מהיום").

**סיכום ציוד** (פריט 16, `EquipmentSummary` ב-`laptops/equipment-overview.tsx`,
`equipmentSummaryByBranch` ב-`lib/equipment-overview.ts`) — שורה מתקפלת בראש `/laptops`: לכל סניף
מחשבים (רגילים / גרפיקה), סטיקים משויכים, סטיקים עצמאיים, ובתיקון. **סטיק שמשויך למחשב פעיל לא
מוסיף מחשב** — הוא בעמודה משלו; סטיק שהמחשב שלו יצא נספר כעצמאי. ציוד פעיל בלבד. מחשב בתיקון נספר
גם בעמודת הסוג שלו. תצוגה בלבד — לא משפיע על ספירת המחשבים לרווח.

**ציוד שלא הושכר זמן רב** (פריט 46, `IdleEquipmentList`, `idleEquipment`) — אזור מתקפל (סגור)
בתחתית `/laptops`, מתוך `n_rentals` (קריאה בלבד, `select` של שדות התאריך/סטטוס בלבד). מחשבים
פעילים וסטיקים עצמאיים שאינם מושכרים כרגע. ממוין: קודם מה שאין לו אף השכרה (לפי תאריך הוספה),
ואחר כך לפי סיום ההשכרה האחרונה (`returnDate` ← `endDate` ← `startDate`), הישן קודם. מבחין בין
**"לא הושכר מאז שנוסף"** (יש `addedDate` והוא לא מוקדם מההשכרה המוקדמת ביותר ברשומות) לבין **"אין
השכרה ברשומות — ייתכן שההיסטוריה חלקית"** (אין `addedDate`, או שנוסף לפני תחילת הרשומות). לא מסמן
תקלה, לא מעביר ולא משנה מחיר.

**מחשבים שקולים / אחוז ניצול** (`lib/equivalent-computers.ts`, **לא מחובר לשום מסך או חישוב**).
עזר טהור לשלב הבא, עד שתתקבל ההחלטה העסקית על מכנה הרווחיות: `equivalentComputersInMonth` = Σ לכל
מחשב (ימי זכאות וזמינות בחודש) ÷ ימי החודש; `utilizationInMonth` (פריט 45) = ימי השכרה ÷ ימי
זמינות. גבולות יום — כל התקופות חצי-פתוחות `[התחלה, סוף)`: נספר מיום `addedDate`; יום `endedAt` לא
נספר; יום `from` של תיקון לא זמין ויום `to` כבר זמין; תיקון פתוח — עד סוף החודש; ימים חופפים נספרים
פעם אחת; מכנה 0 → `null` ("לא ניתן לחשב"). דוגמה: 9 מחשבים חודש מלא + אחד מ-16/09 = 9.5. **שימו
לב:** זה שונה בכוונה מ-`laptopActiveInMonth` (חודש היציאה נספר כולו), שהוא שעדיין קובע את הרווח
למחשב ב-`laptop-branch-tracking.ts` — ולא שונה.
- **API `/api/rentals/charge`** — חיוב כרטיס דרך Nedarim Plus (`DebitCard.aspx`)
  לפי `gatewayToken`/`cardExpiry` שמורים על הלקוח; מוגן בהרשאת `charging` בצד
  שרת, ומזהה המוסד (`Mosad`) נפתר דינמית דרך `resolveNedarimCreds(branchId,
  client.collectionRouteId)` — קודם לפי המסלול שנשמר על הלקוח (העסק שהטוקן שלו
  שייך אליו בפועל), ורק אם אין ערך כזה (לקוחות ישנים) נופל חזרה לפתרון לפי סניף
  כמו קודם. לא hardcoded.
- **API `/api/rentals/clients/export|template`** — ייצוא/תבנית אקסל של לקוחות.

**מסך המחירון נמחק (2026-09).** `/dashboard/rentals/pricing` והלשונית "מחירון" הוסרו לבקשת
הבעלים. **השדה `n_branches.rentalPricing` נשאר** (`BranchRentalPricing`: `laptop` = יום/שבוע/חודש
× עם-סטיק/בלי-סטיק, `stick` = יום ראשון/יום שני/כל יום נוסף + שבוע/חודש) וכך גם כל מנוע
התמחור — מחיקתו הייתה משאירה כל סניף בלי מחיר ברירת מחדל ושוברת את חישוב ההשכרות. מה שנמחק
הוא **המסך לעריכת ברירת המחדל**, לא הנתון: **כל מחיר על מחשב/סטיק בודד הוא חריגה אופציונלית** —
שדה ריק (0) ממשיך לרשת את מחיר הסניף דרך `effectiveLaptopRates()` / `effectiveStickRates()`,
שמופעלות בכל מקום שמציג או מחשב מחיר (סגירת השכרה, השכרה חדשה, `createRentalAction`, מלאי
המחשבים). מכאן ואילך מחירים נקבעים פר-מחשב במסך "מחשבים".

תמחור השכרה: `lib/rental-pricing.ts` — **מנוע אחד לכל המערכת ולכל הסניפים**, גם למחשבים
ניידים וגם לסטיקים. הפונקציה המרכזית היא `calcQuote(startDate, endDate, rates)`, ומעליה
`calcRentalQuote` (מחשב, לפי `laptopRatesFor` שבוחר מחירון "עם סטיק"/"בלי סטיק") ו-
`calcStickQuote` (סטיק: `day1`/`day2`/`day3plus` + `weekPrice`/`monthPrice`). מדרגות היום
הראשון/השני חלות רק בתחילת ההשכרה — ימים שנשארים אחרי חודש/שבוע מחויבים במחיר היומי השוטף,
ותמיד נבחר השילוב הזול ביותר ללקוח.
המודל: (1) סופרים **חודשים קלנדריים שלמים** מתאריך ההתחלה — 12/07 → 12/08 = חודש
אחד (עם הצמדה לסוף חודש: 31/01 + חודש = 28/02); (2) יתרת הימים נספרת כ**ימי חיוב**
כששישי ושבת יחד = יום אחד (שבת לא נספרת בנפרד, ולכן שבוע = 6 ימי חיוב); (3) יתרת
הימים מתומחרת בשילוב הזול ביותר של שבועות/ימים ולעולם לא יותר ממחיר חודש שלם.
דוגמה: 12/07 → 15/08 עם חודש=550 ויום=50 → `חודש × 550 + 2 ימים × 50 = 650 ₪`
(13/08 ו-14/08 נספרים, 15/08 שבת נבלעת ביום שישי). **אין חישוב פרו-רטה** — כל
מחיר עובר `roundPrice()` ונשמר כשקל שלם (גם `calcPrice` בפתיחת השכרה, `finalPrice`
בסגירה/עריכה, וסכום הקבלה ב-`issueCashReceiptAction`). `calcRentalQuote()` מחזיר
גם `periodLabel` ו-`breakdown` להצגת פירוט החישוב למשתמש, ומסך סגירת ההשכרה
(`active-rental-row.tsx`) מציג אותם לצד כפתור "תיקון המחיר ידנית" שמאפשר לדרוס את
המחיר (עם שדה סיבה חובה, נשמר ב-`priceOverrideReason`).

### משרד שיתופי (`/dashboard/coworking`) — perm: coworking

**שתי לשוניות** (`coworking-tabs.tsx`): **סניפים ועמדות** · **הנה"ח**. הליבה ב-
`apps/web/lib/coworking.ts`.

> **למה שתיים ולא חמש.** היו כאן "לקוחות ותשלומים", "סניפים", "עמדות", "הוצאות" ו"הנה"ח" —
> וארבע מהן תיארו את אותו דבר מזוויות שונות: לקוח *הוא* מי שיושב בעמדה, תשלום *הוא* שכר
> הדירה של העמדה, וההוצאות היו אותם סכומים שההנה"ח כבר סיכמה. במשרד עם ארבע עמדות בסניף
> אחד יש בדיוק שתי שאלות — מי יושב בכל עמדה ומי שילם, וכמה יצא מול כמה נכנס — ולכן שני
> מסכים. `/coworking/new`, `/coworking/stations`, `/coworking/branches` (רשימה)
> ו-`/coworking/expenses` נמחקו; `/coworking/branches/new` ו-`/branches/[id]` נשארו כטפסים
> בלבד, שהמסך המאוחד מקשר אליהם.

**סניפים ועמדות (`/`)** — מסך אחד בשלוש שכבות:

1. **שורה עליונה אחת** — **ארבע המשבצות בימין, קוביית הסניף בשמאל**:
   - **ארבע משבצות ממוספרות 1–4** — קטנות בכוונה, כל אחת אומרת דבר אחד: **מושכרת** או
     **פנויה**, ולמושכרת גם אם שולם החודש. **ארבע עמדות פיזיות, ולכן אין "הוספת עמדה"**:
     מספר העמדה הוא הזהות, ומסמך `n_cw_stations` נוצר מעצמו (`resolveStationId`) בפעם
     הראשונה שמשכירים אותה.
   - **קוביית הסניף** (`branch-tile.tsx`) — שם הסניף, **תאריך הקמה** ו**עלות הקמה** בלבד;
     לחיצה על עלות ההקמה פותחת את חלון הפירוט (`SetupCostCard`, אותו רכיב של חדרי מחשבים).
     לבעלים שני אייקונים לעריכת הסניף ולהוספת סניף, ועם יותר מסניף אחד בורר (`?branchId=`)
     שקיים כדי שסניף שני לא ישבור את המסך — לא כדי לנהל רשת.

   > **למה קובייה ולא כרטיס.** הסניף היה שורה על כל רוחב המסך ובה שש עובדות שכמעט אף פעם
   > לא משתנות, והוא דחף את העמדות — הדבר היחיד שמסתכלים עליו כל יום — מתחת לקפל.

2. **שורה אחת לכל עמדה** (`StationRow`), כמו שורת טבלה: למעלה `עמדה N` + תגית מושכרת/פנויה
   ו**"עריכת פרטים"** בקצה השמאלי, ומתחת **שוכר · תאריך התחלה · מחיר חודשי**, מצב התשלום
   של החודש (סימון "שולם" במקום), ושדה **תאריך סיום** + **סיום השכרה** בקצה השמאלי.
   **תאריך הסיום לא מוצג כעובדה** — ברגע שנרשם, ההשכרה יורדת להיסטוריה והעמדה מתפנה, ולכן
   בשורה של עמדה מושכרת הוא תמיד ריק.
3. **הטפסים ירדו לחלונות** — `RentStationButton` (השכרת עמדה פנויה) ו-`RentalEditButton`
   (`updateStationRentalAction`: שם, טלפון, תאריך התחלה ומחיר חודשי — בלי לגעת בתשלומים
   ובלי תאריך סיום, שנשאר אירוע ולא תיקון). עמדה היא שורה שקוראים; השכרה היא פעולה שעושים
   פעם אחת, וחמישה שדות פרושים בכל עמדה פנויה מתחו שורה אחת לגובה של ארבע.

ההשכרה עצמה היא רשומת `n_cw_clients` רגילה (`rentStationAction`), כך שכל חישובי המנוי
הקיימים — `billableMonths`, `unpaidMonths`, `clientStatus` — ממשיכים לעבוד בלי שינוי.

**היסטוריית ההשכרות** יושבת בתחתית אותו מסך (`rental-history.tsx`) כ**טבלה מעוצבת שנפתחת
ונסגרת** (`<details>` חיצוני, סגור כברירת מחדל, עם מונה "N השכרות · M פעילות" ותגית כמה
מהן עם חוב), ומציגה את **כל** ההשכרות — פעילות והיסטוריות באותה רשימה, החדשה למעלה — עם
עמודות עמדה · שוכר · סטטוס · תקופה · לחיוב · שולם · חוב. כל שורה נפתחת ל**לוח החודשים המלא** של אותה השכרה (`rentalMonths`/`rentalTotals`),
שבו אפשר לסמן תשלום או לבטל סימון **גם לחודש שעבר מזמן**, ולבעלים גם **למחוק את ההשכרה**
(`deleteRentalAction` — מחיקה אמיתית ולא רכה, כי התשלומים יושבים בתוך המסמך ולא נשארות
שורות יתומות; האישור מונה כמה תשלומים יימחקו, כי הם הכנסה שנספרה בהנה"ח הראשית והמחיקה
גורעת משם כסף). בלי המסך הזה שוכר שנרשם לו
תאריך סיום פשוט נעלם, יחד עם השאלה אם נשאר חייב — והשאלה הזו לא מסתיימת עם השכירות.
חודש שיש בו תשלום אך אינו בטווח החיוב מוצג גם הוא, כי הסתרת כסף שנרשם גרועה מהצגת שורה
חריגה.

> **יום התשלום = יום תחילת השכירות.** `payDay` נגזר מ-`startDate` ברישום ההשכרה, ולכן בכל 1
> בחודש נפתח חודש חדש לגבייה מעצמו. כפתור **"סמן כשולם"** (`markStationPaidAction`) רושם
> את התשלום עם **`countsToMain: true` תמיד** — הבעלים ביקש שסימון "שולם" יהיה גם הרישום
> בהנה"ח הראשית, ולכן אין כאן שאלה נוספת. אותה תמונה מופיעה גם בדף הבית (`/dashboard`)
> ככרטיס "תשלומי משרד שיתופי", עם קישור חזרה למסך.

**השכרות ללא סניף פעיל ("יתומות").** כל מסכי המודול מסננים לפי הסניף הנבחר, אבל כרטיס
התשלומים שבדף הבית וגם `loadMainLedger` קוראים את **כל** `n_cw_clients` בלי סינון. לכן
השכרה שה-`branchId` שלה מצביע על סניף מחוק, על סניף מסוג אחר או על מסמך שלא קיים (בדרך
כלל שריד מ-`app.html` הישן) ייצרה **התראת תשלום בדף הבית בלי שום מסך שמאחוריה** — רואים
שמישהו חייב, ואי אפשר למצוא אותו בשום מקום. הטיפול:

- `CoworkingClientStatus.orphan` מסומן ב-`loadCoworkingData` לפי רשימת הסניפים החיים,
  ו-`orphanReason` מסביר **למה** (אין `branchId` · הסניף לא קיים · הסניף נמחק · הסניף
  אינו משרד שיתופי).
- מסך **סניפים ועמדות** מציג סעיף **"השכרות ללא סניף פעיל"** (`OrphanRentals`) — גם כשאין
  אף סניף משרד שיתופי, מצב שבו כל שאר המסך ריק. הסעיף הוא `RentalHistory` בגוון אזהרה,
  כלומר לוח החודשים המלא זמין בו כרגיל, ולכל שורה נוסף טופס **שיוך לסניף ולעמדה**
  (`assignRentalToBranchAction`, בעלים בלבד — מעדכן `branchId`/`stationId`/`stationNumber`
  ואפשר להשלים בו מחיר חודשי; התשלומים שנרשמו לא משתנים). מחיקה זמינה כרגיל דרך
  `deleteRentalAction`.
- **דף הבית** מסמן שורה יתומה בתגית "ללא סניף פעיל" ומסביר בשורה אחת למה היא לא מופיעה
  בעמדות, כך שההתראה מפנה למקום שבו מטפלים בה במקום להיראות כתקלה.
- **הנה"ח המודול** סופרת את תשלומי ההשכרות היתומות ב"קיבלתי עד היום" (לבעלים בלבד, עם
  הערה כמה מתוך הסכום הגיע מהן), כי הכסף הזה כבר נספר בהנה"ח הראשית והשמטתו כאן יצרה
  פער בין שני המסכים.

> **"פעילה" היא הגדרה אחת** (`isActiveOn`): אין תאריך סיום, **או** שתאריך הסיום עוד לא
> הגיע. קודם מסך העמדות שאל כך ודף הבית שאל רק "אין תאריך סיום", ולכן השכרה עם סיום עתידי
> הופיעה כמושכרת במסך אבל נעלמה מהתראת התשלומים — למרות שהחודש הזה עדיין נגבה.

**הנה"ח (`/accounting`)** — המאזן **וגם ניהול ההוצאות**, בסדר הזה:

1. **שורה אחת בשני חצאים** — בימין שלושת המספרים (שילמתי · קיבלתי · מאזן, מ-
   `buildCoworkingLedger` שמקבל גם את הסניפים בשביל עלות ההקמה שלהם), ובשמאל **"ממה
   מורכבות ההוצאות"**. שתי שאלות שקוראים יחד ("כמה?" ו"ממה?"), ולכן באותו גובה ולא אחת
   מתחת לשנייה — שלוש משבצות לבדן על כל הרוחב היו טופס ריק ברובו.
2. **גרף המאזן החודשי** (`MonthlyFlowChart` — **אותו רכיב שמשרת את חדרי מחשבים**, מ-
   `components/accounting/`), מוזן מ-`buildCoworkingMonthlyFlow`: הוצאות מול הכנסות
   חודש-חודש, עם בורר טווח (6/12/24) וניווט אחורה וקדימה. הוצאה קבועה נזקפת לכל חודש
   שהייתה פעילה בו, הוצאה משתנה לחודש שלה, ותשלום שוכר ל-`payment.month` — לא ליום שבו
   נרשם, כי שוכר שמשלים שלושה חודשים ביום אחד לא הרוויח את כולם באותו חודש.
   **עלות ההקמה לא נכנסת לגרף** (כמו בחדרי מחשבים): היא נקודה אחת בזמן שהייתה משטחת את
   כל שאר העמודים. היא נספרת ב"שילמתי עד היום" שמעליו.
3. **רשימות ההוצאות** — **הוצאות קבועות** (`n_fixed_expenses`), **הוצאות משתנות**
   (`n_var_expenses`) וכרטיס ה**הוצאות הקבועות המשתנות** (`showCreateForm={false}`).
   **הצגה בלבד** (עם סיום/חידוש/מחיקה); ההזנה עברה כולה לכפתור.

**ההזנה: כפתור אחד** (`AddCoworkingExpenseButton`, בראש המסך בצד שמאל) שפותח חלון ובו
שלושת סוגי ההוצאה כצ'יפים — **קבועה** · **קבועה משתנה** · **חד-פעמית** — בדיוק כמו
"הוספת הוצאה" בהנה"ח הראשית, ולאותן Server Actions בדיוק
(`createCoworkingFixedExpenseAction` · `createRecurringVariableExpenseAction("coworking")` ·
`createCoworkingVariableExpenseAction`). שלושת הטפסים היו פרושים על המסך אחד מתחת לשני
ותפסו יחד יותר מקום מהמאזן עצמו. לכל הוצאה `countsToMain`.

> **הוצאות הקמה כבר לא נרשמות כשורות הוצאה.** הן שדה על הסניף (`setupCost`/`setupItems`
> בטופס הסניף), ששם הן באמת תכונה של הסניף ולא אירוע חודשי. שורות ישנות בקטגוריה
> `SETUP_CATEGORY` (`"הקמה"`) **נשארות בדאטה וממשיכות להיספר** כ-`setupFromExpenses`, כדי
> ששום סכום קיים לא ייעלם; פשוט אין יותר מסך שמזין חדשות.

### הנהלת חשבונות (`/dashboard/accounting`) — perm: accounting, owner בלבד

**הכלל היחיד: `countsToMain`.**

לכל שקל בעסק יש שתי שאלות נפרדות, ועד היום הן היו מעורבבות:

1. **על מי הוא נופל בסניף** — `paidBy` / `owedBy` / `ownerPct`. זה חשבון מול שותף.
2. **האם הוא נכנס לספר הראשי** — `countsToMain`. זה חשבון של העסק מול עצמו.

השאלה השנייה נגזרה קודם מהראשונה, וכל מסך גזר אותה אחרת — מכאן מודל התנועות, ספר התזרים,
המראות (`linkedAhExpenseId`), המזכר ההוני ומסך "בדיקת שלמות" שניסה להסביר בדיעבד למה שני
מספרים לא הסתדרו. עכשיו זה שדה בוליאני על כל שורת הוצאה/הכנסה, מישהו מסמן אותו, והספר הראשי
הוא הסכום של המסומנים. אין נוסחה, אין העתק, ואין מה שיכול לסטות.

`undefined` נחשב `false` **בכוונה**: כל הדאטה ההיסטורי נכנס למצב "לא מתחשבן בראשי", כדי שאף
סכום ישן לא יופיע פתאום בשורה התחתונה בלי שמישהו אמר שהוא שייך. את הדגל מסמנים בטופס שבו
ההוצאה נרשמת. העזרים ב-`apps/web/lib/counts-to-main.ts`; הצ'קבוקס האחיד ב-
`apps/web/components/counts-to-main-field.tsx` — אותה קוביה בכל טופס בעסק.

**מבנה המודול (`accounting-tabs.tsx`) — שני מסכים:**

| מסך | השאלה שהוא עונה עליה |
|---|---|
| `/dashboard/accounting` ("ראשי") | כמה הוצאנו, כמה הכנסנו, מה המאזן — ומה מרכיב אותם. **כל ההזנה וכל הטבלאות של ההנה"ח נמצאות כאן** |
| `/mobile` ("ניידים") | כמה כל מחשב מרוויח לי פר סניף ופר חודש (מימין), וכמה כל סניף צריך להעביר החודש (משמאל) |

בנוסף `/routes` (הגדרות גבייה וקבלות) נשאר כקישור צדדי — מודול ההשכרות והפקת הקבלות תלויים בו.

**`/extra-expenses` ("הוצאות נוספות") נמחק (2026-09).** כל מה שהוא החזיק — רכישות חד-פעמיות,
הוצאות קבועות של העסק, הוצאות קבועות משתנות וסיכום הרכישות החוזרות — נמצא היום ב"ראשי"
עצמו: ארבע מתוך שש הטבלאות שבסרגל שלו, ושניים משלושת הסוגים בחלון "הוספת הוצאה". גם פעולות
הניהול עברו איתו: הפסקה/חידוש, מחיקה, ו-`RecurringHistoryPanel` המלא (שיושב מקופל מתחת
לטבלת "עדכון קבוע משתנה"). לשונית שנייה לאותו דאטה היא רק עוד מקום שצריך לזכור להיכנס
אליו. הכתובת נשארה בחיים כ-`redirect` ל-`/dashboard/accounting`, כדי שסימנייה ישנה לא
תיפול ל-404.

**מה נמחק בבנייה מחדש (2026-09):** `overview`, `bottom-line`, `entries`, `assets`, `purchases`,
`recurring-purchases` (רכישה חוזרת היא סימון על ההוצאה, לא מודול — ראו למטה),
`inventory`, `sales`, `policies`, `review`, `integrity`, `branches`, וכן הליבות
`lib/accounting-overview.ts`, `lib/business-ledger.ts`, `lib/integrity.ts`,
`lib/accounting-entries*.ts`, `lib/accounting-categories.ts`, `lib/branch-opening-proposals.ts`.
כולן ניסו לענות על שאלה אחת — האם הסכום הזה שייך לספר הראשי — וכל אחת ענתה עליה אחרת.
**הדאטה לא נמחק**: כל הקולקשנים נשארו, ו-`countsToMain` נערך בטופס שבו ההוצאה נרשמת.

**`legacy` ("עדכון רטרואקטיבי") הוסר (2026-09):** הוא נבנה כמסך חד-פעמי להחליט על דאטה
שנרשם לפני שהדגל היה קיים, וההחלטה הזו כבר התקבלה. מסך עם "סמן הכל" / "הסר הכל" על מאות
שורות היסטוריות הוא, אחרי שסיים את תפקידו, רק דרך להזיז סכומים בספר הראשי בטעות. שינוי
הדגל על שורה קיימת נעשה מכאן והלאה בטופס שלה.

#### `/dashboard/accounting` — הספר הראשי

שלושה מספרים בראש (הוצאנו עד היום · הכנסנו עד היום · מאזן, ולצידם אותם שלושה לחודש הנוכחי),
מתחתיהם **שני כפתורי הזנה**, ומתחתם **סרגל טבלאות שסגור כברירת מחדל**. הכל מ-
`apps/web/lib/main-ledger.ts` ומהקולקשנים שמסך "הוצאות נוספות" קרא לפני שנמחק
(`ledger-workspace.tsx`).

**שני כפתורים במקום טופס פרוש (2026-09):** הספר הראשי הוא מסך שמסתכלים בו, והטופס הוא פעולה
שעושים ומסיימים — טופס פרוש תמיד גזל את המקום ממה שבאמת רוצים לראות. נשארו שני כפתורים,
וכל אחד פותח חלון (`modal.tsx`) עם בדיוק אותם שדות ואותן Server Actions שהיו בטופס:

| כפתור | מה נפתח | לאן זה נכתב |
|---|---|---|
| **הוספת הכנסה** (`add-income-button.tsx`) | בחירת סוג — אשראי / מזומן / ניידים / מכירה — ואז השדות של אותו סוג בלבד | `n_ah_income` (`createIncomeAction`) |
| **עריכת הכנסה / הוצאה** (`edit-entry-buttons.tsx`) | כפתור עריכה בשורה, באותם שדות של טופס ההוספה על הערכים השמורים. הכנסה: תאריך, סכום, תיאור, וסניף/"למי נמכר"/"יצא מסמך" לפי הסוג — **הסוג עצמו לא משתנה** (קובע תחום וקבלות; מוחקים ומוסיפים מחדש) ושדות הקבלה לא נגעים. הוצאה: כל שדות הטופס. מחיקה ועריכה זמינות בטבלת "הכנסות" (שורות `n_ah_income`), בטבלת "הוצאות" (שורות מקור "הוצאות נוספות" בלבד; שאר המקורות נערכים במסך הסניף שלהם) ובטבלת הרכישות | `n_ah_income` (`updateIncomeAction`), `n_ah_expenses` (`updateExtraExpenseAction`) |
| **הוספת הוצאה** (`add-expense-button.tsx`) | בחירת סוג — **הוצאה קבועה** / **קבועה משתנה** / **הוצאה-רכישה** — ואז השדות המלאים של אותו סוג | `n_ah_fixed_expenses` / `n_recurring_var_expenses` (scope `main`) / `n_ah_expenses` |

שלוש אפשרויות ההוצאה הן אותה שאלה בשלוש תשובות — האם ההוצאה חוזרת, והאם הסכום ידוע — ולכן
הן שלושה צ'יפים בחלון אחד ולא שלושה מסכים. עד כה כדי לרשום הוצאה קבועה היה צריך לעזוב את
הספר הראשי ולעבור ל-`/extra-expenses`; המסך ההוא כבר לא קיים.

**סרגל הטבלאות** (`ledger-workspace.tsx`) יושב מתחת לכפתורים ונראה כמו סרגל הניווט שמעליו,
אבל הוא בורר תצוגה ולא ניווט: **ברירת המחדל היא מסך נקי**, לחיצה פותחת טבלה אחת, לחיצה
חוזרת או "סגירה" מחזירה למסך הנקי. שש הטבלאות של ההנה"ח לא נקראות יחד אף פעם, ולכן הן לא
מוצגות יחד:

| כפתור | הטבלה | המקור |
|---|---|---|
| הכנסות | כל שורות ההכנסה של הספר, עם הפקת מסמך ומחיקה | `MainLedger.income` |
| הוצאות | כל שורות ההוצאה שסומנו `countsToMain` | `MainLedger.expenses` |
| רכישות והוצאות ח"פ | הרכישות החד-פעמיות של העסק עצמו + עריכה ומחיקה (`purchases-table.tsx`, `edit-entry-buttons.tsx`, `updateExtraExpenseAction`) | `n_ah_expenses` |
| רכישות חוזרות | כמה באמת הולך על כל מוצר, בכל העסק (`recurring-purchases-table.tsx`) | `loadRecurringPurchaseIndex` |
| הוצאות קבועות | ההוצאות הקבועות של העסק + צבירה, הפסקה ומחיקה (`fixed-expenses-table.tsx`) | `n_ah_fixed_expenses` |
| עדכון קבוע משתנה | הזנת הסכום החודשי לכל ההוצאות הקבועות המשתנות **מכל המודולים**, + הפסקה/חידוש/מחיקה והיסטוריה מלאה (`recurring-update-table.tsx`) | `n_recurring_var_expenses`, כל ה-scopes |

**טבלת "עדכון קבוע משתנה"** היא הסיבה העיקרית שהסרגל קיים: זו הפעולה החוזרת היחידה שההנה"ח
דורשת (ב-1 לחודש — כמה היה החשמל), והיא הייתה מפוזרת על ארבעה מסכים, ולכן נעשתה חלקית.
למעלה בורר חודש אחד (ברירת המחדל: **החודש שנסגר**; החודש הרץ ברשימה בכל זאת, למי שיודע את
הסכום מראש), ובכל שורה שדה + כפתור שכותב ישירות דרך `setRecurringMonthAmountAction` למודול
שההוצאה שייכת לו. בסוף כל שורה יושבות גם **הפסקה/חידוש ומחיקה** (`recurring-row-controls.tsx`
— אותן Server Actions, בגרסת לקוח כי הן בתוך טבלה אינטראקטיבית), ומתחת לטבלה מקופלים
פאנלי `RecurringHistoryPanel` המלאים: מילוי שנה שלמה, תיקון חודש ישן, שינוי תדירות ועריכת
פרטי ההוצאה. הפאנלים הם Server Components ולכן נבנים ב-`page.tsx` ונמסרים לטבלה כ-`ReactNode`.

**כל הטבלאות חולקות קומפוננטה אחת** — `accounting/data-table.tsx`. היא מחזיקה את החיפוש
החופשי, בוררי הסינון (כל עמודה שסומנה `filterable` מייצרת תפריט מהערכים שלה), טווח התאריכים,
הסידור בלחיצה על כותרת, והעימוד (50 שורות כברירת מחדל; 25 / 50 / 100 / 250). כל טבלה מגדירה
רק את העמודות שלה, וכל עמודה מגדירה שתי פונקציות: `value` (מה שממיינים ומסננים לפיו) ו-
`render` (מה שרואים) — ההפרדה הזו היא מה שמאפשר לעמודה להציג תג או כפתור ועדיין להיות
ממוינת. הסכום שמוצג כשיש סינון פעיל הוא של **השורות המסוננות**, לא של העמוד, והסכום שבכותרת
הוא תמיד המלא. הכל רץ בצד הלקוח על שורות שנטענו ממילא — ולכן מעבר עמוד או פתיחת טבלה לא
עולים קריאה נוספת ל-Firestore.

`ledger-table.tsx` נשארה הקומפוננטה של ההכנסות/ההוצאות אבל מחזיקה מעכשיו רק את הגדרת
העמודות (תאריך · תיאור · סוג/קטגוריה · מקור · סכום, ובהכנסות עמודה שישית לפעולות). פעולות
ההכנסה (סימון/הפקת מסמך, מחיקה) מוצגות כאייקונים — `IssueReceiptButton` ו-`DeleteEntryButton`
מקבלים `compact`; בשאר המסכים הם נשארים עם הטקסט.

**מה נספר כהוצאה** (רק כש-`countsToMain === true`):

| מקור | איך נספר |
|---|---|
| `n_fixed_expenses` | נצבר חודש-חודש מהחודש של `startDate` ועד היום/`endDate` (`fixedExpenseAccrued`) |
| `n_var_expenses` | הסכום, פעם אחת |
| `n_multi_branch_expenses` | הסכום המלא, פעם אחת (לא מתחלק — הספר הראשי הוא ספר אחד) |
| `n_recurring_var_expenses` | העלות החודשית אחרי פריסה (`monthlyAllocation`): הוצאה חודשית נספרת במלואה בחודש שלה; תשלום רב-חודשי פרוס מתחלק שווה בשווה על חודשי המחזור שהוא משלם עליהם, וחודש שטרם הגיע לא נספר עדיין |
| `n_ah_expenses` | רכישות והוצאות חד-פעמיות של העסק עצמו |
| `n_ah_fixed_expenses` | הוצאה קבועה של העסק עצמו — **שורה לכל חודש** שההוצאה הייתה פעילה בו, בסכום החודשי (`mainFixedExpenseMonths`). לא שורה אחת מצטברת: שכירות המשרד היא הוצאה של אוקטובר בדיוק כמו של ספטמבר, ובלי שורה לכל חודש היא הייתה נעלמת מ"כמה הוצאנו החודש" בכל חודש חוץ מהראשון |
| `n_branches.setupCost` | עלות ההקמה של הסניף — שורה אחת לסניף, נתלית בחודש `openedAt`/`founded` שלו. **לא** נשלטת ב-`countsToMain` אלא ב-`setupCountsToMain`, שדלוק כברירת מחדל (ראו החריג בסעיף מודל הנתונים). סניף מחוק לא נספר |

**מה נספר כהכנסה**: כל `n_ah_income` (ארבעת הסוגים למטה), ותשלומי משרד שיתופי שסומנו.
`n_branch_income` **לעולם לא** — הוא אינדיקציה פר-סניף, לא כסף אמיתי.

שורת `cash` נספרת כאן, **וגם מוצגת** בדשבורד המעקב של חדר המחשבים שממנו נמשכה
(`/computer-rooms-accounting/[id]`, ראו סעיף 8). זו קריאה בכיוון אחד ולא כתיבה כפולה: הספר
הראשי נשאר המקום היחיד שבו השקל הזה נספר, ומוחקים אותו רק כאן.

**הוספת הכנסה — ארבעה סוגים**, ו-`type` הוא מה שקובע איזה שדה נוסף חובה:

| סוג | `type` | מה עוד נדרש |
|---|---|---|
| אשראי | `credit` | תאריך וסכום בלבד |
| מזומן | `cash` | `branchId` של סניף חדר מחשבים — מאיזו קופה נמשך |
| ניידים | `laptops` | `branchId` של סניף ניידים + סימון/הפקת קבלה |
| מכירת מחשבים | `sale` | `soldTo` (רשות) — למי נמכר |

**הפקת מסמך על הכנסת ניידים** (`receipt-actions.ts` → `lib/ezcount.ts`): המערכת מקימה את
הלקוח ב-EZcount לפי השם והמייל, מפיקה **חשבונית מס קבלה** (סוג 320) ושולחת אותה במייל באותה
קריאה; מספר המסמך וקישור ה-PDF נשמרים על שורת ההכנסה (`receiptDocNumber` / `receiptPdfUrl`).
במודל אפשר לבחור "קבלה בלבד" (סוג 400) למקרה שכבר קיימת חשבונית נפרדת.

**המערכת לא מפיקה מסמך על עסקת אשראי. אף פעם.** זה אילוץ עסקי, לא העדפה: הסליקה עוברת דרך
נדרים פלוס, ושם מוגדר שכל עסקה מפיקה חשבונית מס קבלה **בעצמה**. מסמך שני על אותו תשלום הוא
כפילות מול רשות המסים, וזה כבר קרה.

הכלל מנוסח כך: **מסמך מופק רק על כסף שלא נסלק** — מזומן שנמשך מקופה, והעברות (מסניף ניידים
או בנקאית). הוא נאכף בארבע נקודות, ולא רק ב-UI, כי כפתור מוסתר הוא לא אכיפה:

| היכן | מה נחסם |
|---|---|
| `EzcountReceiptParams.paymentType` | הטיפוס מקבל `1` (מזומן) או `4` (העברה) בלבד — אשראי (3) הוסר |
| `createEzcountReceipt` | בדיקת ריצה שמסרבת ל-`payment_type` 3 גם אם הגיע ב-cast |
| `issueIncomeReceiptAction` | מסרב לשורת `n_ah_income` מסוג `credit` |
| `issueCashReceiptAction` | מסרב להשכרה שנגבתה ב-`nedarim`/`route` |

בספר הראשי כפתור ההפקה מוצג רק על סוגי ההכנסה `laptops` (העברה מסניף) ו-`cash` (משיכה
מקופה). שורת `credit` לא מקבלת כפתור כלל.

**ההפקה ידנית בלבד, ולעולם לא אוטומטית.** לכן:

- שלושת מקומות הקריאה ל-`createEzcountReceipt` הם לחיצת כפתור מפורשת על שורה ספציפית.
- `/api/rentals/charge` (החיוב דרך נדרים) **לא מפיק שום מסמך**. `receiptPdfLink`/`receiptError`
  שעוברים ב-`handleChargeSuccess` מגיעים ריקים תמיד, בכוונה.
- `chargeViaRoute` (`lib/collection-charge.ts`) כותב רשומת `n_receipts` עם
  `status: "simulated"` — רישום פנימי, לא מסמך.
- לצד כפתור ההפקה יש תיבת סימון **"יצא מסמך"** שרק מסמנת ולא מפיקה דבר. זו האפשרות הנכונה
  לרוב התשלומים כאן, שנסלקו דרך נדרים.

**מה נדרש להגדיר** תחת `/routes`: מסלול גבייה עם `receiptsProvider = "ezcount"`,
`receiptsApiKey` = ה-API key של החשבון, ו-`receiptsCompanyId` = ה-developer email שלו. מסלול
המשוייך לסניף גובר על מסלול גלובלי; עמודת "קבלות" בטבלת המסלולים מראה אם ההגדרה שלמה.
ה-`developer_email` הוא פשוט **כתובת המייל שאיתה נכנסים לחשבון EZcount** — אין שדה בשם הזה
במסך ה-API שלהם, כך הם קוראים לה ב-API בלבד.

#### `/mobile` — ניידים (מעקב + העברות)

מסך אחד, שני חצאים: **מימין** מעקב הרווח פר מחשב, **משמאל** ההעברות של החודש. עד 2026-09
אלה היו שתי לשוניות (`/laptop-branches` ו-`/transfers`), והן אוחדו כי הן אותה שאלה משתי
זוויות — "הסניף הזה מרוויח לי מספיק?" ו"כמה הוא חייב לי בסוף החודש?" — ומעבר בין לשוניות
כדי להצליב ביניהן הבטיח שמסתכלים רק על אחת. **שתי הכתובות הישנות נשארו כ-`redirect`** לכאן,
עם הפרמטר שביקשו, כדי שסימנייה או קישור במייל לא ייפלו ל-404.

במסך שני צירי זמן נפרדים, בכוונה: `?end=` הוא סוף חלון 12 החודשים של המעקב, ו-`?month=` הוא
חודש ההעברות. החלון הוא השוואה על פני שנה וההעברה היא פעולה על חודש אחד; כפייה של אותו ערך
על שניהם הייתה מקצרת את אחד מהם בלי סיבה. כל ניווט בצד אחד שומר את הפרמטר של הצד השני.

##### הצד הימני — מעקב סניפים ניידים

טבלה אחת: חודשים לרוחב (חלון של 12, עם ניווט אחורה/קדימה), סניפים לאורך. בכל תא הרווח
**התפעולי** שלי מהסניף באותו חודש מחולק במספר המחשבים שהיו בו באותו חודש — מחשב שנוסף באמצע
נספר רק מהחודש שנוסף בו (`computersActiveInMonth` לפי `addedDate`). ירוק = עומד ביעד
**מ-2026-10-15 המכנה הוא "מחשבים שקולים"** (החלטת יוני): לכל מחשב — ימי הזכאות והזמינות שלו בחודש ÷ ימי
החודש (`lib/equivalent-computers.ts`): מחשב שנוסף באמצע החודש נספר כחלק, יום היציאה (מכירה/הוצאה) לא נספר,
וימי תיקון (`n_laptop_repairs`) יוצאים מהמכנה; מכנה 0 = "לא ניתן לחשב". הממוצע בטבלה **משוקלל**: Σ רווח ÷ Σ
מחשבים שקולים. לפני כן כל מחשב שהיה בסניף ולו יום בחודש נספר שלם, והממוצע היה ממוצע של ממוצעים.
`PROFIT_PER_COMPUTER_TARGET` = **150 ₪ נטו, בלי מע"מ** (מ-2026-10-15, החלטת יוני; עד אז הרווח הוצג כולל מע"מ מול 177). הרווח התפעולי
מחולק ב-1.18 **פעם אחת, בסוף** (`exVat` ב-`lib/branch-accounting.ts`) — לא מכל שורה — ולכן אין כפל ניכוי, והסיווג
ירוק/אדום זהה בדיוק לקודם; רק המספרים המוצגים (למחשב ו"כולל") ירדו לנטו. רישומי הכסף לא השתנו. **תא ריק = הסניף לא היה קיים** — לא אפס; ההבחנה
הזו היא כל התועלת של המסך. הליבה: `apps/web/lib/laptop-branch-tracking.ts`.

**שתי תצוגות (2026-09):** "רווח למחשב" (המדד מול היעד) ו**"רווח כולל מהסניף"** — כמה הרווחתי
מהסניף באותו חודש בשקלים, עם שורת סה"כ לכל חודש. אותם נתונים, שתי שאלות.

**המונה הוא `ownerOperatingProfitThisMonth`, לא `ownerNetProfitThisMonth`.** רכש — קניית מחשבים
וציוד — הוא השקעה בסניף, לא עלות תפעול שלו, וחודש שנקנו בו שני מחשבים היה נראה כאן כמו חודש הפסד
בסניף שתפקד בדיוק כרגיל. **מה נחשב רכש (תוקן 2026-09):** עלות הוספת מחשב (`capital`), והוצאה
**חד-פעמית** שהבעלים שילם והחוב כולה עליו — בסניף של שותף תמיד, ובסניף שלי רק כשסווגה "ציוד
ותחזוקה". **הוצאה קבועה נספרת תמיד.**

> **הבדיקה של 2026-09 מצאה שלוש טעויות, ותוקנו:** (1) הכלל הקודם ("כל שורה שהבעלים שילם והחוב
> כולה עליו") הוציא בסניף **שלי** את **כל** ההוצאות — שם כל שורה היא כזו — ולכן אינטרנט, שכירות
> וסינון לא ירדו מהרווח והמעקב הראה רווח מנופח; (2) הוצאה **קבועה** שהבעלים נושא לבד גם בסניף של
> שותף (אינטרנט שעליי) היא עלות תפעול חודשית ונעלמה מהמדד; (3) מספר המחשבים נספר רק לפי
> `addedDate`, ולכן מחשב שנמחק נעלם גם מהעבר, ומחשב שיצא המשיך לחלק את הרווח לנצח — עכשיו
> `laptopActiveInMonth` סופר מחודש ההוספה ועד חודש היציאה (`endedAt`). מכירת מחשב לא נכנסת לרווח
> התפעולי (היא לא השכרה) ומסומנת בתא "+מכירה". השאלה "כמה
באמת יצא לי מהכיס" נשאלת ב-`/dashboard/rentals/accounting` (עמודת "ששילמתי בפועל"), ולכן
`ownerNetProfitThisMonth` נשאר מה שהוא ולא שונה.

`computerProfitTrend` (רצועת 12 חודשים פר-סניף) ו-`buildComputerProfitTrend` **נמחקו**:
הם חישבו את אותה שאלה בכלל אחר — הרכש נספר בתוך הרווח — והשארתם הייתה מייצרת מספר שני
לאותה שאלה.

מתחת לטבלה: **אחוזים מהברוטו של הסניף** (`lib/revenue-shares.ts`). קדם לזה חישוב אנונימי
בשם "חלק המזכירה" (`SECRETARY_PCT`/`computeSecretaryShare`) שרץ על כל הסניפים שלי, על כל
החודשים מאז ומעולם, בלי שם ובלי זיכרון של מה כבר הועבר — הוא **נמחק**. במקומו הסדר מפורש:
אדם בשם, סניף אחד, **תאריך התחלה**, וחוב שמצטבר בצד ההעברות שבאותו מסך עד שמסמנים שהועבר.
הכרטיס (`branch-share-card.tsx`) מציג **שורה לכל חודש** מתאריך ההתחלה: ברוטו הסניף, מה שמגיע
(האחוז), וסימון "הועבר?" (`PayoutMarkCell` — אותה רשומה ב-`n_partner_payouts` כמו בטבלת האחוזים
שבצד ההעברות, כך שסימון באחד מופיע בשני), ובראשו הצטבר / הועבר / נותר להעביר. החודש הנוכחי
מסומן "חודש פתוח". (עד 2026-10 הכרטיס הציג מספר אחד — של חודש סוף חלון המעקב, כלומר החודש
הנוכחי שעוד לא נגמר — וזה נראה כמו סכום שגוי.) הסכום עצמו כבר מנוכה מהרווח שבטבלה למעלה.
הסדר שהוגדר ולא נתפס על אף סניף מקבל כאן אזהרה צהובה — אחרת הוא שקט ולא מנכה כלום.

**הרווח-פר-מחשב בטבלה הוא אחרי האחוזים האלה**, כי `ownerOperatingProfitThisMonth` כבר
מנוכה בהם.

##### הצד השמאלי — העברות חודשיות

במסך עצמו יושבת **הטבלה המצומצמת** (`compact-transfers-table.tsx`): סניף, יתרה (מה שנגרר
מחודשים קודמים), צריך להעביר (השורה התחתונה, כולל היתרה) והועבר. זו ההחלטה היומית. מעליה
בורר החודש וכפתורי הדו"ח (תצוגה מקדימה, מייל בדיקה, שליחה לכל הסניפים), ולצדם **"טבלה
רחבה"** — כפתור שפותח בחלון את `UnifiedBranchesTable` המלאה, על כל עמודותיה. הפיצול הוא לפי
מה עושים ומה מבררים: ההוצאות, ההכנסות והקבלות של אותו חודש הם ההסבר מאחורי הסכום, והם לא
צריכים לתפוס חצי מסך כל יום.

שתי הטבלאות קוראות את אותן שורות מ-`apps/web/lib/branch-transfer-rows.ts`
(`buildBranchTransferRows` / `sumBranchTransferRows`), ולכן לא ייתכן מצב שהמצומצמת והרחבה
מראות שני סכומים לאותו סניף.

`UnifiedBranchesTable` (עברה לכאן מ-`/dashboard/rentals/accounting`, יחד עם
`transfer-mark-cell`, `receipt-checkbox`, `report-buttons`, `report-actions`, `branch-actions`)
— יתרה מחודש קודם, הוצאות, הכנסות, צריך להעביר, כולל חודש קודם, הועבר, הוצאנו קבלה.

שני שינויים מהותיים:

1. **הסניפים שלי לא מוצגים.** מסוננים ב-`isMine === false`; סניף שאני הבעלים היחיד שלו לא
   מעביר לי כלום. שורה כזו הייתה מוסיפה סכום שאף אחד לא אמור לשלם. שמות הסניפים שהושמטו
   מוצגים כהערה מתחת לטבלה.
2. **אחוזים שאני צריך להעביר, מצטברים** (`apps/web/lib/partner-payouts.ts`,
   `n_partner_payouts`). החוב לכל מי שיש לו אחוז מהברוטו מחושב כהפרש בין מה שהצטבר לזכותו
   לבין מה שנרשם ששולם, על פני כל החודשים — ולכן חודש שלא סומן ממשיך להופיע ביתרה עד
   שיסומן. מזהה המסמך דטרמיניסטי (`payoutDocId`), כך שסימון הוא upsert ולא יכול ליצור שתי
   רשומות לאותו חודש; `paidAmount` של 0 **מוחק** את הרשומה, כי "לא העברתי" הוא היעדר רשומה.
   שני סוגי הסדרים נכנסים לאותה טבלה (ראו `lib/revenue-shares.ts`):
   - **פר-מחשב** — מוגדר על המחשב עצמו (`Laptop.hasPartner` / `partnerName` / `partnerPct`,
     ברירת מחדל 15%), **בלי תאריך התחלה**: נספר מהיום הראשון שהמחשב הושכר.
     שותפות שסומנה **בלי שם** היא חוב בלי נושה: הסכום ממשיך לרדת מהרווח, אבל הכרטיס
     שלה בטבלה צהוב, עולה לראש הרשימה ומפנה לעריכת המחשב (`RevenueShareLine.unnamed`).
     גם ברשימת המחשבים היא מסומנת "חסר שם" ולא מוצגת כאחוז תקין.
   - **פר-סניף** — מוגדר בקוד ב-`BRANCH_REVENUE_SHARES`: אדם, אחוז, סניף ו-`startDate`.
     התאריך נחתך **פר-השכרה ולא פר-חודש**, כך שחודש ההתחלה מתחלק ולא נלקח במלואו.
     הקובע הוא **היום שבו ההשכרה התחילה** (`Rental.startDate`, `DatedAmount.startedAt`):
     השכרה שיצאה לפני תאריך ההתחלה לא נכנסת להסדר גם אם הוחזרה ושולמה אחריו; ההשכרה
     עדיין נזקפת לחודש שבו הוחזרה. השכרה על מחשב שותפות (15%) נכנסת **גם** ל-30% — בכוונה.
     חל על **כל** הכנסות הסניף (השכרות שנגבו + שורות `n_branch_income`), ולא על מחשב
     מסוים. **אין תנאי `isMine`**: ההסדר מוגדר במפורש על סניף, והוא חוב שלי מול אדם
     שלישי — הוא יורד מהרווח שלי ולא נוגע בהתחשבנות מול השותף בסניף. שני מצבי כשל
     מסומנים במסך במקום להישאר שקטים: הסדר שלא נתפס על אף סניף (אזהרה צהובה),
     והסדר שנתפס על יותר מסניף אחד ולכן נגבה פעמיים (`ambiguousRevenueShares`,
     אזהרה אדומה). **שני ההסדרים מצטברים**: מחשב שיש עליו אחוז פרטי, בסניף שיש
     עליו אחוז כולל, נושא את שניהם.

**"שלח לסניפים נבחרים"** (2026-09, `select-send-modal.tsx` → `sendSelectedReportsAction`): טבלה עם
תיבת סימון בכל שורה, **כמה כל סניף צריך להעביר החודש** (צריך להעביר פחות מה שכבר סומן כהועבר),
לאיזו כתובת יישלח והאם כבר נשלח החודש. "סמן את כל מי שצריך להעביר לפחות X ₪" מסמן רק את מי שחייב
סכום משמעותי. מסומנים מראש: מי שיש לו מייל, חייב ועוד לא קיבל. כאן **לא** מדלגים על מי שכבר קיבל —
הבחירה מפורשת, ולכן היא גם הדרך לשלוח שוב. `sendMonthlyReports` קיבל `branchIds` אופציונלי.

**למה "שלח לכל הסניפים" לא עבד:** הקוד תקין; מה שחסר הוא ההגדרה בפריסה (`RESEND_API_KEY`, דומיין
מאומת ב-Resend ו-`REPORT_FROM_EMAIL`). בלי דומיין מאומת Resend שולח רק לכתובת שאיתה נרשמו, וכל
שליחה לשותף נכשלת. המדריך המלא להגדרה, לגורם טכני: `docs/מדריך-טכני-מייל-לסניפים.md`.

**הדו"ח החודשי במייל** (`lib/branch-report-send.ts`) נשלח **רק בלחיצת כפתור של הבעלים**
במסך "ניידים" (2026-10). עד אז הוא נשלח אוטומטית ב-1 לחודש ב-09:00 (cron ב-`apps/web/vercel.json`),
לפני שהנתונים של החודש שנסגר נסגרו בפועל, והמייל לשותפים יצא עם טעויות. לכן:
- ה-cron הזה הוסר מ-`vercel.json`, ו-`/api/rentals/monthly-reports` מחזיר 410 ולא שולח כלום. (ה-cron היחיד שם
  היום הוא תזכורת הכנסות חדרי המחשבים, ראו בסעיף חדרי המחשבים.)
- **הדו"ח הוא תמיד על חודש שנסגר** (`reportMonthFor` = החודש הקודם). כשבבורר של ההעברות נבחר החודש
  הנוכחי, הכפתורים "שלח לכל הסניפים — <חודש>" / "שלח לסניפים נבחרים — <חודש>" עובדים על החודש הקודם,
  ולכן ההוצאות של החודש הנוכחי (קבועות נזקפות מה-1 לחודש) לא נכנסות לדו"ח. חודש עבר שנבחר במפורש
  נשאר כמו שהוא (שליחה חוזרת). `sendMonthlyReports` עצמו מסרב לחודש שלא נגמר (`reportMonthError`).
- **תזכורת בדף הבית** (בעלים בלבד, `loadPendingReportReminder`): מה-1 לחודש ועד שהדו"ח של החודש
  הקודם נשלח לכל הסניפים שיש להם מייל — "עליך לשלוח את הדו"ח החודשי של <חודש>", עם קישור למסך.
- **העברה של החודש הקודם מוצגת בדו"ח במפורש** (`BranchMonthReport.previousTransfer`): "חוב <חודש>
  לפני העברה", "העברה שהתקבלה על <חודש>", ואז "יתרה מחודש קודם" — כדי שהשותף (והבעלים) יראו שהכסף
  שהועבר נספר. העברה נספרת בחודש **שעליו היא נרשמה** בבורר, לא בחודש שבו הכסף הגיע.
- ברירת המחדל של התצוגה המקדימה היא גם החודש הקודם.

מדלג על חודש שכבר נשלח (`reportSentAt`) ב"שלח לכל הסניפים".
**סניף שלי לא מקבל מייל ואין לו הוראות העברה** — הסינון `isMine === false` חל גם על השליחה
וגם על התצוגה המקדימה.

#### ההוצאות של העסק עצמו — שלושה סוגים

ההוצאות שאינן של אף סניף. **שלושה** סוגים, והם שלוש תשובות לאותן שתי שאלות: האם ההוצאה
חוזרת כל חודש, והאם הסכום שלה ידוע מראש. עד 2026-09 הם ישבו במסך נפרד (`/extra-expenses`);
היום שלושתם נרשמים בחלון "הוספת הוצאה" של הספר הראשי ומוצגים בסרגל הטבלאות שלו.

1. **הוצאות קבועות משתנות** (`n_recurring_var_expenses`, `scope: "main"`) — משכורת מזכירה,
   מע"מ, חשמל. חוזרת, והסכום משתנה: המערכת מבקשת סכום לכל חודש שנסגר.
2. **הוצאות קבועות** (`n_ah_fixed_expenses`) — שכירות משרד, רואה חשבון, מנוי תוכנה. חוזרת,
   והסכום ידוע: שורה אחת עם סכום חודשי + תאריך התחלה, והיא נצברת לבד מחודש ההתחלה והלאה.
   כרטיס `main-fixed-expenses-card.tsx` עם טופס הוספה (שם · סכום חודשי · תאריך התחלה ·
   קטגוריה · תחום · `countsToMain`, שנפתח **מסומן** כי זו הוצאה של העסק) בחלון "הוספת
   הוצאה", וטבלת `fixed-expenses-table.tsx` עם הצבירה עד היום וסטטוס פעילה/הופסקה.
   **"הפסקה" ולא מחיקה**: `endDate`
   משאיר בספר את החודשים שההוצאה כן הייתה פעילה בהם, ומחיקה (שמוציאה אותה למפרע מכל
   החודשים) היא לטעות הקלדה בלבד. שינוי סכום = להפסיק את הקיימת ולפתוח חדשה, בדיוק כמו
   בהוצאה קבועה של סניף. פעולות: `createMainFixedExpenseAction` /
   `endMainFixedExpenseAction` / `deleteMainFixedExpenseAction` (`accounting/actions.ts`,
   owner בלבד).
3. **רכישות והוצאות חד-פעמיות** (`n_ah_expenses`, `countsToMain: true` כברירת מחדל).
   `linkedBranchIds` הוא **תיעוד בלבד**: קניתי משטח מחשבים, ההוצאה כולה שלי, ואני רק רוצה
   לזכור לאילו סניפים הם הלכו — בלי שייפתח מולם התחשבנות.

הוצאה קבועה של העסק נרשמה עד כה כרכישה חד-פעמית בכל חודש מחדש (שורה חדשה לתמיד, ואי אפשר
לראות אותה כשורה אחת) או כקבועה משתנה שמבקשת סכום כל חודש למרות שהסכום ידוע — בדיוק הפער
שהחלק השני סוגר.

#### "עדכון מחיר" של הוצאה קבועה — בכל האתר (2026-09)

שכירות ששולמה עד היום 2,000 ₪ ומהחודש 2,300 ₪. ליד כל הוצאה קבועה פעילה — בהשכרות, בחדרי מחשבים,
במשרד השיתופי ובהוצאות הקבועות של העסק בספר הראשי — יש כפתור **"עדכון מחיר"**
(`components/expenses/price-update-control.tsx`): בוחרים מאיזה חודש ומה הסכום החודשי החדש.

השרת (`reviseFixedExpenseAmount`, `lib/fixed-expense-revision.ts`) **לא עורך** את הסכום: הוא סוגר
את השורה ביום האחרון של החודש שלפני, ופותח עותק שלה עם הסכום החדש מהחודש שנבחר
(`revisedFromId` מצביע על הקודמת). כל שאר השדות — סניף, קטגוריה, מי שילם, על מי החוב, חלוקה
משותפת, `countsToMain` — עוברים כפי שהם. חודש שנבחר שהוא חודש ההתחלה של השורה (אין עבר לשמור)
מעדכן במקום. עריכה ישירה של הסכום בחלון "עריכה" עדיין קיימת — לתיקון טעות הקלדה, שם אכן רוצים
לשנות גם את העבר. כל מודול קורא לפעולה משלו (`reviseFixedExpenseAmountAction` בהשכרות ובחדרי
מחשבים, `reviseCoworkingFixedExpenseAction`, `reviseMainFixedExpenseAction`) — ההרשאה נבדקת שם.
אותה פונקציה משמשת את "להוריד ממנה סכום" בחלון מכירה/הוצאה של מחשב.

#### הוצאות קבועות משתנות — הקטגוריה השלישית

`n_recurring_var_expenses` · `apps/web/lib/recurring-expenses.ts` ·
`apps/web/components/recurring-expenses/`.

חשמל הוא הוצאה **קבועה** — הוא חוזר כל חודש ורוצים לראות אותו כשורה אחת לאורך שנה. הוא גם
**משתנה** — הסכום אחר בכל חודש. שתי המערכות הקיימות לא ידעו להחזיק את שני הדברים יחד:
`n_fixed_expenses` הניחה סכום אחד לתמיד, ו-`n_var_expenses` הניחה אירוע חד-פעמי בלי המשך.

כאן זו שורה אחת (`name`, `scope`, `branchId?`, `startDate`, `frequency`, `spread`,
`countsToMain`) עם מערך `amounts` של `{month, amount, updatedAt}`. **חודש בלי סכום הוא לא
אפס — הוא "עוד לא עודכן"**, וזה מה שהתזכורת מחפשת (`missingMonths` / `buildReminders`):
"לא שילמתי חשמל" ו"לא רשמתי כמה שילמתי" הן שתי אמירות שונות לחלוטין. הכרטיס מציג טבלה של
חודשים ובכל תא חסר טופס קטן לעדכון במקום, ובראשו התראה על מה שחסר. `scope` קובע היכן
הכרטיס מופיע: `computers` בעמוד הסניף, `coworking` במסך ההוצאות של המשרד השיתופי,
`main` בטבלת "עדכון קבוע משתנה" של הספר הראשי (שמציגה למעשה את **כל** ה-scopes יחד).

**תדירות (`frequency`)** — `monthly` (ברירת המחדל, וגם מה שכל רשומה שנוצרה לפני השדה מקבלת),
`bimonthly`, `quarterly`, `yearly`. המחזור נמדד מחודש ה-`startDate`, ו-`dueMonths` מחזיר רק
את חודשי החיוב: ארנונה דו-חודשית שהתחילה ב-01/2025 נדרשת ב-01, 03, 05. התראה על חודש שאין בו
מה לשלם היא רעש, ורעש מלמד להתעלם מההתראות — ולכן התדירות היא שדה ולא הערה.

**שינוי תדירות באמצע הדרך (`frequencyChanges`, 2026-09)** — חשמל שהיה דו-חודשי ועבר לחודשי
הוא **אותה הוצאה**, ופתיחת שורה שנייה בשבילו שוברת בדיוק את הסיכום שבשבילו המודול קיים.
לכן `frequency` היא התדירות מ-`startDate`, ו-`frequencyChanges: {from, frequency}[]` הוא
קו-זמן של שינויים ממנה. `frequencySegments()` מפרק את חיי ההוצאה לתקופות, **והמחזור נמדד
מחדש בתחילת כל תקופה**: דו-חודשי מ-01/2026 נדרש ב-01, 03, 05, ומהרגע שהוא חודשי ב-06/2026
הוא נדרש ב-06, 07, 08. `dueMonths` רץ על התקופות, `frequencyOf()` מחזירה את התדירות
**הנוכחית** (לתצוגה) ו-`baseFrequency()` את ההתחלתית (זו שטופס ההגדרות עורך). שדה חסר =
תדירות אחת לכל החיים, בדיוק כמו קודם. ב-`monthlyAllocationDetailed` הפריסה נלקחת מהמחזור
של **חודש התשלום עצמו**, כדי ששינוי תדירות לא ישכתב למפרע את עלות העבר. הניהול ב-
`RecurringHistoryPanel` → "תדירות לאורך הזמן": רשימת התקופות, הוספת שינוי וביטולו.

**הפסקה במקום מחיקה (2026-09)** — לכל הוצאה קבועה משתנה יש בכרטיס **"הפסקה"** (עם תאריך)
ו**"חידוש"** (`RecurringStopControl`, `endRecurringVariableExpenseAction` /
`resumeRecurringVariableExpenseAction`), במקום שהדרך היחידה לסגור הוצאה שנגמרה תהיה מחיקה —
שמוציאה אותה מכל החודשים למפרע ומוחקת גם את מה ששולם. אותו פער נסגר גם בהוצאות הקבועות של
**המשרד השיתופי**, שהיו עד כה מחיקה בלבד: `endCoworkingFixedExpenseAction` /
`resumeCoworkingFixedExpenseAction` ו"סיום"/"חידוש" ברשימה (בחדרי מחשבים ובהשכרות "סיום"
כבר היה קיים). מחיקה נשארת למה שנרשם בטעות.

**פריסה (`spread`)** — ביטוח שנתי של 12,000 ₪ ששולם בינואר הוא 12,000 ₪ במזומן בינואר אבל
1,000 ₪ עלות בכל חודש. בלי פריסה ינואר נראה חודש אסון ושאר השנה נראית זולה מכפי שהיא, ואי
אפשר להשוות חודש לחודש. `monthlyAllocation` מחזיר לכל חודש כמה מההוצאה נופל עליו, וזה מה
שנכנס להנה"ח הראשית; `totalToDate` נשאר מה ששולם בפועל. שני המספרים אמיתיים ולכן שניהם
נשמרים. `spread: false` מחזיר את הכל לחודש התשלום. במחזור חודשי אין לשדה משמעות — ולכן
**התנהגות כל הרשומות הקיימות לא משתנה**.

**עריכת היסטוריה** (`RecurringHistoryPanel`) — הטבלה בכרטיס מציגה חלון של החודשים האחרונים,
וזה נכון לעבודה השוטפת ושגוי לגמרי כשרושמים במערכת הוצאה שקיימת כבר שנה: החודשים החסרים לא
נמצאים על המסך, אז ההתראה מתלוננת על מה שאי אפשר לתקן. הפאנל שמתחת לטבלה פותח את **כל**
החודשים מיום ההתחלה — כל אחד עם הסכום שלו לעריכה ולא רק החסרים, כי טעות הקלדה מלפני חצי שנה
היא אותו צורך — וכולל **מילוי מהיר** של טווח חודשים בסכום אחד (`fillRecurringHistoryAction`;
כותב רק לחודשי חיוב, ולא דורס חודש קיים אלא אם ביקשו) וניקוי חודש בודד
(`clearRecurringMonthAction`). באותו פאנל נערכות גם הגדרות ההוצאה עצמה, ובהן התדירות
והפריסה — כדי שאפשר יהיה להגדיר אותן גם על שורה שנוצרה לפני שהשדות היו קיימים.

**התזכורת בדף הבית** (`HomeRecurringReminders`, `/dashboard`) — ההתראה חיה גם בעמוד שנפתח
ממילא בכל בוקר, ולא רק בתוך מסך ההוצאות של הסניף: תזכורת שצריך לזכור להיכנס אליה אינה
תזכורת. הכרטיס מציג את כל ההוצאות שחסר להן חודש, עם שדה סכום במקום (מוצע: האחרון שנרשם)
כדי שהעדכון יקרה בלי לעזוב את הדף, וקישור למסך המלא. הכפתור נקרא **"עדכון סכום"** (עד 2026-10-15:
"שולם — עדכן") — הוא רק רושם את סכום החודש ואין מאחוריו מעקב תשלום. הסינון זהה ל-`requireAccess` שבפעולות:
בעלים רואה הכל, עובד סניף רואה רק את הסניף שלו, וכל scope מותנה בהרשאת המודול שלו — כדי
שלא יוצג טופס שכל שליחה שלו תיפול על "אין הרשאה".


#### רכישות חוזרות — סימון על ההוצאה, לא מודול

`n_expense_types` · `apps/web/lib/recurring-purchases.ts` ·
`apps/web/components/recurring-purchases/` (`expense-type-field.tsx`,
`recurring-purchase-badge.tsx`, `recurring-purchases-summary.tsx`).

נייר למדפסת, שקיות אשפה, פחיות. כל קנייה כזו היא באמת הוצאה חד-פעמית — קונים כשנגמר,
בסכום אחר ובתאריך לא צפוי — ולכן היא נשארת שורה רגילה בדיוק במקום שבו נרשמה:
`n_var_expenses` (סניף), `n_multi_branch_expenses` (כמה סניפים) או `n_ah_expenses`
(העסק עצמו). הכסף נספר בהנה"ח בחודש שבו יצא, ו**שום דבר כאן לא מזיז שקל ולא נוגע
ב-`main-ledger`**.

מה שחסר היה לא מקום אחר לרשום בו, אלא **הידיעה ששתי השורות האלה הן אותו מוצר**: שלוש
קניות נייר של 300 ₪ מפוזרות על השנה נראות כלום כל אחת לחוד, וביחד הן 900 ₪ שראוי לדעת
עליהם. `expenseTypeId` על ההוצאה הוא החוט שמחבר אותן.

**אין לזה מסך משלו (2026-09).** הלשונית `/dashboard/accounting/recurring-purchases`
נמחקה: מודול נפרד הוא מקום שצריך לזכור להיכנס אליו כדי לראות מה שאפשר להראות בדיוק במקום
שבו רושמים. מה שיש במקומו:

| איפה | מה |
|---|---|
| **טופס ההוצאה** (`ExpenseTypeField`) | "רכישה חוזרת (לא חובה)" בכל טופס הוצאה שוטפת בעסק: חדרי מחשבים, השכרות, משרד שיתופי, הוצאה על כמה סניפים, ו**"הוצאות נוספות" בהנה"ח הראשית** (`n_ah_expenses`, שלא היה מסומן עד כה). זה הרגע היחיד שבו באמת יודעים את התשובה |
| **תג על השורה** (`RecurringPurchaseBadge`) | כל הוצאה מסומנת אומרת ליד עצמה מה המוצר וכמה הלך עליו השנה **בכל העסק**. זה החיבור, ושם הוא נראה |
| **בלוק מתקפל בתחתית מסך ההוצאות** (`RecurringPurchasesSummary`) | הסוגים שמופיעים במסך הנוכחי: כמה קניות השנה, סה"כ, חלוקה ל-12 (להשוואה מול הוצאה קבועה — מספר של דוח בלבד), כמה סניפים וקנייה אחרונה |
| **טבלת "רכישות חוזרות" בספר הראשי** (`recurring-purchases-table.tsx`) | אותם מספרים בדיוק, כטבלה מסוננת וממוינת — עדיין לא מסך משלה אלא אחת מחמש הטבלאות של `/dashboard/accounting` |

**הסוגים גלובליים.** `loadRecurringPurchaseTypes()` כבר לא מסננת לפי מודול, והדדופ
ב-`resolveExpenseTypeIdFromForm` הוא לפי שם בלבד: אותו "נייר למדפסת" שנקנה בחדר מחשבים
ובהשכרות הוא אותו מוצר. הסינון הישן הוא בדיוק מה שמנע את החיבור — הוא יצר סוג שני באותו
שם בכל מודול, וכל אחד החזיק חצי מהמספר. `module` על הסוג נשאר כתיעוד של איפה הוא נוצר.

**הסניפים נגזרים מהרכישות** (`branchesOfPurchases`) ולא מוגדרים על הסוג: הקנייה כבר יודעת
אם היא של סניף אחד, של כמה סניפים או של כל הסניפים (`shared-*`), ורכישה של העסק עצמו לא
מביאה סניף. `RecurringPurchaseType.branchIds` הוסר — הוא היה אותו מידע פעמיים, ולא מסונכרן
ברגע שנפתח סניף.

**הפסקה ולא מחיקה**: סוג שהופסק (`archived`) לא מוצע בטפסים וההיסטוריה שלו ממשיכה להיספר.

**מתי ההתראה נדלקת (2026-09):** רק על חודש ש**נסגר**. `buildReminders` מקבל את החודש
הנוכחי ובונה את ההתראות עד `lastClosedMonth()` — החודש שלפניו — ולכן חשמל ספטמבר נדרש
ב-1 באוקטובר, לא במהלך ספטמבר. קודם ההתראה נדלקה על החודש הרץ כבר ב-1 בו, לפני שהחשבון
בכלל הגיע, ולכן היא הייתה דולקת כל החודש ואיבדה את המשמעות. תא החודש הנוכחי נשאר פתוח
להזנה מוקדמת — הוא פשוט לא נצבע בכתום ולא נספר ב"צריך עדכון". `missingMonths` עצמו לא
שינה משמעות (הוא עונה "אילו חודשים חסרים עד `upto`"); מי ששואל על פיגור מעביר לו
`lastClosedMonth()` — וכך גם `RecurringHistoryPanel` בסימון "חסר". `dueNow` בהתראה הוא
עכשיו "החודש שנסגר זה עתה חסר", כלומר מה שצריך לעדכן היום, ו-`overdue` הוא כל מה שישן
ממנו. עם תדירות רב-חודשית הכלל זהה: נספרים רק חודשי חיוב (`dueMonths`) שכבר נסגרו.


### משימות ונהלים (`/dashboard/duxus`) — perm: duxus

מודול ניהול/תפעול פנימי (השם המוצג "משימות ונהלים"; הנתיב הטכני `/dashboard/duxus`
ומפתח ההרשאה `duxus` נשארו כשם קוד פנימי). **המודול נבנה מחדש (2026-09) לפי מסמך
האפיון "אפיון מודול משימות ונהלים"** - כל הפניה לסעיף בהמשך היא לסעיף באותו מסמך.

הלשוניות תחת `DuxusTabs`, בסדר העבודה:

1. **משימות ויעדים** (`/dashboard/duxus/rocks`) — ברירת המחדל; מתפצלת לארבע
   תת-לשוניות (`tasks-tabs.tsx`): **השבוע** · **החודש** · **הרבעון** · **ארכיון**.
2. **משימות ליוני** (`/dashboard/duxus/personal`) — רשימת עבודה אישית; מוצגת רק
   למי שיש לו גישה אליה (ראה בהמשך).
3. **נהלים** (`/dashboard/duxus/procedures`) — מאגר הנהלים.
4. **היסטוריה** (`/dashboard/duxus/history`) — תוכנית מול ביצוע ומדדי תקופה.
5. **הגדרות** (`/dashboard/duxus/settings`) — שבוע עבודה, יום אזהרה, מספר סלעים
   מומלץ, ולבעלים גם הגדרת הגישה ל"משימות ליוני".

`DuxusTabs` (`duxus-tabs.tsx`) הוא רכיב **שרת** שמכריע את הגישה ומרנדר את
`DuxusTabsNav` (`duxus-tabs-nav.tsx`, רכיב לקוח) — כך לשונית שאין אליה גישה אינה
מגיעה לדפדפן כלל, ולא רק מוסתרת ב-CSS.

#### החלטת היסוד: אבן דרך נוצרת פעם אחת בלבד

**רבעון, חודש ושבוע אינם עותקים של המשימה אלא *שיוכים* שלה לתקופות עבודה.**
אבן דרך אחת חיה ב-`n_milestones`, הסטטוס שלה נשמר בה פעם אחת, וההתחייבות לכל
תקופה יושבת ב-`n_period_assignments`. מכאן נגזר הכל:

- סימון "הושלם" במסך השבוע מתעדכן **מיד** גם בחודש, ברבעון ובהיסטוריה - כי אין מה
  לסנכרן, זו אותה רשומה (קריטריון קבלה 1).
- אין `completedMonthly`/`completedWeekly`, אין שכפול רשומות בין תקופות, ואין
  "חוב משימות" שמוחק היסטוריה - משימה שלא הושלמה פשוט מוצעת לשיבוץ מחדש.
- מזהה השיוך דטרמיניסטי (`${milestoneId}__${periodType}__${periodKey}`), ולכן
  **שיוך כפול לאותה תקופה נחסם ברמת בסיס הנתונים** ולא רק בממשק (קריטריון קבלה 2).

#### תאימות לאחור בלי מיגרציה

הדאטה שנוצר לפני המודל הזה ממשיך לעבוד כמות שהוא, בשתי גזירות בזמן קריאה
(`toMilestone` ו-`synthesizeAssignments` ב-`rocks/actions.ts`):

- `status` נגזר מ-`done` כשהשדה חסר.
- `monthKey`/`weekKey` הישנים הופכים לשיוכי חודש/שבוע מסונתזים, ולכל אבן דרך
  שהרבעון הוא ביתה נוצר שיוך-רבעון **משתמע** (היא שייכת לרבעון דרך הסלע שלה, ואין
  טעם לכתוב על כך רשומה). שיוך שנכתב בפועל תמיד גובר - אותו מזהה דטרמיניסטי.

**אין כתיבה ל-DB בזמן רינדור ואין סקריפט מיגרציה.**

#### סטטוסים וחישוב התקדמות (סעיף 6)

רק **אבן דרך** מקבלת סטטוס ידני: `not_started` · `in_progress` · `waiting` ·
`done` · `cancelled`. הכללים נאכפים בשרת, לא רק בממשק:

- `waiting` מחייב הערה ("במי/במה תלוי"), `cancelled` מחייב סיבת ביטול.
- **פתיחה מחדש היא פעולה מפורשת** (`reopenMilestoneAction`) ולא לחיצה חוזרת על
  תיבת הסימון - היא דורשת סיבה, מגדילה `reopenCount`, ונרשמת ביומן. תאריך
  ההשלמה הקודם יורד מהרשומה אך **נשאר ביומן**.
- **אחוז ההתקדמות = הושלמו / פעילות, ללא מבוטלות.** תת-סלע/סלע נחשב "הושלם" רק
  כשכל הפעילות הושלמו **וקיימת לפחות אחת** - תת-סלע ריק לעולם לא מתחזה להושלם.
- הוספת אבן דרך לתת-סלע שהושלם **פותחת אותו ואת הסלע שמעליו מחדש** אוטומטית
  (`recomputeRockCompletion`, מטפס גם לאב) - קריטריון קבלה 6.

`task-status.ts` מרכז את כל הלוגיקה הזו כפונקציות טהורות, ולכן השרת והלקוח
מחשבים בדיוק אותו דבר.

#### התראות וצבעים (סעיף 9)

העיצוב רגוע בכוונה: **אין צביעה של שורה שלמה בצבע חזק** - כל גוון מוגדר ב-`TONES`
כשלישייה של פס צד דק, נקודה ותג קטן. סדר העדיפויות: הושלם/בוטל → עבר יעד (אדום
עדין) → ממתין (סגול) → אזהרת שבוע (כתום) → בביצוע/טרם התחיל.

- **האזהרה הכתומה** מגיעה רק למשימת שבוע שטרם התחילה, ורק מיום האזהרה ואילך.
  היום עצמו הוא **הגדרת מערכת** (`warningWeekday`, ברירת מחדל רביעי) ולא מקובע בקוד.
- **תג אזהרה לתת-סלע בלבד** (`rockWarning`): עבר יעד, או שכל מה שנבחר בו לתקופה
  עדיין לא התחיל. הסלע מציג סיכום של ילדיו ואינו נצבע ידנית.
- `today` ו-`weekWarningActive` **מחושבים בשרת** ומועברים כ-props (`board-loader.tsx`),
  כדי שהשרת והלקוח יציירו זהה ולא ייווצר פער הידרציה על גבול חצות.

#### המסכים

- **השבוע** (`rocks/week`) — מה עושים עכשיו. כל הפעולות זמינות מהשורה בלי לפתוח
  חלון (סטטוס, סימון בוצע, אחראי, הערה). בראש הרשימה "לא הושלם משבוע קודם" עם
  התחייבות מחודשת בלחיצה, ומה שהושלם יורד ל-`<details>` מכווץ בתחתית. דפדוף בין
  שבועות; שבוע שאינו הפתוח מוצג לקריאה בלבד.
- **החודש** (`rocks/month`) — תקציר בראש המסך (נבחרו/הושלמו/בביצוע/טרם התחילו/
  ממתינים/איחורים, `period-summary.tsx`), ואבני הדרך מקובצות לפי סלע ותת-סלע. אבן
  דרך שנמשכה לשבוע **ממשיכה להופיע כאן** עם התג "בשבוע" - כי היא אותה רשומה.
- **הרבעון** (`rocks/quarter`) — התכנון עצמו: עץ הסלעים המלא (`RockMilestoneTree`),
  הוספה ועריכה מהירה בכל רמה, וההתקדמות המחושבת. **הסימון "בוצע" לא מוצג כאן** -
  הוא נעשה בשבוע ובחודש, שם עובדים בפועל. הוספת סלע מעבר למספר המומלץ מציגה
  **אזהרה ולא חסימה** (סעיף 7.1).
- **ארכיון** (`rocks/archive`) — ציר הזמן של כל הרבעונים עם סיכום לכל אחד, ארכוב/
  החזרה לפעיל ומעבר לאשף הרבעון החדש.

#### מצב ישיבה - בחירה מרובה (סעיף 7.4)

`meeting-picker.tsx` הוא הלב של הישיבה החודשית והשבועית: עשרות שורות, תיבת בחירה
קבועה ליד כל אחת, **בלי לפתוח אף משימה**, ואישור אחד לכולן.

- סינון לפי סלע, אחראי, סטטוס, תאריך יעד וטקסט חופשי - ו**הסינון אינו מאפס
  בחירות** שכבר נעשו (קריטריון קבלה 11): הבחירה חיה ב-`Set` נפרד מהתצוגה.
- "בחר הכול המוצג", "נקה בחירה", ו"בחר תת-סלע" בשורת הקבוצה.
- אבן דרך שכבר משויכת לתקופה מוצגת **מסומנת ומנוטרלת**, כדי שלא יווצר שיוך כפול.
- סרגל פעולה דביק בתחתית עם מונה הנבחרים, שנשאר גלוי בגלילה.
- **האחראי אינו חובה** - גם לא בשיבוץ לשבוע (בעל העסק והמזכירה עובדים על אותו
  ממשק, ולכן אין לחסום בחירה מרובה בגלל אבני דרך בלי אחראי).

#### ניהול ישיבה - הליך מונחה (אפיון v2 סעיף 11, מסמך המשך 28/29/51)

הכפתור "ניהול ישיבה" במסכי השבוע והחודש (במקום "ישיבה שבועית"/"ישיבה חודשית")
פותח את `meeting-flow.tsx` - הליך של שלושה שלבים וסיכום. הישיבה **תמיד בוחרת לתקופה
הפתוחה** (כמו קודם); התקופה שנבדקת היא האחרונה שלפניה.

1. **בדיקת ביצוע** - מה נבחר לתקופה שחלפה ומה הושלם, מקובץ לפי אחראי. אם התקופה
   הפתוחה עצמה כבר כוללת משימות פתוחות, מוצעת "פתיחת שבוע/חודש חדש" (אותה פעולה
   קיימת, עם אותו אישור ונעילת תוצאות).
2. **מעבר על הפתוחות** - כל משימה פתוחה שהייתה משויכת לתקופה קודמת ואינה בתקופה
   הפתוחה דורשת **החלטה מפורשת** (אין המשך בלי החלטה לכל אחת):
   - *ממשיכים* - שיוך לתקופה הפתוחה (`assignMilestonesAction`, כולל `carryOverCount`).
   - *חזרה לתכנון* - בשבוע: נשארת/נכנסת לחודש הפתוח בלי שיוך לשבוע; בחודש: חוזרת
     לרבעון בלי שיוך לחודש.
   - *השהיה* - **בלי שיוך חדש ובלי שינוי סטטוס** (לא נוסף סטטוס, ולא נדרשים שדות
     "ממתין למי/עד מתי" - סעיף 27 נדחה). המשימה נשארת פתוחה ותעלה שוב בישיבה הבאה.
   כל החלטה נרשמת ב-`n_task_activity` (`action: "decision"`, עם הערה רשות) דרך
   `recordMeetingDecisionsAction`; ההחלטה הקודמת מוצגת ליד המשימה (`listMeetingDecisions`).
   שום שיוך קיים לא נמחק ושום משימה לא נעלמת.
3. **בחירת התקופה הבאה** - `MeetingPicker` הקיים כשלב בהליך, ובנוסף **תמונת עומס**
   (סעיף 51): מספר המשימות שנבחרו לכל אחראי (כולל מה שמסומן כרגע), כל משימה נספרת
   פעם אחת, עם הכיתוב "מספר משימות, לא שעות עבודה". אין מכסה ואין חסימה.
4. **סיכום קצר** (סעיף 28) - הושלם / החלטות / נבחר לפי אחראי, עם כפתור העתקה.
   אין שליחה ואין שמירה אוטומטית.

#### תיבת קליטה (מסמך המשך סעיף 25)

רעיונות לתכנון נרשמים בשורה אחת ב"תיבת קליטה" (אזור מתקפל במסכי השבוע והחודש,
`inbox-section.tsx`). הרעיון הוא אבן דרך רגילה ב-`n_milestones` עם `source: "adhoc"`,
בלי סלע ו-`inbox: true` - **בלי שום שיוך לתקופה**. הוא מוצג בקבוצה "תיבת קליטה"
בשלב 3 של הישיבה (גם בישיבה השבועית, ואז נכנס גם לחודש הפתוח), וכשנבחר `inbox` יורד
ל-`false` באותה כתיבה. אין כפילות מול "משימות ליוני": שם נרשמות תקלות/בקשות לביצוע
ישיר, וכאן רק רעיונות שממתינים להחלטה בישיבה.

#### חלונית הצד של אבן דרך (סעיף 10)

`milestone-panel.tsx` - **חלונית צד, לא עמוד חדש**: פרטים, סלע ותת-סלע (כולל
העברה לתת-סלע אחר, שנרשמת ביומן), אחראי, עדיפות, יעד, הערות, שיוכי התקופות עם
התוצאה של כל אחד, ויומן הפעולות המלא לפי סדר כרונולוגי. סגירה עם שינויים שלא
נשמרו מציגה אזהרה.

**נעילה אופטימית:** `updateMilestoneAction` מקבל את `updatedAt` שהלקוח ראה ודוחה
עדכון על גרסה ישנה עם בקשת רענון, במקום דריסה שקטה (סעיף 14).

תוספות מסמך ההמשך בחלונית (כל השדות רשות, ונשלחים לשרת רק כשהשתנו):

- **הפעולה הבאה** (סעיף 26) - `nextAction`, טקסט קצר שמוצג גם בשורה. לא שכבת
  תתי-משימות.
- **תלוי ב־** (סעיף 49) - `dependsOnIds`, בחירה מתוך אבני הדרך הפתוחות של הלוח.
  התלויות מוצגות עם הסטטוס שלהן ונפתחות בלחיצה; בשורה מוצג תג "תלוי ב־N" כל עוד
  יש תלות שלא הושלמה. **אין חסימה אוטומטית.** תלות עצמית ומעגלית מסוננות בבחירה
  ונדחות שוב בשרת (`dependencyCycle`). החלונית מציגה גם "משימות שתלויות בזו".
- **פיצול לצעדים** (סעיף 30) - בתפריט "עוד" של החלונית. כל שורה הופכת לאבן דרך חדשה
  באותו סלע עם `splitFromId` של המקור (`splitMilestoneAction`). **המקור נשמר ואינו
  מסומן כהושלם אוטומטית.** שיוך הצעדים לחודש/לשבוע הפתוחים של המקור - רק בסימון
  מפורש; שיוך רבעון של מקור שגולגל לרבעון אחר עובר תמיד, כדי שהצעדים יוצגו לצידו.
  החלונית של המקור מציגה "צעדים (X/Y הושלמו)", ושל הצעד - "צעד מתוך".

אינדקס אבני הדרך של הלוח מועבר לשורות ולחלונית דרך `milestone-index.tsx` (context),
בלי להעביר את כל הלוח לכל שורה.

#### המשכיות בין תקופות ונעילת תוצאות (סעיף 8)

פתיחת תקופה חדשה **לא מוחקת ולא נועלת** את הקודמת, אבל כן **נועלת את תוצאות
ההתחייבות** שלה (`closePeriodOutcomes`): כל שיוך שנשאר `open` מקבל `done` /
`cancelled` / `missed` לפי הסטטוס באותו רגע. כך משימה שלא הושלמה נשארת מתועדת
כ"לא הושלמה" בשבוע הישן **גם אם תושלם אחר כך** - זו האמת ההיסטורית.

#### פתיחת רבעון חדש (`rocks/rollover`)

האשף מציג את כל מה שפתוח ברבעון הנוכחי, ומה שנבחר **אינו משוכפל**: אותה אבן דרך
מקבלת שיוך-רבעון נוסף, `carryOverCount` גדל ב-1, והסלע שלה נגרר איתה לתצוגה ומסומן
"מרבעון קודם". מה שכבר הושלם או בוטל נשאר ברבעון הישן ולא מוצע לבחירה.

#### ארכיון = קריאה בלבד (נאכף בשרת)

כל פעולת כתיבה עוברת דרך `quarterWriteBlock` / `milestoneIdsWriteBlock` /
`rockWriteBlock` ומוחזרת עם הודעה בעברית - הגנה כפולה, לא הסתרת כפתורים.

**חריג מכוון:** `milestoneIdsWriteBlock` בודק גם אם לאבן הדרך יש שיוך-רבעון לרבעון
**פעיל**. אחרת כל מה שגולגל קדימה היה הופך לקריאה בלבד ברגע שהרבעון שבו נולד עבר
לארכיון.

#### מחיקה: שתי דרגות מפורשות (סעיפים 10, 14, 15)

האפיון דורש מחיקה לוגית לכל מה שיש לו היסטוריה, אבל בפועל צריך גם דרך להיפטר
באמת מדאטה. לכן כל מחיקה נפתחת ב-`DeleteDialog` (`delete-dialog.tsx`) ולא
ב-`confirm` - כי יש **שתי** תשובות אפשריות ולא אחת, והדיאלוג מציג את המספרים
האמיתיים (שנטענים מהשרת) לפני שמאשרים:

- **ארכוב** - ברירת המחדל והאפשרות השמרנית: `deletedAt` על הרשומה, היא יורדת
  מהלוח ונשארת בהיסטוריה ובדוחות. מוצג רק כשיש מה לשמור.
- **מחיקה לצמיתות** - הרשומה, שיוכי התקופה שלה ויומן הפעולות שלה נמחקים באמת.
  **בלתי הפיך**, ולכן כשהמחיקה גוררת איתה דברים נוספים היא דורשת הקלדת המילה
  "מחיקה".

| ישות | ארכוב | מחיקה לצמיתות |
| --- | --- | --- |
| אבן דרך | `deletedAt` (בלי שיוך ובסטטוס `not_started` נמחקת פיזית ממילא) | הרשומה + שיוכיה + היומן שלה |
| סלע / תת-סלע | מחיקה לוגית מדורגת לכל התת-עץ (סלע ריק נמחק פיזית ממילא) | כל התת-עץ: סלעים, אבני דרך, שיוכים ויומן |
| רבעון | `status: "archived"` - קריאה בלבד, הכל נשאר | הרבעון, סלעיו, אבני הדרך שנולדו בו, כל השיוכים שנוגעים להם, סיכומי הישיבות הרבעוניות והיומן |
| נוהל | `status: "archived"` | מחיקת המסמך |

**מחיקת רבעון** (`deleteQuarterAction` + `DeleteQuarterButton`) היא הדרך היחידה
להיפטר באמת מכמות גדולה של דאטה, ולכן:

- `getQuarterDeletionSummary` מחזיר תחילה את הספירות המדויקות, והדיאלוג מציג אותן.
- אבני דרך שהגיעו לרבעון **מרבעון אחר לא נמחקות** - הבית שלהן במקום אחר, ורק
  ההתחייבות אליהן כאן יורדת. להפך: אבני דרך של הרבעון הנמחק שמשובצות גם ברבעון
  אחר **ייעלמו גם משם**, והדיאלוג מזהיר על כך במספרים.
- נמחקים גם שיוכים שנעשו בלוח של רבעון אחר, כדי שלא יישארו שיוכים יתומים.
- המחיקה רצה ב-`purgeDocs` בקבוצות של 450, כדי לא להיחסם במגבלת ה-batch.
- **רישום היומן על המחיקה נכתב אחרי הניקוי**, כך שהוא שורד אותו ומתעד מה נמחק,
  מתי ועל ידי מי.

**הסרה משיוך** מותרת רק לתקופה **פתוחה** - שיוך שתוצאתו ננעלה הוא אירוע עבר ואין
למחוק אותו (סעיף 16). מי שרוצה להיפטר ממנו מוחק את אבן הדרך או את הרבעון.

#### יומן פעילות (סעיף 16)

`logActivity` רושם לכל פעולה משמעותית מי, מתי ומה השתנה. כשיש `batch` הרישום נכנס
**לאותה טרנזקציה** של השינוי עצמו, כך שלא ייתכן שינוי שלא תועד; כשאין - הכתיבה
מומתנת ולא fire-and-forget. היומן אינו ניתן לעריכה דרך הממשק.

#### היסטוריה ומדדים (`/dashboard/duxus/history`, סעיף 11)

תוכנית מול ביצוע, עם סינון לפי תקופה, סלע, אחראי, סטטוס, מקור יצירה וטקסט חופשי.
לכל אבן דרך מוצגת שרשרת השיוכים שלה וצבע התוצאה של כל אחד. מעליה מדדי תקופה:
מספר התחייבויות, כמה נסגרו, אחוז השלמה בזמן, כמה נדחו, כמה נוספו תוך כדי וכמה
נפתחו מחדש. **המדדים נגזרים מהדאטה ואינם ניתנים לעריכה ידנית.** כל הדאטה נטען
פעם אחת בשרת (`loadHistory`) והסינון הוא צד-לקוח, ולכן מיידי.

#### נהלים (`/dashboard/duxus/procedures`, סעיף 12)

מאגר מסודר, נפרד לחלוטין מלוגיקת המשימות: כותרת, תיאור קצר, קטגוריה חופשית
(רשות), גרסה, מצב (טיוטה/בתוקף/הוחלף/בארכיון), אחראי, קובץ PDF/Word מצורף ותוכן
HTML עשיר (`rich-editor.tsx` עצמאי למודול). חיפוש לפי שם, קטגוריה וטקסט תיאורי;
נהלים בארכיון מוסתרים כברירת מחדל.

**העלאת גרסה חדשה אינה מוחקת גרסה קודמת:** "גרסה חדשה" יוצרת נוהל חדש עם
`supersedesId` שמצביע על הקודם, והקודם עובר ל-`superseded`. שני הכיוונים של
השרשרת מקושרים בעמוד הנוהל.

#### משימות ליוני (`/dashboard/duxus/personal`)

טאב עצמאי לפי מסמך "אפיון טאב משימות ליוני" (כל הפניה לסעיף בתת-הפרק הזה היא
לסעיף באותו מסמך). הוא מחליף את רשימת המשימות שהתנהלה עד היום במסמך חיצוני:
המזכירה מקבלת פנייה בטלפון ומזינה משימה קצרה, ויוני מטפל ומסמן בלחיצה אחת.

**הטאב אינו משתמש בסלע, תת-סלע ואבן דרך** (סעיף 2). אין כאן רבעון, אין שיוך
לתקופות ואין תכנון — רק רשימה אחת נקייה שמשימה נכנסת אליה ויוצאת ממנה כשהיא
בוצעה. מה שכן משותף למודול האסטרטגי הוא תשתית המשתמשים, ההרשאות ויומן הפעילות
(`n_task_activity`, עם `entityType: "personal_task"`).

**גישה (סעיף 4).** הרשאת `duxus` היא תנאי הכרחי אך **לא מספיק**: זו רשימת העבודה
האישית של אדם אחד, ולכן הגישה נקבעת בשלוש רשימות דוא"ל ב-`n_task_settings` —
`personalOwnerEmails` (יוני: הכול, כולל מחיקה לוגית, שחזור ועריכת משימה שכבר
הושלמה), `personalEditorEmails` (המזכירה: יצירה, עריכת משימות פעילות, הערות,
דחיפות ותאריך יעד; ביטול דורש סיבה) ו-`personalViewerEmails` (צפייה בלבד).
מי שאינו באף רשימה אינו רואה את הלשונית, נחסם בכניסה לנתיב, ואינו מקבל אף שורת
דאטה מ-`loadPersonalBoard` (קריטריון קבלה 9). **חריג יחיד, לצורך אתחול:** כל עוד
שלוש הרשימות ריקות המודול עוד לא הוגדר, ואז בעלים נכנס כדי להגדיר אותו — מרגע
שנשמר שם אחד, גם הבעלים כפוף לרשימות. שמירת הרשימות עצמן שמורה לבעלים בלבד
(`savePersonalAccessAction`), כי זו החלטה על מי נחשף לרשימה של מישהו אחר.

**מסך אחד (סעיף 3).** כותרת עם מונה משימות פעילות וכפתור הוספה · סרגל סינון ·
רשימה פעילה · קבוצה מכווצת "משימות שהושלמו" בתחתית · קבוצה מכווצת "בוטלו
ונמחקו" · חלונית פרטי משימה. כל הדאטה נטען בשליפה אחת (`loadPersonalBoard`)
והסינון, המיון והחלוקה לקבוצות נעשים בלקוח — ולכן כל שינוי במסננים הוא מיידי.

**סימון ביצוע (סעיפים 10-11).** לחיצה אחת בתיבת הסימון: השורה נעלמת מיד מהרשימה
הפעילה ועולה לראש קבוצת המושלמות, ונשמרים `completedAt`/`completedBy`. הפעולה
אופטימית אך **לא אופטימית בשקר** — כישלון מחזיר את השורה למקומה ומציג הודעה
(סעיף 17). למשך שמונה שניות מוצגת הודעת "ביטול"; היא מפעילה את אותה פתיחה מחדש,
רק בלי לנפח את `reopenCount`. בקבוצת המושלמות אין ביטול סימון בתיבה עצמה — יש
כפתור "פתיחה מחדש" מפורש, שמחזיר **את אותה משימה** ולעולם לא יוצר עותק
(קריטריון קבלה 5). המושלמות נטענות 30 בכל פעם עם כפתור "הצג עוד".

**מיון (סעיף 8).** ברירת המחדל: מוצמדות → דחופות → שעבר מועדן → להיום → חשובות →
היתר לפי מועד יצירה מהישן לחדש; באותה רמה תאריך היעד הקרוב קודם. משימה בלי
תאריך יעד לעולם אינה "באיחור". יוני יכול להחליף מיון, והבחירה נשמרת ב-
`localStorage`. פונקציות המיון והחיווי יושבות ב-`personal-task-ui.ts` — **בלי
תלות ב-Firestore ובלי `"use server"`** — כדי שהשרת והלקוח יגיעו לאותו סדר בדיוק
ושורות לא יקפצו ב-hydration.

**חיווי רגוע (סעיף 13).** אין צביעה של שורה שלמה: פס צד דק באדום עדין לאיחור, תג
קטן לדחיפות, נקודת "חדש" עד הפתיחה הראשונה, ותאריך מודגש ל"היום". פתיחת המשימה
מסירה את חיווי "חדש" ומעבירה `new` → `open` — היא **אינה** מקדמת ל"בטיפול"; זו
החלטה של יוני ולא של המערכת (סעיף 7).

**שמירה על הדאטה (סעיפים 15, 17-18).** כל בדיקת הרשאה רצה בשרת בכל פעולה ולא רק
בממשק. כל שינוי משמעותי נרשם ב-`n_task_activity` **באותה כתיבת `batch`** של
השינוי עצמו, כך שלא ייתכן נתון ששונה בלי שתועד. עדכון, שינוי סטטוס, השלמה וביטול
נושאים `updatedAt` שהלקוח ראה, והשרת דוחה עדכון על גרסה ישנה — שני משתמשים אינם
דורסים זה את זה בשקט (קריטריון קבלה 10). מחיקה היא **לוגית בלבד**
(`deletedAt`/`deletedBy`), שמורה ליוני, וניתנת לשחזור; משימה שבוטלה או נמחקה אינה
חוזרת לרשימה הפעילה אך נשארת בהיסטוריה (קריטריון קבלה 11).

**אזהרת כפילות (סעיף 6).** בהזנה מהירה, כותרת זהה או אותו מספר טלפון במשימה
**פעילה** מציגים אזהרה עדינה עם קישור למשימה הדומה — ולעולם לא חוסמים שמירה.
#### ייבוא "משימות ליוני" (`/dashboard/duxus/import`) - כלי חד-פעמי

ייבוא **נפרד לחלוטין** לטאב האישי, באותו מסך של ייבוא הרבעון אך במנוע משלו.
אצווה `yoni_tasks_legacy_import_01`. 12 משימות פעילות ו-17 היסטוריות.

**הוא אינו נוגע בסלעים, בתתי-סלעים, באבני דרך או ברבעון** - כותב רק
ל-`n_personal_tasks` ול-`n_personal_task_comments`.

| קובץ | תפקיד |
| --- | --- |
| `import/personal-source-data.ts` | מקור האמת: 29 הרשומות בסדר ההזנה המקורי |
| `import/personal-import-plan.ts` | מנוע טהור, ללא Firestore - ניתן ל-dry-run מלא |
| `import/personal-actions.ts` | הכתיבה בפועל |

**החלטות התרגום:**

- **איחוד סמנטי במקור**: ארבעה נושאים שבהם כמה הודעות תיארו את אותו עניין אוחדו
  למשימה אחת (מרקוביץ, משה חיים, רכישת ביתר, מלאי נייר), והנוסחים המקוריים
  נשמרו כהערות ולא נמחקו. **תקלות שונות באותו סניף לא אוחדו** - מזגן, מקלדת,
  מדפסת, דפדפן וקליטה הן משימות נפרדות.
- **דחיפות**: תקלה שמשביתה ציוד → `urgent`; כל היתר → `normal`.
- **אין תאריכי יעד מומצאים.** אף רשומה לא קיבלה `dueDate`.
- מה שלא היה חד-משמעי במקור (סניף שלא צוין, ניסוח לא ברור, שם לא ודאי) נשמר
  כלשונו ומסומן לבדיקה - 6 רשומות.

**סדר התצוגה** נשמר דרך חותמות הזמן, בלי להוסיף שדה `sortOrder` למודל:
`createdAt` עולה עם סדר המקור (ולכן שובר-השוויון "הוותיקה קודם" משמר אותו),
ו-`completedAt` יורד (ולכן ההיסטוריה מציגה את סדר המקור מלמעלה). העוגן הוא
קבוע ולא `Date.now()`, אחרת כל הרצה הייתה משנה את הסדר.

> שים לב: המיון החכם של המסך מקדים משימות דחופות בכוונה (ההתנהגות המתועדת של
> הטאב), ולכן ברשימה הפעילה סדר המקור נשמר **בתוך כל קבוצת דחיפות**. מיון
> "הוותיקה קודם" מחזיר את סדר המקור במדויק.

**שלוש דרגות התאמה** בכתיבה, בסדר הזה:
1. רשומה של האצווה עם אותו `importKey` → עדכון (זה מה שהופך הרצה חוזרת לבטוחה).
2. משימה **פעילה** שכבר הייתה בטאב עם אותה כותרת או אותו טלפון → **מיזוג שמרני**:
   מוסיפים הערות, ממלאים רק שדות ריקים, ולא נוגעים בסטטוס, בדחיפות או בכל ערך
   קיים. היא מסומנת ב-`importKey` כדי שהמיזוג עצמו יהיה idempotent. המיזוגים
   מדווחים בשמם בדוח.
3. אין התאמה → יצירה.

**`createdBy`** נקבע ממש כפי שההוראה דרשה: רק כשמוגדרת **בדיוק כתובת אחת**
ברשימת העורכים (`personalEditorEmails`, זו של המזכירה) היא נבחרת; בכל מצב אחר
נופלים למשתמש `"ייבוא"` - בלי להמציא משתמש.

#### ייבוא רבעון 1 (`/dashboard/duxus/import`) - כלי חד-פעמי

ייבוא היסטורי של תוכנית העבודה הידנית של רבעון 1 אל המודול. הכלי **בעלים בלבד**
(`requireOwner`) ואינו מופיע בלשוניות המודול - נכנסים אליו ישירות בכתובת.

**אין שער של משתנה סביבה.** היה כזה (`QUARTER1_IMPORT`, בדפוס של
`BRANCH_INCOME_IMPORT`), והוא הוסר: בפועל הוא חסם את הכלי *לפני* שהייבוא רץ,
ופתיחתו דרשה לאתר משתנה ב-Vercel ולפרוס מחדש - מכשול, לא הגנה. ההגנות האמיתיות
הן ארבע: בעלים בלבד, המסך מחוץ לכל תפריט, הייבוא בפועל נעול עד שרצה הרצה יבשה,
והכתיבה אידמפוטנטית ואינה מוחקת דבר. "סגירת הדלת" בסיום = מחיקת התיקייה.

שלושה קבצים, והפרדה מכוונת ביניהם:

| קובץ | תפקיד |
| --- | --- |
| `import/source-data.ts` | **מקור האמת של הייבוא** - תרגום מובנה של הרשימה הידנית: סלעים, תתי-סלעים, אבני דרך, ובאילו תקופות כל אחת הופיעה ומה הייתה התוצאה. ניתן להשוות שורה-שורה מול המסמך המקורי |
| `import/import-plan.ts` | **מנוע טהור** שהופך את הדאטה לתוכנית כתיבה. אינו נוגע ב-Firestore, ולכן אפשר להריץ עליו dry-run מלא, לספור ולאמת בלי דאטה אמיתי |
| `import/actions.ts` | הכתיבה בפועל + גיבוי |

**החלטות התרגום** (לפי מסמך ההוראות שליווה את הייבוא):

- לא כל שורה היא משימה: טלפונים, סכומים, קישורים ועדכוני ביצוע ("שלחתי מייל",
  "לא ענה", "מחכים לתשובה") נשמרים ב-`description`/`notes` ולא כרשימת משימות
  מלאכותית. משפטי אסטרטגיה וחישובי הכנסה נשמרים כתיאור של הסלע.
- **איחוד סמנטי, לא השוואת טקסט**: אותה משימה שחזרה ברבעון, בחודש ובשבוע היא
  אבן דרך אחת עם כמה שיוכי תקופה. כותרת שהיא סלע או תת-סלע אינה נוצרת שוב
  כאבן דרך. פעולת המשך אמיתית ("שליחת מייל" ואז "בדיקת תשובה") נשארת נפרדת.
- **שבוע תמיד יושב בתוך חודש**: שיוך שבוע גורר אוטומטית את שיוך החודש שלו, גם
  כשהמקור לא חזר על המשימה ברשימה החודשית - אחרת משימת שבוע לא הייתה מופיעה
  בהקשר של החודש.
- שורות שלא היו חד-משמעיות אינן מאבדות מידע: הן מיובאות ומסומנות לבדיקה
  (`review`), ומוצגות בדוח הייבוא.

**מיפוי התקופות** נגזר מהשעון ולא מתאריכים עבריים: חודש 2 = החודש הקלנדרי
הנוכחי, שבוע 1 שלו = השבוע הנוכחי, וחודש 1 וארבעת שבועותיו נספרים אחורה. חודש 1
ושבועותיו נסגרים עם תוצאה נעולה (`done`/`missed`), וחודש 2 ושבוע 1 נשארים `open`.

**אידמפוטנטיות** - הרצה חוזרת לא יוצרת כפילויות:

- לכל סלע ואבן דרך יש `importBatch` (`quarter_1_legacy_import`) ו-`importKey`
  יציב. הייבוא מוצא רשומה קיימת לפי המפתח ומעדכן אותה במקום ליצור חדשה.
- מפתח הרבעון קבוע (`q_quarter_1_legacy`), ומזהי שיוכי התקופה דטרמיניסטיים ממילא.
- `order` ו-`createdAt` נגזרים מהתקופות ולא מ-`Date.now()`, כך שהרצה חוזרת אינה
  משנה מיון.
- **רשומות שאינן חלק מהאצווה לא נמחקות ולא נדרסות**, והדוח מציין כמה כאלה יש.

**זרימת העבודה במסך** מחייבת סדר: גיבוי (הורדת JSON של כל המודול) ➔ הרצה יבשה
שקוראת את המצב הקיים ומדווחת בדיוק מה ייווצר ומה יעודכן ➔ ייבוא בפועל. כפתור
הייבוא נעול עד שההרצה היבשה רצה.

#### טעינה ורענון

`loadQuarterBoard` שולף את כל לוח הרבעון (רבעון, סלעים, אבני דרך, שיוכים, הגדרות)
ב**שליפה אחת**, וכל ארבעת המסכים נגזרים ממנה - ולכן אין מצב ששני מסכים יראו
מצב שונה (סעיף 15). `useBoard` (`use-board.ts`) מחזיק עותק מקומי לעדכון אופטימי
ומחזיר את המצב הקודם בכל כישלון.

**כל פעולת כתיבה קוראת ל-`revalidatePath("/dashboard/duxus", "layout")`** - ברמת
המודול כולו ולא ברמת הנתיב הספציפי, כדי שסימון "הושלם" במסך השבוע יופיע מיד גם
בחודש, ברבעון ובהיסטוריה.

### הדרכות (`/dashboard/tutorials`)
מאגר הדרכות עם עורך עשיר (`rich-editor.tsx`), קבצים מצורפים, תמונות והדפסה.

### עזרה ושאלות (`/dashboard/help`) — כל משתמש מחובר
מקום אחד לשאול "איך עושים את זה" ולקבל תשובה מיד. פתוח לכולם בתפריט, אבל **כל משתמש מקבל רק
את מה שהוא רואה במערכת** (`helpScopeFor` ב-`lib/help/knowledge.ts`):
- **בעלים** (וכל מי שעובד על חשבון הבעלים, כמו המזכירה) — מדריך הבעלים המלא + מדריך המשכירים.
- **שותף/עובד עם `rentals`** — מדריך המשכירים בלבד (בלי מסכי בעלים כמו "השכרות יוני", "עלויות השקעה בציוד", "סניפים").
- משתמש עם הרשאות אחרות — שאלות מהמודולים שיש לו אליהם הרשאה, בלי מסכי בעלים.

**בסיס הידע** — `lib/help/kb-owner.ts` ו-`lib/help/kb-renter.ts`: מדריך מלא לפי מסכים (`*_GUIDE`) ו-185 שאלות
נפוצות (`*_FAQ`, כל אחת עם `module` ו-`tags`). התוויות בהן הן התוויות האמיתיות שבקוד; **כשמשנים מסך — מעדכנים
גם את השאלות הרלוונטיות.**

**מנגנון התשובה** (`askHelpAction` ב-`app/dashboard/help/actions.ts`):
1. אם `ANTHROPIC_API_KEY` מוגדר — Claude (`lib/help/assistant.ts`) עונה מתוך המדריך של אותו משתמש בלבד, עם
   היסטוריית השיחה. המדריך יושב ב-system prompt ונשמר במטמון (prompt caching). אין לעוזר גישה לנתונים — רק להסבר.
2. אחרת, או אם הקריאה נכשלה — חיפוש מקומי בשאלות הנפוצות (`lib/help/search.ts`: הסרת תחיליות עבריות ו-ים/ות,
   ניקוד לפי שאלה/תגיות/תשובה), והתשובה של ההתאמה הטובה ביותר.
3. בכל מקרה מוצגות "שאלות קשורות", ובזמן ההקלדה "אולי התכוונתם" מתוך אותו חיפוש — בדפדפן, בלי לחכות לשרת.

כל שאלה נרשמת ב-`n_help_questions`, והשואל יכול לסמן 👍/👎. **"שאלות שנשאלו"** (`/dashboard/help/questions`,
`requireOwner`) מציג לבעלים את 300 האחרונות, עם סינון "לא עזר / בלי תשובה" — הרמז הכי טוב למה כדאי להסביר טוב יותר.

**סרטוני הדרכה** — בראש המסך, לפי הקהל: `public/help-videos/owner.mp4` (בעלים ומזכירות) ו-`public/help-videos/renter.mp4`
(משכירים). קבצים סטטיים (Vercel מגיש אותם ישירות); הם מצולמים על נתוני הדגמה בלבד. אם הקובץ חסר — הכרטיס פשוט לא מוצג.
הסרטונים נוצרים אוטומטית מהמערכת האמיתית עם `tools/tutorial-videos` (ראו ה-README שם): הקלטת מסך בדפדפן על
Firestore Emulator עם נתוני הדגמה, כתוביות בעברית צרובות, וקריינות.
בנוסף יש סרטון קצר (כדקה וחצי) למשכירים — "הוספת מחשב, סים ומחירים" (`tools/tutorial-videos/laptop-add.cjs`,
פלט `out/laptop-add.mp4`, מועתק ל-`public/help-videos/laptop-add.mp4`): פתיח וסגירה עם הלוגו (`public/icons/icon-512.png`), איור של כרטיס סים, וקריינות בקול Gemini דרך ה-API של AI Studio (`GEMINI_API_KEY`; כל הקריינות בבקשה אחת ונחתכת לקטעים לפי השתיקות, בגלל מכסת הבקשות היומית בחשבון חינמי).

### חנות סניפים (`/dashboard/store`) — perm: store

> **הוסר (2026-11):** המודול הישן "חנות AI" (`/shop` הציבורי ו-`/dashboard/shop`: לידים, קטלוג, ציוד נלווה) והרשאת `shop` נמחקו מהקוד. הקולקשנים `n_shop_catalog` / `n_shop_addons` / `n_shop_leads` **לא נמחקו מ-Firestore** (אין שינוי סכימה) והם פשוט לא בשימוש; אפשר למחוק אותם ידנית מהקונסולה. מפתח `shop` שנשאר בהרשאות של משתמשים קיימים אינו משפיע על כלום.

מודול פנימי לסניפים. **גישה רק לסניפים שהבעלים סימן**: מסמנים את ההרשאה
"חנות סניפים" בשיוך המשתמש (`/dashboard/users`); אין הרשאה — אין פריט בתפריט והמסכים מחזירים ל-`/dashboard`.
בעלים (והמזכירה שעובדת על חשבונו) רואים את כל הסניפים; משתמש אחר רואה ושולח רק בשם הסניפים שבשיוך
(`resolveModuleScope(..., "store").allows`, נבדק גם ב-`createStoreRequestAction` וגם בקריאת הבקשה).

**שלב א' (בלי מלאי):** אין מחשבים במלאי — כל הזמנה מיבואן, מגיעה לסניף, ומנהל הסניף מכין את המחשב לפי ההדרכות.
- `/dashboard/store` — **נהלים והוראות** (לשונית ראשונה): 4 "הוראות" קבועות (איך זה עובד) + הנהלים, הכול ברשימה נפתחת אחידה (גדולה וקריאה) + **נהלים והדרכות**: נהלים מ-`n_procedures` עם `audience.mode === "store"`
  (נערכים במסך הנהלים הקיים; הפעולה: נוהל חדש → "מי רשאי לצפות" = "סניפים עם חנות סניפים" → סטטוס "בתוקף").
  הצפייה דרך `/dashboard/tutorials/procedures/[id]`.
- `/dashboard/store/new` — אשף התאמה (`request-wizard.tsx`): **לפי רצון הלקוח** (כל שדה שנבחר נעול) או **לפי
  שאלות** (נייד/נייח → שימוש בסיסי/משרדי/כבד → מסך/מגע/אחסון/זיכרון/ציוד → תקציב); שדה ב"לא יודע" מושלם לפי השימוש.
  מנוע ההתאמה (`lib/store-wizard.ts`) **דטרמיניסטי — בלי מודל שפה ובלי עלות טוקנים**. `suggestUpgrade` מציע
  "טיפה יותר טוב" (עד שני שדרוגים, מעבד ← זיכרון ← אחסון) **רק בשדות שהלקוח לא קבע**, עם הסבר במה זה טוב יותר.
  השרת מנרמל את המפרט מחדש (`sanitizeSpec`) ולא סומך על הקלט מהדפדפן.
- `/dashboard/store/requests` (+`/[id]`) — הבקשות (הסניף רואה את שלו; בעלים — הכול). **טופס מענה לבעלים בלבד**
  (`requireOwner`): מחיר = **ממוצע שוק נמוך (בלי חריגים) + 300 עד 500 ₪** (`lib/store-pricing.ts`, ניתן לעריכה),
  עד 3 אפשרויות. בנייח גם **ציוד נלווה** (`accessories`) עם מרווח קטן על המחיר הנמוך בשוק: מסך +100-200, מקלדת
  ועכבר אלחוטיים +30-80. המחיר מוצג כהערכה, לא כמחיר סופי. **דור מעבד: ברירת מחדל 12 ומעלה**
  (`DEFAULT_MIN_GENERATION`). המרווחים **לא מופיעים בנהלים** שהסניפים רואים.
- **הכנת מחיר שוק:** (א) כפתור "העתקת הנחיה" להדבקה ב-Claude של הבעלים — בלי עלות API; (ב) כפתור "הכנה אוטומטית"
  (`aiMarketDraftAction`, `lib/store-ai.ts`) — **Claude Haiku 5.5 (הדגם הזול ביותר), מאמץ נמוך, חיפוש ברשת**, רק
  כש-`ANTHROPIC_API_KEY` מוגדר ורק לבעלים; מחזיר **טיוטה** שממלאת את "ממוצע שוק נמוך" והבעלים מאשר. אין קריאת
  מודל בשום מסלול של הסניפים. חשבון מנוי של Claude (claude.ai / Claude Code) **אינו** מיועד להפעלת מוצר מול
  משתמשים אחרים.
- **שלב ב' - מהצעה לעסקה (מחזור חיי הבקשה, `StoreRequestStatus`):** `new` ← `in_review` ← `answered` (הצעה לסניף) ←
  `stock_check` (הלקוח אישר אפשרות, הסניף מבקש בדיקת מלאי: `requestStockCheckAction`) ← `stock_confirmed` (הבעלים
  מאשר מלאי + `finalPriceILS`: `confirmStockAction`; או `no_stock`) ← `deal_closed` (הסניף סגר במחיר הסופי:
  `closeDealAction`) ← `shipped` (הבעלים מוציא משלוח, בדרך כלל באותו יום: `markShippedAction`) ← `delivered`
  (הסניף מאשר קבלה: `markDeliveredAction`) ← `closed`. פעולות הסניף נבדקות מול שיוך הסניף ומול הסטטוס הנוכחי;
  פעולות הבעלים — `requireOwner`. המחשב מגיע ישירות לסניף והסניף מכין אותו לפי ההדרכות. עדיין **אין מלאי במערכת**:
  "מלאי אושר" הוא אישור ידני של הבעלים.
- **נהלי החנות (`lib/store-default-procedures.ts`, `lib/store-procedures-seed.ts`):** שלושה נהלים קבועים בנוסח הבעלים -
  **נוהל 1: מכירת מחשב ללקוח** (צ'אט ← טווח מחיר ותלות במלאי ← "הלקוח מעוניין" ← בדיקת מלאי ← מחיר סופי ← סגירה וגבייה ← משלוח
  לסניף ← הכנה עם הדיסק און קי), **נוהל 2: תוכנות והדיסק און קי** (אסור תוכנות פרוצות, ההתקנה על דעת המתקין, התוכנות בלי רישיון,
  הדיסק און קי לשימוש אולטרנט בלבד) ו**נוהל 3: תקלות ואחריות** (שבר = אין אחריות; תקלת חומרה = מול היצרן; עזרה ללקוחות עד סביר -
  עמלה של כ-150 ₪ למחשב; התקנת תוכנה נוספת 50 ₪; תקלה של הלקוח 50 ₪). נטענים **אוטומטית בפעם הראשונה** שמישהו נכנס למסך החנות
  (`ensureStoreProcedures`, מזהים קבועים `store-proc-v2-*`, לא דורס עריכה), והנהלים של הגרסה הראשונה (`store-proc-0*`) עוברים
  לארכיון. מוצגים בראש מסך החנות כ**רשימה נפתחת** (`<details>`): לחיצה פותחת, לחיצה נוספת סוגרת. נערכים במסך הנהלים הקיים.
  במכוון אין בנהלים מרווח המחיר (300-500); תוכנות פרוצות אסורות במפורש.
- **מייל לבעלים בסגירת עסקה (`notifyOwnerDealClosed`):** כשהסניף סוגר עסקה (גם בגבייה רגילה וגם בתשלום אונליין) נשלח מייל: סניף,
  לקוח, האפשרות, מחיר סופי, איך נגבה, עמלה, וקישורי החנויות שנמצאו - "להזמין את המחשב ולשלוח לסניף".
- **גבייה ועמלות (סגירת עסקה):** בסגירה הסניף בוחר **מי גובה** — הסניף (מזומן/אשראי/העברה) או הנהלה ישירות.
  `closeDealAction` שומר `collection` ומחשב `commissionILS` לפי `n_store_commission_rules` (`computeDealCommission`,
  `lib/store-commission.ts`: עמלת קטגוריית המחשב + עמלת `accessory` לכל אביזר, או `commissionOverrideILS` אם נקבע).
  **ברירת מחדל: 150 ₪ לכל מחשב (נייד או נייח) ו-20 ₪ לכל אביזר** (סטיק, מקלדת, עכבר, מסך; "מקלדת ועכבר" נספרים כשניים).
  בטופס "בדיקת מלאי" הבעלים רואה את העמלה הצפויה ורשאי לעדכן אותה להזמנה הספציפית לפני השליחה; הסניף רואה אותה
  כבר במסך "יש מלאי - סגירת עסקה". ציוד נלווה אפשרי בנייד ובנייח.
  **עמלה רק כשהסניף גבה.** הבעלים רשאי לתקן עמלה לעסקה בודדת (`adjustCommissionAction`).
  **השפעה על ההתחשבנות:** `computeBranchFinancials` (`lib/branch-accounting-data.ts`) מוסיף ל-`settlementNetToOwner`
  את מה שהסניף גבה (`storeCollectedThisMonth`) ומפחית את העמלה (`storeCommissionThisMonth`) — כלומר הסניף מעביר
  לבעלים **נגבה פחות עמלה**, בדיוק כמו מכירת מחשב (`n_laptop_sales`) אבל עם הניכוי. החודש הוא חודש הסגירה. הנתונים
  נטענים ב-`loadBranchAccountingRawData` (`storeDealsByBranch`, שאילתה על `collection.by == "branch"`), נכנסים לספר
  (`buildBranchLedger`) ולדו"ח החודשי (שורת "חנות סניפים החודש"). זה חל על סניפי השכרות (שם קיים ספר ההעברות);
  `/dashboard/store/commissions` מציג לכל סוגי הסניפים סיכום חודשי (נגבה / עמלה / מועבר) ובו כללי העמלה.
- **בירור מלא + הצעה אחת (2026-11-25):** היועץ מברר את **כל** הפרטים לפני שמציע (הודעות קצרות של 2-3 שאלות). נייד:
  גודל מסך, נפח אחסון, מסך מגע, **תיק**. נייח: **מסך** (גודל באינצ'ים + בקשה מיוחדת כמו מגן עיניים), מקלדת ועכבר,
  **אלחוטי/חוטי**, סטיק/רמקולים. שדות חדשים ב-`StoreSpec`: `monitorInches`, `monitorNote`, `wireless`, `bagInches`, `bagNote`
  (נאכפים ב-`sanitizeSpec`, מוצגים ב-`extrasText`). כשהלקוח קבע את כל הפרטים (`finalOffer`) - מוחזרת **אפשרות אחת בלבד**
  עם **מחיר אחד** (אמצע הטווח, כולל הציוד); אחרת 2-3 אפשרויות עם טווח **כולל** ציוד נלווה (`PriceEstimate.totalFromILS/ToILS`).
  **תיק:** 15 / 15.6 / 16 אינץ' = 50 ₪ קבוע **בלי רווח ובלי עמלה** (`STORE_STANDARD_BAG_ILS`, `lib/store-pricing.ts`; תיק לא נספר ב-
  `accessoryCount`). תיק ל-14" או דגם ספציפי, ומסך מעל 24" או עם בקשה מיוחדת - אין מחיר במחירון (`PriceEstimate.pending`): נשמרים
  בשם על הבקשה והבעלים מתמחר בתשובת המלאי (תיק - בלי רווח). **עלות AI:** ההנחיה ארוכה יותר אבל נשמרת במטמון; השיחה ארוכה
  בכמה תורות (מגבלה קיימת: 20 תורות) - תוספת זניחה.
- **אימות מחיר חי + יושרת המחיר (2026-11-25):** מחירון הסריקה (בסיס + תוספות) יכול לפספס בהרבה, ולכן לפני שמחיר מוצג
  ללקוח (`lib/store-live-price.ts`, `priceOptions`) נעשה חיפוש חי של מודעות אמיתיות (כולל מע"מ) לתצורה המדויקת של האפשרות
  הראשונה; שאר האפשרויות זזות באותו הפרש. סטייה גדולה מהמחירון (מחוץ ל-0.75-1.35) = נבחר **הגבוה** ומסומן "הערכה זהירה"
  (לא מציעים מתחת לשוק). **עלות:** חיפוש אחד (Haiku + חיפוש, כ-5-10 אגורות) לתצורה, **נשמר 24 שעות** ב-`n_store_live_prices`
  (מפתח = hash של `specKey`) - אותה תצורה באותו יום חינם; מוגבל ל-32 שניות, ואחריהן נופלים למחירון. אותו תמחור רץ בשמירת הבקשה
  (המטמון חם - המחיר זהה למוצג). **כללי הצגה:** "כולל" נאמר רק על פריט שמתומחר; פריט בלי מחיר מופיע תחת "לא כלול במחיר (ייבדק
  בנפרד)" ולא מוצג מחיר סופי בהצעה אחת. טקסט חופשי של המודל ("מסך 27 אינץ", "מקלדת אלחוטית") מנורמל לשמות הקבועים ולכן מתומחר
  (`canonicalizeExtras`). מסכים מתומחרים לפי גודל: `monitor` (עד 24"), `monitor27`, `monitor32` ב-`accessoriesLow` (נסרקים לילית,
  ונערכים ב-`/dashboard/store/prices`); בלי מחיר/עם בקשה מיוחדת - "ייבדק".
- **רק מחיר מאומת קובע ביטחון (עדכון):** מודעה **מאומתת** מול דף המוצר (Bug, Ivory, PCIL, Zap נגישים לבדיקה) שבטווח 0.75-1.35 מהמחירון קובעת מחיר ללא הרחבה. מודעה **לא מאומתת** (KSP, PC Online, Noftech חוסמים בדיקה; המחיר עלול להיות ללא מע"מ) משמשת רק כ**רצפה** (לא יורדים מתחתיה), וההערכה מסומנת "זהירה": הטווח מורחב ב-15% ממחיר השוק כלפי מעלה. אין מודעה בטווח - מחירון בלבד + אותה הרחבה (ואם כל המודעות יקרות מהמחירון - לא יורדים מתחת לשוק). מטמון `n_store_live_prices` גרסה v4.
- **אימות מודעות מול דף המוצר:** כל מודעה שהחיפוש מחזיר נבדקת מול ה-HTML של דף המוצר (`inspectPage`, JSON-LD/meta/סכומי ₪): מחיר שאומת - `verified: true`; מחיר שהדף סותר - מוחלף במחיר המובנה של הדף או נפסל; אתר שחוסם בדיקה אוטומטית (403, כמו KSP ו-PC Online) - נשאר `verified: false` ומסומן במייל "לא אומת - ייתכן שהמחיר ללא מע"מ". בתמחור (`priceOptions`) נבחרת המודעה הזולה **בטווח 0.75-1.35 מהמחירון**; אם אין כזו - לא יורדים מתחת לשוק (הגבוה מהשניים) ומסומן "לא ודאי". נקודת אבחון מאובטחת (טוקן הסריקה): `/api/store/price-research?quote=1&kind=desktop&cpu=i5&ram=32&storage=512&monitor=27&wireless=1` ו-`?inspect=<url>`.
- **כיוון מחירים** (`/dashboard/store/overview`, כל מי שיש לו הרשאת חנות): סקירה קבועה בטבלאות - 6 דגמים (נייד/נייח × בסיסי/משרדי/חזק) עם מפרט, למי מתאים וכיוון מחיר, וטבלת שדרוגים וציוד (זיכרון, אחסון, מגע, גודל מסך, מסך נייח, מקלדת ועכבר, תיק) עם מה שכל אחד נותן והתוספת. **בלי AI ובלי עלות**: הטווחים מחושבים מהמחירון היומי באותו חישוב (`estimateRange`) כמו היועץ. אין בה מרווח מפורש - רק טווח הערכה.
- **מייל הלקוח (רשות):** `StoreRequest.customerEmail` - שדה בצ'אט ובטופס (נבדק בפורמט בשרת), מוצג בכרטיס הבקשה, במייל לבעלים ונשלח לנדרים פלוס (`Mail`) בתשלום באשראי.
- **סניף לא משויך:** משתמש עם הרשאת חנות בלי שיוך לסניף **לא נחסם** - הבקשה נרשמת תחת `branchId: "unassigned"` ונראית לו
  ולבעלים (`lib/store-access.ts`, `canAccessStoreRequest`); כדי שהעמלה והדוחות ייפלו על הסניף הנכון יש לשייך אותו ב-`/dashboard/users`.
- **יועץ AI - צ'אט (ברירת המחדל לסניפים כשמוגדר `ANTHROPIC_API_KEY`):** `/dashboard/store/new` נפתח כצ'אט
  (`chat-advisor.tsx`, `advisorChatAction`, `lib/store-advisor.ts`) — **Claude Haiku 5.5, מאמץ נמוך, פלט מובנה**.
  **ממשק כמו וואטסאפ:** שני צדדים (מנהל הסניף והיועץ) עם בועות, שעה, חיווי הקלדה, תשובות מוכנות ללחיצה (`quickReplies`,
  כשהשאלה סגורה), Enter שולח ו-Shift+Enter שורה חדשה, **בלי רענון דף** — רק הצ'אט מתעדכן.
  מנהל הסניף כותב מה הלקוח אומר; היועץ שואל, מבין כוונה לפי המושגים (`n_store_glossary`), מכבד לקוח שלא רוצה
  לענות (לא חוזר על שאלה), ושואל **לכל היותר שני סבבי שאלות** (בסבב הראשון 2-3 שאלות קשורות בהודעה אחת: נייד/נייח, גודל מסך או ציוד, ו"רק לזה או גם לעוד?"; בשני - תקציב ופרטים חסרים; "הכי זול" מדלג על שאלות), ומציע **תמיד 2-3 אפשרויות** (לפי הבקשה / טיפה יותר טוב / חלופה חסכונית), לכל אחת הסבר, **יתרונות (+) וחסרונות (-)**
  וטווח מחיר. **טווחי המחיר מחושבים בקוד** מהמחירון (`estimateRange`) ולא ע"י המודל, ומשמשים רק כהערכה. מה שהלקוח
  קבע במפורש (`lockedFields`) **נאכף בשרת** על כל האפשרויות (`buildOptions`) גם אם המודל סטה. הכפתור "הלקוח מאשר -
  בדיקת מלאי" יוצר בקשה ב-`status: stock_check` עם `createdVia: "chat"` והצעות `source: "ai"`
  (`createChatRequestAction`; המחירים נבנים מחדש בשרת מהמפרט, לא נלקחים מהדפדפן); "שמירה בלי אישור" יוצר `answered`.
  הבעלים רשאי לעדכן הכול בטופס המענה. בלי מפתח — הטופס/השאלון הרגיל (`?form=1` גם כשיש מפתח).
- **מחירון שוק יומי (`n_store_settings/price_guide`, `lib/store-price-guide.ts`, `/dashboard/store/prices`):** הכלל מהבעלים:
  מחיר שוק **נמוך** (ממוצע של חנויות ישראליות בלי מחירים חריגים) של המחשב **המינימלי בלי מערכת הפעלה ובלי תוכנות**,
  **ועוד 300-500 ₪** (`lib/store-pricing.ts`; אביזרים: מסך +100-200, מקלדת ועכבר/סטיק +30-80). המחירון (בסיס נייד/נייח
  לפי i3/i5/i7 + תוספות זיכרון/אחסון/מגע/17" + אביזרים) **מתרענן אוטומטית כל לילה** ב-cron
  (`/api/cron/store-prices`, `vercel.json`, `CRON_SECRET`): Haiku 5.5 + חיפוש ברשת בכלי הבסיסי `web_search_20250305`
  (Haiku 5.5 אינו נתמך בגרסת ה-dynamic-filtering `20260209`; וההגדרה `user_location` עם `IL` **נדחית** ע"י ה-API - לכן לא מוגדרת מדינה, והחנויות הישראליות נקבעות בהנחיה). `mergeGuide` מגן על המחירון: מחיר מחוץ לטווח סביר או שינוי
  של מעל 40% מהערך הקודם **נדחים** והקודם נשמר (ההערות נרשמות ב-`note`). **החלקה:** סריקה בודדת רועשת (בהרצות עוקבות על האתר נראו סטיות של עד 40%), ולכן מחיר קיים זז רק חצי דרך אל הערך החדש, ודרגות חייבות להיות עקביות (i3 <= i5 <= i7) אחרת התוצאה נדחית. כפתור "עדכון המחירון עכשיו" במסך המחירון (`refreshPriceGuideNowAction`) מריץ את אותה סריקה ושומר מיד (בעלים בלבד; חובה
  ללחיצה ראשונה כדי שיהיו מחירים); אפשר גם לערוך ידנית.
  **מה נסרק בכל לילה (cron יומי, `0 3 * * *` UTC - כל לילה, לא כל 3 ימים):** התצורות הקלאסיות (`classicSpecs`: נייד ונייח,
  i3/i5/i7, 8/16GB, 256/512GB) **ועוד תצורות שהסניפים ביקשו, והרשימה גדלה עם הביקוש** (`researchTargets`).
  הביקוש נרשם ב-`n_store_demand` (`recordDemand`: פעם אחת לשיחה בהצעה הראשונה של היועץ, ובבקשה מטופס). כלל ההרחבה:
  **תצורה רגילה** (זיכרון 8/16, אחסון 256/512/1000, מסך 14/15.6) נכנסת לסריקה הקבועה כבר מהבקשה הראשונה, **תצורה חריגה**
  רק מהבקשה השנייה (בקשה נדירה חד-פעמית לא נסרקת כל יום - מחירה נגזר מהחישוב הרגיל), ותצורה שלא התבקשה 90 יום יוצאת.
  תקרה: 12 + אחד לכל 10 בקשות, עד 30. המסך `/dashboard/store/prices` מציג מה נסרק ומה נוסף בגלל בקשות.
  **הסריקה מקבילית** (`scanMarket`): שלוש קריאות ממוקדות לבסיס (נייד / נייח / אביזרים, `ScanFocus`) + קריאה לכל 10 תצורות,
  כך שהיא נכנסת ב-60 שניות גם כשהרשימה גדלה. ההנחיה דורשת מחיר לכל דרגה (i3/i5/i7) ומציינת אתרים ישראליים (KSP, Ivory, Bug, Zap).
  לכל תצורה נשמר מחיר שוק נמוך **מדויק** ב-`specPrices` (מפתח = `specKey`); תצורה עם התאמה מלאה גוברת על חישוב
  הבסיס+תוספות (`estimateMarketLow`). שמירה ידנית בטופס המחירון לא מוחקת `specPrices`.
  **מסלול חלופי בלי עלות API:** `GET/POST /api/store/price-research` (`STORE_INGEST_TOKEN`, בלי המשתנה - כבוי): סשן מתוזמן
  של Claude על המנוי של הבעלים קורא את ההנחיה והתצורות (`GET`), מחפש ברשת ושולח את התוצאה (`POST`) - אותו `mergeGuide`.
  `GET /api/store/price-research?run=1` מריץ את הסריקה המלאה בשרת (עם מפתח ה-API של האתר), שומר, ומחזיר תוצאה מפורטת
  כולל סיבת כשל ו-stack - לבדיקה והפעלה ידנית (גם ע"י Claude דרך credential של הסביבה).
  נדרשת הגדרה חד-פעמית (טוקן ב-Vercel וב-credential של הסביבה, והרשאת רשת לדומיין). הרענון הלילי הרגיל נשאר כגיבוי.
  **הצ'אט מחשב את טווח המחיר מיד, בקוד, מהמחירון** (`estimateRange`) - בלי חיפוש ובלי המתנה (חיפוש חי בכל שיחה היה
  לוקח עשרות שניות ונחתך ע"י מגבלת הזמן של Vercel). תחתית תשובת היועץ מורכבת בקוד: "טווחי מחיר (הערכה...)" + "האם
  הלקוח מעוניין שנתקדם לבדיקת מלאי?". מחירון ריק או בלי בסיס למפרט = "המחיר יימסר אחרי בדיקה" (ולבעלים בלבד מופיע
  אבחון). הסניף אומר ללקוח משפט מוכן עם כפתור העתקה. פעולות AI בדפי החנות מוגדרות `maxDuration = 60`.
- **שאלות חוזרות (חיסכון):** `n_store_faq` (`/dashboard/store/faq`). הודעה קצרה שמתאימה לשאלה **מאושרת**
  (`matchFaq`, מחמיר: כיסוי מילות מפתח, נירמול עברית) נענית **בלי שום קריאה למודל**. 4 שאלות בסיס בקוד
  (אחריות, אנטיווירוס, רישיונות, זמני אספקה). כשהיועץ עונה על שאלה כללית חדשה (`generalQuestion`) היא נשמרת
  ל-`n_store_faq` עם `approved: false` ועד אישור הבעלים לא משמשת לתשובה ישירה. מוני `hits` מראים כמה נענו בחינם.
- **התראות מייל (`lib/store-notify.ts`, Resend):** הבעלים מקבל מייל על **בדיקת מלאי** חדשה ועל בקשה חדשה מטופס;
  הסניף (היוצר) מקבל מייל כשהבעלים אישר מלאי / אין מלאי / יצא משלוח. נמענים: `STORE_NOTIFY_EMAIL` (פסיקים) ואחרת כל
  משתמשי הבעלים. best-effort — אי-הגדרה או כשל לא מפילים את הפעולה.
- **הסניף אוטומטי:** אין בחירת סניף. `resolveBranch` (`actions.ts`) קובע את הסניף לפי שיוך המשתמש המחובר (בעלים = "הנהלה",
  `branchId: "hq"`); משתמש בלי סניף משויך מקבל הודעה ברורה לשייך אותו בטופס המשתמשים. מי יצר את הבקשה נרשם אוטומטית
  (`createdByName`/`createdByEmail`). שם הלקוח רשות ("לקוח ללא שם").
- **קישורי חנויות במייל לבעלים (`lib/store-listings.ts`):** כשסניף מבקש **בדיקת מלאי**, ברקע (`waitUntil` של `@vercel/functions`,
  בלי לעכב את הסניף) רץ חיפוש חי (Haiku 5.5 + חיפוש ברשת) שמוצא עד 3 מודעות אמיתיות בחנויות ישראליות לתצורה שאושרה, במחיר הזול
  האמין. **קישור נכלל רק אם הופיע בפועל בתוצאות החיפוש** (המודל לא יכול להמציא כתובת). התוצאה נשמרת ב-`StoreRequest.listings`
  ונשלחת במייל "בדיקת מלאי" ("אם אין מלאי אצל היבואנים - איפה הכי זול להזמין") ומוצגת בדף הבקשה לבעלים. עלות: כ-5-10 אגורות לבדיקה.
- **תשלום באשראי באתר (נדרים פלוס, `store-payment.tsx`, `startStorePaymentAction`/`confirmStorePaymentAction`):** בשלב "יש מלאי -
  סגירת עסקה" יש אפשרות שלישית "אשראי באתר" לצד "הסניף גובה" ו"הנהלה גובה". אותו iframe ופרוטוקול של מסך החיוב בהשכרות;
  **הסכום ומסלול הסליקה נקבעים בשרת** (`resolveNedarimCreds`: מסלול הסניף, ואחרת המסלול הגלובלי), פרטי כרטיס **לא נשמרים**
  (נשמר רק `StorePayment.transactionId`), והקבלה נוצרת ע"י נדרים. **חשבונאות:** מסלול הסניף עצמו = `collection.by: "branch"`
  (נגבה פחות עמלה, כרגיל); מסלול גלובלי של הבעלים = `by: "owner"` + `commissionToBranch` (הכסף כבר אצל הבעלים, ולכן לא נכנס
  סכום להתחשבנות והעמלה נזקפת לסניף - `dealSettlement`). תשלום במצב בדיקה (Sandbox, לבעלים בלבד) לא משפיע על ההתחשבנות. הבעלים
  רשאי לראות ולבצע גם את שלב הסגירה (לבדיקות). אישור ההצלחה מגיע מה-iframe (כמו בהשכרות) - מומלץ להתאים מול דוח נדרים.
- **איפה סכומי החנות נראים ואיפה לא (הסדר הקבוע):** סכומי חנות סניפים (נגבה / עמלה) משפיעים **רק** על "כמה להעביר" -
  `settlementNetToOwner` (טבלת ההעברות `/dashboard/accounting/mobile`, עמודת "מגיע החודש" ב-`/dashboard/rentals/accounting`, הספר
  והדו"ח החודשי במייל) - ובכל מקום מוצגת הערה מפורשת ("כולל חנות סניפים: נגבה X, עמלה −Y" / "לא נכלל ברווח"). הם **לא** נכנסים לרווחיות
  הניידים (`grossIncomeThisMonth`, `ownerIncomeThisMonth`, `ownerEarnedToDate`, `ownerBalanceToDate`). כשכל הסניפים סולקים דרך נדרים
  של הבעלים (`by: "owner"` + `commissionToBranch`), "כמה להעביר" של הסניף יורד בעמלה × מספר המחשבים, והסכום המלא לא נכנס אליו כלל.
- **שגיאות בפעולות (`lib/action-result.ts`):** ב-production Next.js מסתיר את הודעת כל שגיאה שנזרקת מ-Server Action
  ("An error occurred in the Server Components render..."). לכן פעולות ה-UI בחנות עטופות ב-`guard` ומחזירות
  `{ ok: false, error }` עם הסיבה האמיתית, והדפדפן מציג אותה. פעולה חדשה שמשתמש לוחץ עליה - לעטוף ב-`guard`.
- **שליטה בעלות:** `MAX_USER_TURNS = 20` לשיחה, חלון היסטוריה של 16 הודעות, הנחיות מערכת קבועות במטמון, בלי חיפוש
  ברשת בשיחה, ושאלות חוזרות בלי מודל.
- **בדיקת חיבור AI:** כפתור במסך המושגים (`testAiConnectionAction`) מריץ קריאה מינימלית ל-Haiku ומאמת שהמפתח עובד.
- **עתידי:** מלאי שנרכש (`n_store_inventory`) עם מחירים קבועים מראש, שיחליף את חישוב השוק ואת האישור הידני.

כל הדף הציבורי משתמש באותו `logoUrl` מ-`n_label_settings/default` שמוצג גם בדשבורד (עם
וורדמארק טקסטואלי "אולטרנט" כברירת מחדל כשאין לוגו מוגדר) - אין מסלול לוגו נפרד לחנות ה-AI.

**הגשת הלוגו (`apps/web/lib/branding.ts` + `GET /api/branding/logo`)** — הלוגו שמור
כ-data URI בבסיס 64, ולכן **אף מסך לא משבץ אותו ישירות ב-HTML שלו**. `getLogoSrc()` מחזיר
כתובת קצרה `/api/branding/logo?v=<hash>` שהדפדפן מוריד פעם אחת ושומר בקאש; ה-hash הוא של
תוכן הלוגו, כך שלוגו חדש = כתובת חדשה והמסלול יכול להחזיר `immutable` בלי סכנת קאש ישן.
הקריאה ל-Firestore מקושרת (cache של דקה בתהליך), ו-`updateLabelSettingsAction` קורא
ל-`invalidateLogoCache()` כדי שלוגו שהוחלף יופיע מיד. המסלול ציבורי בכוונה (ה-middleware
מגן רק על `/dashboard/*`) כי הלוגו מוצג גם בעמוד ההתחברות. הדו"ח שנשלח במייל
ממשיך לקבל את ה-data URI הגולמי דרך `getStoredLogo().value` — `logoForEmail` צריך את
הבסיס-64 עצמו כדי לבנות את הצרופה עם `cid:`.

### השקעה — יצחק ברון (`/dashboard/investment`) — perm: investment

טאב אחד ויחיד לבעלים ולמשתמש עם הרשאת `investment` (יצחק ברון, `liit45800747@gmail.com`; מוסיפים אותו במסך
המשתמשים עם תפקיד עובד, בלי סניף, והרשאה "השקעה"). **צפייה** — כל מי שיש לו הרשאה; **עריכה/הוספה/מחיקה** —
בעלים בלבד (נאכף בשרת ב-`actions.ts`). מקור: "הסכם השקעה ושותפות במיזם תוכנה" מ-11.11.2026.

**מבנה ההסכם כפי שמוטמע ב-`INVESTMENT_TERMS`:** תקרת השקעה 200,000 ₪ (80,000 בחתימה, היתרה לפי צורכי
הפיתוח; ההעברה הראשונה עד 10.12.2026 כוללת הוצאות עד אותו יום); רווח נקי חודשי (הכנסות פחות הוצאות תפעוליות
ופיתוח מכירות) מתחלק 75% ליזם / 25% למשקיע; בפירעון ריבית קבועה 9% לשנה על הקרן, עם השלמה עד 13% ללא כפל;
החזר קרן מלא בפירעון מוקדם או בכל יציאה; תקופת חסימה 24 חודשים ויציאה בהודעה של 90 יום; היזם מוסר דוח עד ה-5
בחודש והמשקיע מעביר עד ה-9. קניין רוחני ושליטה אצל היזם.

**המסך:** כרטיסי סיכום (הושקע / נשאר מהתקרה / הוצאות / יתרה בקרן או "ממתין להעברה" / הכנסות / חלק המשקיע שנצבר
ושולם / תשואה שנתית / חסר ל-9% ול-13%), ספר תנועות עם סינון, התחשבנות חודשית והוצאות לפי קטגוריה.
`יתרה בקרן` = הפקדות פחות כל ההוצאות; שלילית = היזם מימן ומחכה להעברה.

**דמי כניסה (80,000 ₪) מול עלויות (2026-12):** המשקיע חייב להעביר גם דמי כניסה של 80,000 ₪ וגם לכסות את
עלויות הפיתוח וההוצאות. כל העברה מסומנת `purpose`: דמי כניסה או עלויות; העברה בלי סימון ממלאת קודם את דמי
הכניסה. המסך והדוח מציגים: דמי כניסה — שולמו X מתוך 80,000; עלויות — סה"כ / שולם / נשאר (או עודף); ו"סה"כ להעביר
היום" = דמי כניסה שנשארו + עלויות שלא כוסו (`InvestmentSummary.totalDue`). ההעברות כולן (כולל דמי הכניסה) נספרות
כהשקעה: מול התקרה, וכקרן שעליה מחושבים 9%/13% — **הנחה לאישור הבעלים**.

**הוספת פעילות:** כפתור אחד, והסוג נבחר בתוך הטופס (העברה / הוצאה / הוצאה חודשית קבועה / הכנסה / תשלום רווחים /
החזר קרן). **הוצאות חודשיות קבועות** — כרטיס משלו עם סה"כ לחודש, והן מופיעות בספר כשורות "חודשית קבועה" (לעריכה
מהכרטיס).

**שליחת דוח (`sendInvestmentReportAction`, owner בלבד):** כפתור "לחץ כאן לשליחת דוח" שולח ליצחק (`INVESTMENT_TERMS.investorEmail`)
מייל HTML מפורט — סיכום וכמה להעביר, כל ההעברות, ההוצאות (כולל הקבועות), ההכנסות, התשלומים, התחשבנות חודשית
וקטגוריות — נכון להיום; נבנה מחדש מהנתונים בכל שליחה (`lib/investment-report.ts`). "שליחה אליי לבדיקה" שולחת
עותק לבעלים בלי לסמן כנשלח. שליחה דרך `lib/mailer.ts` (Resend): בלי `REPORT_FROM_EMAIL` זה מצב בדיקה שמגיע רק
לכתובת של חשבון Resend, והמסך מזהיר על כך.

**קישור להנה"ח הראשית (2026-12) — בלי כפל:** בכל הוצאה (חד-פעמית או חודשית קבועה) בוחרים מה קורה מול הראשי
(`lib/investment-main-sync.ts`): **כבר רשום** (ברירת מחדל, לא נכתב כלום לראשי); **לרשום עכשיו** — הוצאה חד-פעמית
נכתבת ל-`n_ah_expenses`, חודשית קבועה ל-`n_ah_fixed_expenses` (שתיהן `countsToMain: true`), ההפניה נשמרת ב-
`mainSync` על השורה — עריכה מעדכנת את אותו מסמך, מחיקה מוחקת אותו (רק מסמך שהטאב יצר, לעולם לא קיים); **לעדכן הוצאה
חוזרת קיימת בראשי** (`n_recurring_var_expenses`, `scope: "main"`, למשל משכורת) — נכתב סכום לכל חודש שחסר לה,
ולעולם לא נדרס סכום שכבר הוזן. בהוצאה חודשית מקושרת, כל כניסה של הבעלים לטאב ממלאת בראשי את החודש החדש (עד החודש
הנוכחי כולל) — זה העדכון האוטומטי.

**הנחות חישוב (פרשנות, לאישור הבעלים — `lib/investment.ts`):** חלק המשקיע בחודש = 25% מהרווח הנקי החודשי
כשהוא חיובי (חודש הפסד לא נצבר ולא מועבר הלאה); 9%/13% מחושבים שנתית על הקרן המשוקללת-זמן מתאריך כל הפקדה,
בלי ריבית דריבית, והחסר מוצג כ"חישוב מידע" ולא כהתחייבות. הוצאה מסוג `capital` ממומנת מהקרן ואינה מנוכה מהרווח.

### יעדים (`/dashboard/goals`) — owner בלבד

יעד מחזור חודשי לכל סניף וקו עסקי, מול מה שנכנס בפועל באתר. בתפריט הצד ("יעדים", `ownerOnly`).

- **מקור היעדים — קובץ אקסל, לא חיבור חי.** הבעלים מעלה את קובץ היעדים (`importGoalsAction`); הייבוא
  מחפש לשונית עם כותרת "מחזור" ומזהה עמודות לפי שם: "מוצר" (העמודה הראשונה), "מחזור", "רווחיות",
  "מס כיום", "יעד במספר". שורות "סה"כ" ושורות בלי מחזור מדולגות. ייבוא חוזר **מחליף** את כל השורות,
  אבל שורה שהשם שלה לא השתנה שומרת את החיבור שנבחר לה. מחיקה בגיליון המקורי לא נוגעת באתר.
- **חיבור שורה לנתונים** (`linkKind`): לשורה חדשה מוצע חיבור אוטומטי (`suggestLink`) — "חדר מחשבים X" →
  חדר מחשבים, "ניידים X" → סניף השכרות, לפי מילים בשם/מיקום/שם השותף (בי"ש = בית שמש, ק"ס = קרית ספר);
  "משרד שיתופי" → הסניף היחיד או כל הסניפים; "מכירת מחשבים" → `computer_sales`; "ניידים סניפים" (סניפים
  שיוקמו בעתיד) → `new_rentals`; "תוכנה"/"קיוסק" → `inactive`. כשאין התאמה חד-משמעית — "לא נמדד", והבעלים
  בוחר בתיבה. בייבוא חוזר שורה שנשארה "לא נמדד" מקבלת הצעה מחדש.
- **הביצוע** (`loadGoalsBoard`, בזמן קריאה): השכרות = `grossIncomeThisMonth + saleIncomeThisMonth`
  (`computeBranchFinancials`, ברוטו לפני חלוקה עם השותף); חדרי מחשבים = שורות ההכנסה של
  `loadComputerRoomAccounting` (מעקב ידני + מזומן מהקופה); משרד שיתופי = `payments` של הלקוחות לפי החודש;
  `computer_sales` = הכנסות `n_ah_income` מסוג `sale` ("מכירת מחשבים" בכספים); `laptop_sales` = `n_laptop_sales`;
  `new_rentals` = סכום כל סניפי ההשכרות הפעילים **שאף שורה אחרת לא מחוברת אליהם** (סניף חדש נכנס לבד),
  ומחשבים פעילים בהם מול יעד המחשבים; `inactive` = מוצג באפור ולא נכנס לסיכומים. סניף שנמחק / "טרם
  התחיל לפעול" לא נמדד.
- **התצוגה**: "בפועל" = **ממוצע חודשי של שלושת החודשים המלאים האחרונים** (החודש הנוכחי לא נספר — חצי
  חודש לא אומר כלום). מתחת לממוצע מוצג בנפרד "החודש עד כה" (`currentMonthActual`) — מה שנכנס בחודש הפתוח, בלי להיכנס לממוצע.
  **בורר תקופה** (`goals/month-picker.tsx`, `?m=YYYY-MM`): בלי בחירה — ממוצע 3 חודשים; עם בחירת חודש — הביצוע הוא
  אותו חודש וההשוואה תמיד מול החודש שלפניו (`loadGoalsBoard(month)`). רק רמת חודש, כי חדרי מחשבים ומשרד שיתופי
  נרשמים לפי חודש; יום/שבוע קיימים רק בדוחות ההשכרות.
  טופס ההכנסה החודשית בהנה"ח חדרי המחשבים נפתח כברירת מחדל על **החודש האחרון שנסגר** (`lastClosedMonth`) ולא על
  החודש הנוכחי, כי רוב ההזנות הן של החודש שעבר והוא זה שנכנס לממוצע. בסניף שנפתח בתוך החלון (`openedAt`/`founded`) סופרים רק מחודש הפתיחה, ומציינים כמה
  חודשים נספרו. לכל שורה — יעד (לחיצה לעריכה), בפועל, פס התקדמות (ממוצע ÷ יעד; עומד ביעד ≥100% / קרוב ≥80% /
  מאחור), **מגמה** — חץ עלייה/ירידה/יציב לפי השינוי בין ממוצע 3 החודשים האחרונים לממוצע 3 החודשים שלפניהם
  (סף ±5%; "חדש" כשאין עם מה להשוות), מחשבים פעילים מול יעד המחשבים, ויעד הרווחיות לעיון. למעלה: סך
  הממוצע מול יעד השורות הנמדדות, כמה שורות עומדות ביעד, כמה בעלייה/בירידה, וכמה שורות לא נמדדות.

### בדיקת נתונים — שאריות מהעבר (`/dashboard/maintenance`) — owner בלבד

המערכת יושבת על ה-DB של `app.html` **בלי מיגרציה**, וכל מסך במודולים מסנן לפי הסניף
הנבחר. לכן רשומה שה-`branchId` שלה מצביע על סניף שנמחק, על סניף מסוג אחר או על מסמך
שכבר לא קיים **נופלת מכל המסכים** — אבל ממשיכה להיספר בדיוק במקומות שלא מסננים:
כרטיסי ההתראות בדף הבית ו-`loadMainLedger`. זה מייצר את המצב הגרוע ביותר בתוכנת ניהול —
**התראה על כסף בלי שום מסך שאפשר לראות או לתקן בו את המקור** — ולכן קיים המסך הזה.

`lib/leftovers.ts` (`loadLeftovers`) סורק וקובץ לארבע קבוצות, ולכל שורה: מה זה, **למה**
אף מסך לא מציג אותה, וכמה כסף מעורב (כולל אם הוא נספר בהנה"ח הראשית):

| קבוצה | מה נבדק |
| --- | --- |
| השכרות משרד שיתופי ללא סניף פעיל | `n_cw_clients` שה-`branchId` שלהן אינו סניף `coworking` חי. קישור למסך העמדות, ששם אפשר לשייך אותן |
| הוצאות קבועות משתנות בלי מסך | `n_recurring_var_expenses`: scope `rentals` (אין מסך שמציג אותו כלל), scope `computers`/`coworking` עם סניף שאינו חי, סניף שני במשרד השיתופי (המסך מציג רק את הראשון), ו-scope לא מוכר. scope `main` תמיד גלוי ולכן אינו שארית |
| הוצאות על סניף שלא קיים | `n_fixed_expenses` / `n_var_expenses` עם `branchId` חסר, מחוק או לא קיים. סנטינלי הוצאה משותפת (`shared-*`) אינם שארית |
| עמדות ללא סניף פעיל | `n_cw_stations` של סניף שאינו משרד שיתופי חי |

**מחיקה**: `deleteLeftoverAction` מוגבל לבעלים **ולרשימת קולקשנים סגורה**
(`LEFTOVER_COLLECTIONS`), כדי שהמסך לא יהפוך למחיקה כללית לפי מזהה. האישור בדפדפן חוזר
על הערת הכסף, כי מחיקה של שורה שנספרת בראשי היא החלטה חשבונאית ולא ניקיון. **אין כאן
שום מחיקה אוטומטית** — הדוח מציג, ההחלטה אנושית. הכניסה היא אריח "בדיקת נתונים" בדף
הבית, שמוצג לבעלים בלבד.

### מודולים רוחביים
- **משתמשים** (`/users`) — ניהול משתמשים והרשאות (owner).
- **סניפים** (`/branches`) — ניהול סניפים כללי.
- **תפעול** (`/operations`) — משימות שבועיות/חודשיות (עדכון המלאי V/X מוסתר מ-2026-10-15, הנתונים נשמרים).
- **דף הבית** (`/dashboard`) — ארבע קוביות הכסף (למי שיש `accounting`) נקראות מ-`loadMainLedger`, אותו מקור של
  `/dashboard/accounting`: "הכנסות/הוצאות עד היום" = `ledger.totals` (המצטבר), "החודש" = `ledger.thisMonth`. עד 2026-10
  "עד היום" סכמו רק שורות שתאריכן היום, ולכן הראו כמעט תמיד 0.

---

## 9. אינטגרציות חיצוניות

- **Firebase / Firestore** — מסד הנתונים. גישת אדמין דרך `lib/firebase-admin.ts`
  (web) ו-`firebase.service.ts` (api). פרויקט: `ultranet-e94aa`.
- **Claude (Anthropic API)** (`lib/help/assistant.ts`, `@anthropic-ai/sdk`) — העוזר החכם של מרכז העזרה. מודל `claude-opus-5-5` במאמץ `low`,
  המדריך ב-system prompt עם prompt caching, ו-`fallbacks: "default"` (חזרה אוטומטית למודל חלופי אם שאלה תמימה נחסמת בטעות).
  אופציונלי לחלוטין: בלי `ANTHROPIC_API_KEY` מרכז העזרה עובד במצב שאלות נפוצות.
- **Nedarim Plus** (`lib/nedarim.ts`) — סליקה ישראלית.
  `resolveNedarimCreds(branchId?, routeId?)`: אם ניתן `routeId` מפורש (מסלול
  ה-`collectionRouteId` שנשמר על לקוח השכרות מסוים) הוא המקור היחיד — נכשל
  (`null`) ולא נופל חזרה אם המסלול לא תקין, כדי לא לחייב טעות בטעות דרך עסק
  לא נכון. אחרת: קודם מסלול משויך לסניף (`branch.collectionRouteId`), אחרת
  מסלול גלובלי (`branchScope === null`) כברירת מחדל של הבעלים.
  `listNedarimRoutes()` מחזירה את כל המסלולים המחוברים (לבחירת עסק בממשק, ראו
  `defaultForNewCards` למטה). חיוב דרך `/api/rentals/charge` ו-`lib/collection-charge.ts`.
  שמירת טוקן בלבד, לא כרטיס.
- **Resend** — מותקן כתלות (`apps/web/package.json`) אך **לא בשימוש כרגע בשום
  מקום בקוד** - זמין לשימוש עתידי.
- **EmailJS** (`@emailjs/browser`) — שליחת קודי התחברות/אימות מכשיר מהלקוח
  (`login/email-code-form.tsx`, `verify-device/verify-device-form.tsx`). זו
  שיטת שליחת המיילים היחידה הפעילה כרגע במערכת.
- **EZcount** (`lib/ezcount.ts`) — הפקת קבלות (מסמך מסוג 400, ללא מע"מ) ושליחתן
  אוטומטית במייל ללקוח. `resolveEzcountCreds(branchId)` פותר creds (מפתח API +
  developer_email) מ-`n_collection_routes` לפי אותו דפוס resolve-per-branch
  של `resolveNedarimCreds` (מסלול ספציפי לסניף → מסלול גלובלי `branchScope
  === null`). `createEzcountReceipt(...)` שולח ל-`api.ezcount.co.il/api/createDoc`.
  מופעל אוטומטית אחרי חיוב אשראי מוצלח (`/api/rentals/charge`), וגם ידנית עבור
  תשלומי מזומן/העברה דרך `issueCashReceiptAction`.
- **מסלולי גבייה** (`n_collection_routes`) — הפשטה מעל ספקי סליקה
  (`nedarim_plus` / `tranzila` / `cardcom` / `payplus` / `meshulam` / manual)
  וספקי קבלות (`ezcount` / `icount` / `green_invoice`), כולל יעד הפקדה ועמלות.
  **חשוב:** מלבד `nedarim_plus` (סליקה בפועל) ו-`ezcount` (הפקת קבלות בפועל),
  שאר הספקים (גם לסליקה וגם לקבלות) עדיין placeholder בלבד - `chargeViaRoute`
  לא מבצע קריאת API אמיתית עבורם, רק רישום הנה"ח מדומה.
  שדה `defaultForNewCards` (boolean, רשות) מסמן מסלול נדרים פלוס יחיד כברירת
  מחדל לשיוך כרטיסים **חדשים** של לקוחות השכרות (וגם לחיובים חד-פעמיים ללא
  טוקן) — נערך דרך תיבת סימון בטופס המסלול (`/dashboard/accounting/routes`).
  משמש כדי לנתב הכנסות חדשות לעסק מסוים בלי לגעת בכרטיסים שכבר נשמרו: כרטיס
  קיים תמיד ממשיך להיגבות דרך המסלול שהוא נוצר תחתיו (`RentalClient.collectionRouteId`,
  ראו סעיף 6), בעוד שכל כרטיס/חיוב חדש נופל כברירת מחדל למסלול המסומן, עם
  אפשרות לבחור מסלול אחר בממשק בזמן השמירה/החיוב.

### PWA — התקנה כאפליקציה (טאבלט / מולטימדיה ברכב)

`apps/web` הוא Progressive Web App מלא. אין קוד native נפרד — אותו Next.js
app שרץ בדפדפן ניתן ל"התקנה" כאפליקציה עם אייקון ומסך standalone (בלי סרגל
דפדפן) על טאבלט, ועל כל מערכת מולטימדיה ברכב שמריצה Android אמיתי (כמו רוב
יחידות ה-head unit שמאפשרות התקנת APK חיצוני) — **דרך אותו APK עטיפה אחד**,
לא פיתוח נפרד.

- `apps/web/public/manifest.webmanifest` — שם/אייקונים/צבעי מותג/`display:
  standalone`. `start_url` הוא `/dashboard`.
- `apps/web/public/icons/` — סט אייקונים (192/512/512-maskable/apple-touch),
  פלייסהולדר בצבעי המותג (`teal`/`ink`) עד שיוחלף בלוגו אמיתי.
- `apps/web/public/sw.js` + `apps/web/app/pwa-register.tsx` — Service Worker
  ורישומו. אסטרטגיה: **network-first** לניווט/דאטה (כדי שכל דיפלוי יתעדכן
  מיידית כשיש חיבור), **cache-first** רק לנכסים סטטיים עם hash
  (`/_next/static/...`). ה-cache מנוקה בכל `activate` כך שאין דליפת גרסה ישנה.
  כשמזוהה Service Worker חדש (=דיפלוי חדש) והוא הופעל, הלקוח מרענן את העמוד
  אוטומטית.
- `apps/web/next.config.mjs` — `headers()` ל-`/sw.js` ול-`/manifest.webmanifest`
  עם `Cache-Control: no-cache` כדי שדפדפנים תמיד יבדקו גרסה עדכנית.
- **התקנה בפועל**: בדפדפן (Chrome/Edge) על הטאבלט → "התקן אפליקציה" /
  "הוסף למסך הבית". לחבילת APK אמיתית (להתקנה על מולטימדיה ברכב או פרסום
  ב-Play Store) יש לעטוף את ה-PWA ב-**TWA** (Trusted Web Activity, בכלי
  `@bubblewrap/cli`) שמצביע על הדומיין הפרודקשן החי — זו רק "מעטפת" תצוגה,
  אין קוד native ללוגיקה. יש פלייסהולדר ב-
  `apps/web/public/.well-known/assetlinks.json` שיש להשלים עם ה-SHA256
  fingerprint האמיתי של מפתח החתימה לפני build ה-TWA (ראה הערות בקובץ).
- **עדכונים**: כל עוד מתקינים דרך PWA/TWA (ולא build native עצמאי), כל
  דיפלוי ל-production משפיע אוטומטית על מה שמותקן בטאבלט/ברכב — אין צורך
  בהתקנה מחדש.

---

### שדרוג מצטבר v2 (2026-10) — דף הבית

דף הבית נבנה מחדש לפי ההמחשה שאושרה (סעיף 1), באותם צבעים וגופן של האתר:
- ברכה ותאריך בשורה קטנה (`home-clock.tsx`, בלי שעון שניות); תזכורת הדו"ח החודשי נשארה.
- פעולות מהירות: השכרה חדשה, איתור השכרה/החזרה (rentals), הכנסה והוצאה (בעלים).
- "מחשבים מושכרים כעת" — מספר בלבד, מחשבים בלבד (`kind == "laptop"`), לחיץ למסך ההשכרות.
- "נכנס עד היום" / "הוצאתי עד היום" / "הפרש", ותחת כל אחד הסכום של החודש — מ-`loadMainLedger`
  כמו קודם, **לבעלים בלבד** (עד 2026-10-15 הוצגו לכל מי שיש לו `accounting`, למרות שההנה"ח עצמה
  חסומה בפניו — החלטת יוני).
- "דורש טיפול": הוצאות קבועות משתנות שחסר להן סכום, חובות השכרות (מספר + סכום), תשלומי משרד
  שיתופי חסרים — מספרים לחיצים בלבד, בלי רשימות ארוכות. כרטיס עדכון הסכומים נשאר למטה.
- משימות (duxus): "משימות ליוני" פתוחות/דחופות, השבוע נבחרו/הושלמו, והתקדמות הסלעים של הרבעון —
  `lib/home-tasks.ts`, **קריאה בלבד** דרך אותם טוענים של מסכי המשימות. כשהמקור לא נטען מוצגת
  הודעה ולא 0. שבוע ורבעון לא מחוברים לסך אחד (חפיפה מכוונת).
- הוסרו: "משימות לטיפול"/"התראות" (0 קבוע), כרטיס המלאי, רשימת המחשבים המושכרים ואריחי
  הקטגוריות (עברו לתפריט הצד).

**מסך ההשכרות:** חיפוש (שם, טלפון **או מספר מחשב**) + "השכרה חדשה" בראש, אחריהם ריבועי הציוד,
ואז פעילות → חובות → היסטוריה. סינון פעיל מוצג עם "הצג הכול". **לקוחות:** כפתור העתקה ליד טלפון
ומייל (`components/copy-button.tsx`), ומסנן "נוספו לאחרונה (30 יום)" לפי `createTime` של מסמך
הלקוח ב-Firestore (נתון אמיתי; אין לקוחות שדה תאריך). **מחשבים:** סינון רגיל/גרפיקה וחיפוש מספר
מחשב או סים (מחשב ותיק בלי `isGraphics` מזוהה לפי השם).

**שלב 3 (2026-10-15):**
- **חיפוש כללי** בכותרת (`global-search.tsx`, `search-actions.ts`): לקוחות, ציוד, סניפים (בעלים) ומשימות ליוני,
  מסונן בשרת לפי אותו כלל של המסך שהקישור פותח; קיצור "/" (רק כשלא מקלידים בשדה). קריאה בלבד.
- **כרטיס צפייה לסניף השכרות** (`rentals/branches/[id]`): שותף, מצב, ציוד, שבעת השלבים וקישורים ישירים;
  העריכה עברה ל-`[id]/edit` (אותו טופס ואותן פעולות).
- **השכרה חדשה:** מצב תקנון/פיקדון והערה בולטת של הלקוח שנבחר; החזרה משוערת; בדיקת ציוד במסירה; פריטים נוספים
  באותה מסירה. **החזרה:** בדיקת ציוד בהחזרה.
- **"נהלים והדרכות"** (`/dashboard/tutorials`, בתפריט "כלים וניהול"): חיפוש וסינון סוג/תחום; נהלים בתוקף שהמשתמש
  רשאי לראות, וצפייה בהם ב-`tutorials/procedures/[id]` גם בלי מודול המשימות. ניהול הנהלים נשאר ב-`duxus/procedures`.
- **משתמשים:** טבלה קצרה עם חיפוש וסינון תפקיד, הרשאות נפתחות בלחיצה; לפני שמירת עריכה — פירוט "נוסף/הוסר".
- **ניידים:** תקציר רווחיות החודש האחרון שהסתיים (`month-summary.tsx`) — אותם נתונים של טבלת המעקב, ממוין לפי
  צורך בטיפול, השוואה לחודש קודם רק כששניהם ניתנים לחישוב, "לא ניתן לחשב" במכנה אפס, החודש הנוכחי "בתהליך".
- **משרד שיתופי:** שם השוכר על משבצת העמדה.

**שלב 4 (2026-10-15):**
- **מכנה הרווחיות = מחשבים שקולים** (ראו סעיף ניידים) וממוצע משוקלל; סטיק של מחשב בתיקון לא מושכר בנפרד.
- **ניידים:** עמודת "ניצול ציוד" בתקציר החודש (ימי השכרה ÷ ימי זמינות, `utilizationInMonth` — לא משפיע על כסף),
  וגרף השוואת 2–3 סניפים (`branch-compare-chart.tsx`) — אותה נוסחה, חודש חסר = רווח בקו, החודש הנוכחי חלול,
  ותצוגת טבלה.
- **בורר סניפים** (`components/branch-picker.tsx`, `lib/branch-selection.ts`): אחד/כמה/כולם/ניקוי, נשמר ב-`?b=`,
  והשרת מסנן רק בתוך רשימת המותרים. כרגע במסך ההשכרות (בעלים).
- **הנה"ח ראשית:** "תקציר לפי תקופה" (החודש, הקודם, השנה, הכול) — אותן שורות של הסה"כ, מסוננות לפי חודש.

**שלב 4 — מסמך המשך סעיפים 50, 39, 40:**
- **תבנית פתיחת סניף (50):** `/dashboard/rentals/branches/templates` (בעלים, `requireOwner`; קישור "תבניות פתיחה"
  ברשימת הסניפים) — יצירה/עריכה של רשימת צעדים, כולל הדבקת רשימה מתוך נוהל קיים (כל שורה = צעד). "שמירה ואישור"
  ממלא `approvedBy/At`; "הוצאה משימוש" במקום מחיקה. **החלה** — רק מכרטיס הסניף (`rentals/branches/[id]`), ורק לסניף
  השכרות פתוח **שאין בו אף רשומה ב-`n_rentals`**; סניף ותיק לא מקבל אפשרות החלה. `applyBranchTemplateAction` בודק
  בשרת את כל התנאים, ו**מעתיק** כל צעד למשימה חדשה ב-`n_personal_tasks` ("משימות ליוני") באותה צורה בדיוק של משימה
  רגילה (`lib/personal-task-doc.ts`, משותף ל-`createPersonalTaskAction`) + `branchId`/`templateId` + רישום יומן
  `create` ב-`n_task_activity`. התבנית לא משתנה בהחלה ועריכתה לא נוגעת במשימות שנוצרו. "כבר הוחלה" מזוהה
  מהמשימות עצמן (`branchId` + `templateId`, לא מחוקות) — החלה חוזרת דורשת אישור מפורש שני. ההחלה מוגבלת
  לבעלים; היא אינה נבדקת מול רשימות הגישה של "משימות ליוני" (המשימות נכנסות לרשימה של יוני ממילא). כרטיס
  הסניף מציג את המשימות שנוצרו מתבנית ואת הסטטוס שלהן.
- **סיור אחרי שדרוג (39):** `app/dashboard/upgrade-tour.tsx` — כרטיס חד־פעמי בדף הבית, "הבא/הקודם/דילוג/סיום".
  הצעדים נבנים בשרת לפי מה שהמשתמש רואה (תפריט צד, חיפוש "/", סדר מסך ההשכרות וניסוח כפתור ההחזרה — למי שיש
  `rentals`, נהלים והדרכות, בדיקת קבלה — לבעלים). הסגירה נשמרת ב-`localStorage` לפי מייל + גרסת סיור
  (`ultranet.tour.v2-2026-10:<email>`) — **אין כתיבה ל-DB**. גרסה חדשה של הסיור = שינוי הקבוע `TOUR_VERSION`.
- **בדיקת קבלה (40):** `/dashboard/maintenance/acceptance` (בעלים, `requireOwner`; קישור ממסך "בדיקת נתונים") —
  רשימה סטטית לפי סעיף 14 פריטים 5–7 באפיון הבסיס: השוואת רשומות/סכומים, השכרה ללקוח קיים/חדש, החזרה ללא תשלום
  ועם כל אמצעי, מחירון (פעילה/חדשה/היסטורית), תיקון, העברה חודשית/רב־חודשית, הוצאות חוזרות, והרשאות בעל סניף
  (חיפוש/קישורים/יצוא/תוכן). אזהרה בולטת: **בלי עסקאות דמה בנתוני אמת**. המסך לא קורא ולא כותב נתונים; הסימונים
  ב-`localStorage` בלבד (`ultranet.acceptance.v1:<email>`).
**מניעת דריסה בעריכה מקבילה (מסמך המשך, פריט 37):** בלי שדה חדש במסד הנתונים. הגרסה היא `updateTime`
— מטא-דאטה ש-Firestore מעדכן בכל כתיבה. הדף מעביר לטופס `updateTime.toMillis()` כשדה נסתר `loadedAt`
(`lib/edit-conflict.ts`, `components/edit-conflict-guard.tsx`), והפעולה בשרת קוראת את המסמך מחדש: אם הוא
חדש *ממש* מ-`loadedAt` — לא נכתב כלום, מוצגת ההודעה "הרשומה שונתה על ידי מישהו אחר…", והטיוטה שהמשתמש
שלח נשמרת ב-localStorage של הדפדפן (מפתח לכל רשומה, תפוגה שבוע) עם כפתור "שחזור הטיוטה" אל תוך הטופס שמציג
את הגרסה העדכנית. אין מיזוג אוטומטי, בטח לא של סכומים — המשתמש בודק ושומר שוב. בלי `loadedAt` (דף ישן)
ההתנהגות כמו קודם. חל על: עריכת לקוח השכרות (`updateClientAction`), עריכת מחשב (`updateLaptopAction`;
הבדיקה על מסמך המחשב בלבד, לא על הסטיק המקושר), עריכת סניף השכרות (`updateRentalBranchAction`), וחלונות
עריכת הוצאה קבועה/חד-פעמית בהוצאות ההשכרות (`updateFixedExpenseAction`/`updateVariableExpenseAction` מחזירות
`{ conflict: true }`; בחד-פעמית הבדיקה קודמת למחיקת ההוצאה המקושרת בספר הראשי). כל כתיבה למסמך נחשבת שינוי
(גם פעולה אוטומטית); פעולות של המשתמש עצמו באותו דף שמרעננות אותו (שמירת כרטיס, סגירת סניף) מעדכנות את
הגרסה בטופס ואינן נחשבות התנגשות. אבני הדרך ומשימות ליוני כבר נעולות לפי `updatedAt` — ללא שינוי.

**בחירת עמודות בטבלה (פריט 33):** תפריט "עוד" קטן ליד הטבלה (`components/column-chooser.tsx`) ובו "עמודות" —
העדפה אישית ב-localStorage בלבד (`ultranet-columns:<טבלה>`), שום דבר לא נמחק או נשמר בשרת. מוצעות רק
עמודות שהטבלה כבר מציגה למשתמש (סניף לבעלים, חיוב למי שמורשה לחייב), ועמודת השם/הלקוח והפעולות תמיד
גלויות. חל על: השכרות פעילות (`manage/rentals-lists.tsx` + `active-rental-row.tsx`), טבלת הלקוחות
(`clients/clients-table.tsx`) ורשימת המחשבים (`laptops/laptops-list.tsx`).

המיפוי המלא, הממצאים, ההחלטות והסטטוס של כל סעיף: `docs/upgrade-v2-mapping.md`.

## 10. עקרונות מפתח והחלטות ארכיטקטורה

- **אין מיגרציית דאטה.** ה-DB נשאר Firestore בדיוק כמו ב-`app.html`. אין שינוי
  סכימה, אין העברת נתונים. `app.html` הישן ממשיך לרוץ במקביל עד שהמערכת החדשה
  תבשיל.
- **מקור אמת אחד לטיפוסים** — `packages/shared-types`. כל שינוי שדה/קולקשן
  מחייב סנכרון עם ה-DB ועם `app.html`.
- **הרשאות בצד שרת** — כל מודול נשען על `requireModuleAccess` / `requireOwner`;
  אין להסתמך על הסתרת UI בלבד.
- **בטיחות תשלומים** — אין לשמור נתוני כרטיס מלאים; רק ארבע ספרות אחרונות,
  תוקף וטוקן שער.
- **קוד-סניף `"all"`** — לבעלים; מסמן ראייה חוצת-סניפים.
- **שתי שאלות נפרדות על כל שקל** — "על מי הוא נופל בסניף" (`paidBy`/`owedBy`/`ownerPct`)
  ו"האם הוא נכנס לספר הראשי" (`countsToMain`). הראשונה היא חשבון מול שותף, השנייה חשבון של
  העסק מול עצמו. כשהשנייה נגזרה מהראשונה, כל מסך גזר אותה אחרת — ומכאן כל המנגנונים שנמחקו.
- **הספר הראשי הוא סכום, לא נגזרת** — `/dashboard/accounting` סוכם את השורות שסומנו, ולא
  מסיק דבר. אין מראות, אין ספרים מקבילים, ואין מה שיכול לסטות; ולכן גם אין צורך במסך שבודק
  בדיעבד למה שני מספרים לא הסתדרו.
- **`undefined` הוא `false`** — דגל חדש נפתח על דאטה קיים במצב הכי שמרני. שום סכום ישן לא
  מופיע בשורה התחתונה בלי שמישהו אמר במפורש שהוא שייך, בטופס שבו ההוצאה נרשמת.
- **"לא קרה" ו"לא נרשם" הם לא אותו דבר** — חודש בלי סכום בהוצאה קבועה משתנה, ותא ריק בטבלת
  הרווח-פר-מחשב, נשארים ריקים ולא אפס. אפס הוא תשובה; ריק הוא שאלה פתוחה, וזו כל התועלת
  של שני המסכים האלה.
- **סינון במקום מיגרציה** — כשמודל משתנה, הדאטה הישן נשאר במקומו ומוקרן/מסונן בזמן קריאה
  (`RETIRED_RATE_KEYS`, `isRetiredRate`, `lib/tx-data.ts`). זה הפיך, ולא נוגע בספרים אמיתיים
  של העסק.
- **היסטוריה לא נערכת, מוסיפים לה** (פרק טו׳) — מחשבים שנוספו הם תנועה חדשה בתאריך, הוצאה
  שנגמרה מקבלת תאריך סיום, מחיר שהשתנה פותח גרסה חדשה, וסניף שנסגר מקבל תאריך סגירה.
  **אם קיימת פעולה שמשנה מספר של חודש שכבר עבר — היא באג**, לא משנה כמה היא נוחה.
- **פריט אף פעם לא נמחק** — הוא רק משנה סטטוס. מחיקה שוברת את מאזן כלל 4 וגם מוחקת את הידיעה
  שהופסד שם כסף.
- **מנהל הסניף מזין עובדות, לעולם לא תנאים** (פרק יד׳) — כמה, על מה, מתי והקבלה הן עובדות
  שרק הוא יודע; מי נושא בעלות נגזר מ-`Branch.expensePolicy` ואינו שדה שהוא רואה.
  **הכלל הזה עדיין לא מיושם במסך שעובד** — ראו פרק יד׳ למטה.

---

## 11. מפת קבצים מרכזיים

| נתיב | תפקיד |
|------|-------|
| `packages/shared-types/src/index.ts` | כל טיפוסי הדומיין / סכימת Firestore |
| `apps/web/lib/perms.ts` | שערי הרשאה (`requireModuleAccess`, `requireOwner`) |
| `apps/web/lib/nav-items.ts` | הגדרת ניווט + סינון לפי הרשאה |
| `apps/web/lib/auth.ts` | NextAuth (3 providers, סנכרון JWT) |
| `apps/web/lib/firebase-admin.ts` | אתחול Firebase Admin (web) |
| `apps/web/lib/nedarim.ts` | פתרון creds ל-Nedarim Plus לפי סניף |
| `apps/web/lib/rental-pricing.ts` | לוגיקת תמחור השכרות |
| `apps/web/lib/collection-charge.ts` | לוגיקת חיוב/גבייה |
| `apps/web/lib/branch-accounting*.ts` | חישובי הנה"ח והתחשבנות סניפי השכרות |
| `apps/web/lib/branch-ledger.ts` | בניית היסטוריית התחשבנות מלאה פר-סניף עם יתרה מצטברת; מזין את טבלת ההעברות ב-`/dashboard/accounting/mobile`. פעולות הסימון עברו ל-`accounting/mobile/transfer-actions.ts`; `/dashboard/rentals/ledger` נשאר `redirect` בלבד |
| `apps/web/lib/branch-transfer-rows.ts` | שורת ההתחשבנות של סניף בחודש נתון (יתרה, צריך להעביר, הועבר, קבלה) — המקור המשותף לטבלת ההעברות המצומצמת ולטבלה הרחבה שנפתחת בחלון, כדי ששתיהן לא יראו שני סכומים לאותו סניף |
| `apps/web/lib/computer-room-accounting.ts` | חישובי "השקעה מול רווח" פר סניף חדר מחשבים. כולל `branchMonthlyIncomeRows()` — מה שכבר רשום לכל סניף בכל חודש, לטופס ההזנה החודשי. ההשקעה נקראת משכבת הנכסים כשקיימת שם, ונופלת ל-`Branch.setupCost` רק כשלא; כולל `payback` — כמה מההשקעה כבר חזרה, `setupBreakdown` — פירוט ההקמה לחלון שנפתח מהקובייה, ו-`monthlyFlow` — הוצאות והכנסות חודש-חודש לגרף (הוצאה קבועה נפרסת על כל חודש שהייתה פעילה בו, חד-פעמית נזקפת לחודש התאריך שלה, והקמה לא נכנסת) |
| `apps/web/app/dashboard/coworking/` | המסך המאוחד "סניפים ועמדות": ארבעה ריבועים 1–4 בימין וקוביית הסניף בשמאל (`branch-tile.tsx`), שורה אחת לכל עמדה, וסימון תשלום חודשי שנרשם ישירות בהנה"ח הראשית. `station-actions.ts` הוא הבעלים היחיד של המנויים והתשלומים (כולל `updateStationRentalAction` — "עריכת פרטים"); `rent-station-button.tsx` ו-`rental-edit-button.tsx` הם החלונות שהחליפו את הטפסים הפרושים; `rental-history.tsx` הוא ההיסטוריה כטבלה שנפתחת ונסגרת (ומשמש גם לסעיף "השכרות ללא סניף פעיל"); `accounting/add-expense-button.tsx` הוא חלון הזנת ההוצאות של המודול |
| `apps/web/lib/edit-conflict.ts` + `apps/web/components/edit-conflict-guard.tsx` | מניעת דריסה בעריכה מקבילה לפי `updateTime` של המסמך (שדה נסתר `loadedAt`), ושמירת/שחזור טיוטה מקומית — ראה "שדרוג מצטבר v2" |
| `apps/web/components/column-chooser.tsx` | בחירת עמודות אישית לטבלה (localStorage, תפריט "עוד") |
| `apps/web/components/setup-cost-field.tsx` | שדה עלות ההקמה בטופס סניף (חדרי מחשבים **ומשרד שיתופי**): מציג את הסה"כ, וכפתור פותח חלון צד להוספת שורה לכל הוצאה (`Branch.setupItems`) ולסימון אם ההקמה נכנסת לראשי. הסה"כ תמיד מחושב מהשורות, לא מוקלד |
| `apps/web/lib/expense-shared-scope.ts` | סנטינלים `SHARED_RENTALS_BRANCH_ID`/`SHARED_COMPUTERS_BRANCH_ID`/`SHARED_COWORKING_BRANCH_ID` להוצאות משותפות לכל הסניפים |
| `apps/web/lib/multi-branch-expense.ts` | פיצול הוצאה חד-פעמית בין כמה סניפים לפי אחוז הבעלים (`splitMultiBranchExpense`). מודול טהור - גם טופס ה-client וגם החישוב בשרת מייבאים אותו |
| `apps/web/lib/branch-month-report.ts` | בניית הדו"ח החודשי לסניף ורינדורו ל-HTML עצמאי (טבלאות + inline styles, בשביל Gmail/Outlook) |
| `apps/web/lib/branch-report-recipients.ts` | לאיזו כתובת נשלח הדו"ח של כל סניף - `Branch.partnerEmail` ואז המשתמש התואם ב-`n_users` |
| `apps/web/lib/mailer.ts` | שליחת HTML במייל מהשרת דרך Resend, כולל תמונות inline (`cid:`); בלי `RESEND_API_KEY`/`REPORT_FROM_EMAIL` מחזיר שגיאה מוסברת במקום ליפול |
| `apps/web/lib/email-logo.ts` | הפיכת הלוגו השמור (data URI) ל-inline attachment עם `cid:` - כי Gmail/Outlook מסירים תמונות `data:` |
| `apps/web/lib/branch-report-send.ts` | בניית מייל הדו"ח (מקור אמת אחד לכל הנתיבים) ושליחה חודשית לכל הסניפים, כולל דילוג על מה שכבר נשלח (`reportSentAt`) |
| `apps/web/lib/tx.ts` | שכבה 1 — טהור: קבועי `nature`/`node`, נירמול פיצולים לשקל (`normalizeAllocations`), פריסת `recurring` בזמן קריאה, ובניית תנועה (`buildTransaction`). נצרך גם ע"י קומפוננטות לקוח |
| `apps/web/lib/tx-data.ts` | **מודל הקריאה המאוחד**: `n_tx` + הקרנה של שש הקולקשנים הישנות לאותה צורה, בלי מיגרציה. מזהה בבואות ומוציא אותן מהמודל, ומסווג העברות מהשותף כ-`transfer` ולא כהכנסה. מקרין גם שורת `revenue_share` אחת לכל (אדם, סניף, חודש) — האחוזים שאני מעביר, כיציאה תפעולית, אחרת הספר הראשי היה סופר כרווח כסף שמעולם לא נשאר בכיס |
| `apps/web/lib/assets.ts` | שכבה 2 — טהור: אילוץ החשבונית (`validatePurchase`), פריסת שורות לפריטים, השקעה לפי מיקום, פיצול תמורת מכירה לפי עלות (`splitSaleProceeds`), תוצאה הונית (`capitalResult`), **השקעה נכונה־לתאריך** (`locationsAtMonth`/`investmentAtMonth`/`investmentSeries`) ו-`paybackStatus` שהמדד הראשי שלו הוא צפי איזון בחודשים ולא אחוז. נצרך גם ע"י טופסי הלקוח |
| `apps/web/lib/assets-data.ts` | טעינת שכבת הנכסים ו-`moveItems()` — שאין לו פרמטר סכום, בכוונה |
| `apps/web/lib/history.ts` | היסטוריה לא נערכת, מוסיפים לה (פרק טו׳): `reviseRecurringAmount()` — סגירת תקופה ופתיחת גרסה חדשה במקום עריכת סכום · `endRecurring()` — תאריך סיום במקום מחיקה · `closeBranch()` — תאריך סגירה עסקי, עצירת ההוצאות החוזרות והחזרת הציוד למחסן, ב-batch אחד ובלי למחוק דבר · `reopenBranch()` |
| `apps/web/lib/expense-policy.ts` | מדיניות התשלום פר סניף (פרק יד׳): מאיזו קטגוריה נגזר `paidBy`, רשימת הקטגוריות הסגורה של מנהל הסניף, וההסבר שהמסך מציג במקום שדה. מודול טהור. **אין לו צרכן בקוד כרגע** — נשמר כהגדרה של פרק יד׳ עד שהכלל יוחל על `/rentals/expenses` |
| `apps/web/lib/expense-review.ts` | סימון אוטומטי של שורות חריגות שסניפים הזינו, לפי הממוצע של הסניף עצמו (`flagsForEntry`), ומיון רשימת הסקירה. **אין לו צרכן בקוד כרגע** — ראו פרק יד׳ |
| `apps/web/lib/counts-to-main.ts` | הכלל היחיד של ההנה"ח הראשית: קריאת `countsToMain` מרשומה ומ-`FormData`, `setupCostCountsToMain` לעלות הקמה (ברירת מחדל דלוקה), והתוויות שהצ'קבוקס מציג. מודול טהור — גם טפסי לקוח מייבאים ממנו |
| `apps/web/lib/main-ledger.ts` | הספר הראשי: איסוף כל השורות שסומנו `countsToMain` מששת מקורות ההוצאה ושני מקורות ההכנסה, בתוספת עלות ההקמה של כל סניף (`setupCountsToMain`), וסכימתן. `fixedExpenseAccrued` צובר הוצאה קבועה חודש-חודש מ-`startDate` |
| `apps/web/lib/main-fixed-expenses.ts` | הוצאה קבועה של העסק עצמו (`n_ah_fixed_expenses`): `mainFixedExpenseMonths` / `mainFixedExpenseAccrued` / `mainFixedMonthlyTotal` / `isMainFixedExpenseActive`. אותה סמנטיקה של `FixedExpense` (סכום חודשי מחודש ההתחלה ועד הסיום/היום, החודש הראשון במלואו) בלי `branchId` |
| `apps/web/lib/recurring-expenses.ts` | הוצאות קבועות משתנות: `frequencySegments` / `dueMonths` / `missingMonths` / `buildReminders` / `lastClosedMonth` — חודש בלי סכום הוא "עוד לא עודכן", לא אפס; ההתראה נדלקת רק אחרי שהחודש נסגר; ותדירות היא קו-זמן, לא ערך יחיד |
| `apps/web/lib/partner-payouts.ts` | היתרה המצטברת לכל מי שיש לו אחוז מהברוטו: מה שהצטבר פחות מה שנרשם ששולם (`n_partner_payouts`), על פני חלון חודשים |
| `apps/web/lib/revenue-shares.ts` | **המנוע היחיד של האחוזים שאני מעביר החוצה** — ההסדרים הפר-סניפיים (`BRANCH_REVENUE_SHARES`: אדם, אחוז, סניף, `startDate`), החישוב הפר-מחשבי, והפונקציות הטהורות ששלושת הצרכנים חולקים: `computeBranchFinancials` (ניכוי מהרווח), `partner-settlement.ts` (שורת החוב) ו-`tx-data.ts` (שורת יציאה בספר הראשי) |
| `apps/web/lib/partner-settlement.ts` | שכבת הטעינה בלבד: מביאה מ-Firestore ומריצה את `revenue-shares.ts` — `computeRevenueShareLines(month)` |
| `apps/web/lib/laptop-names.ts` | טהור: כלל השם "מחשב N" / "מחשב N גרפיקה" (`laptopDisplayName`, `parseLaptopName`), מצב המחשב (`isLaptopActive`, `laptopActiveInMonth`) ושם הסטיק המקושר |
| `apps/web/lib/laptop-costs.ts` | טהור: עלות הוספת מחשב לפי סוג וגרסת מחיר (`rateAt`, `laptopCostLines`, `laptopCostDate`) |
| `apps/web/lib/investment-main-sync.ts` | הקישור של טאב ההשקעה להנה"ח הראשית: `none`/`create`/`link`, מילוי חודשים חסרים בהוצאה חוזרת קיימת בלי לדרוס |
| `apps/web/lib/investment-report.ts` | בונה את מייל הדוח המפורט למשקיע מאותן שורות שהמסך מציג |
| `apps/web/lib/investment.ts` | טהור: תנאי הסכם ההשקעה (`INVESTMENT_TERMS`) ו-`summarize()` — הושקע/יתרה/חלוקה חודשית/תשואה מתנועות `n_investment_entries` |
| `apps/web/lib/fixed-expense-revision.ts` | "עדכון מחיר" של הוצאה קבועה בשני הקולקשנים — סגירה ופתיחת גרסה, בלי לשכתב חודשים שעברו |
| `apps/web/app/dashboard/rentals/laptops/laptop-exit-modal.tsx` | חלון מכירה / הוצאה של מחשב, כולל "האם להוריד הוצאה חודשית קבועה" |
| `apps/web/lib/laptop-branch-tracking.ts` | טבלת הרווח-פר-מחשב של כל סניפי הניידים יחד (חודשים כעמודות). `computeSecretaryShare`/`SECRETARY_PCT` נמחקו — ראו `revenue-shares.ts` |
| `apps/web/lib/leftovers.ts` | סורק "שאריות מהעבר": רשומות שאף מסך לא מציג (סניף מחוק/לא קיים/scope בלי מסך), עם הסיבה והשפעת הכסף. מוצג ב-`/dashboard/maintenance` |
| `apps/web/lib/coworking.ts` | המשרד השיתופי: לוח התשלומים (`billableMonths` / `payDayOf` / `isActiveOn` / `clientStatus`), מאזן ההוצאות-מול-הכנסות (`buildCoworkingLedger`) והפריסה החודשית לגרף (`buildCoworkingMonthlyFlow` — בלי עלות ההקמה). גם זיהוי השכרות ללא סניף פעיל (`orphan` / `orphanReason`) |
| `apps/web/lib/monthly-flow.ts` | טהור ומשותף: `MonthFlow` (חודש = הוצאה + הכנסה) ו-`buildMonthlyFlow` שפורס אותם על ציר חודשים **רציף**, כדי שחודש ריק לא ייעלם והמרווחים בגרף לא ישקרו. נצרך ע"י חדרי מחשבים, המשרד השיתופי והגרף עצמו |
| `apps/web/components/accounting/` | הרכיבים המשותפים לשני מסכי ההנה"ח המודוליים: `monthly-flow-chart.tsx` (הוצאות מול הכנסות חודש-חודש, בורר טווח וניווט) ו-`setup-cost-card.tsx` (קוביית עלות ההקמה + חלון הפירוט) |
| `apps/web/components/modal.tsx` | חלון ההזנה האחיד (`Esc` סוגר, לחיצה על הרקע סוגרת). נולד בהנה"ח הראשית ומשמש גם את המשרד השיתופי |
| `apps/web/components/counts-to-main-field.tsx` | הצ'קבוקס והתגית של `countsToMain` — אותה קוביה בכל טופס הוצאה/תשלום בעסק |
| `apps/web/components/recurring-expenses/` | כרטיס ההוצאות הקבועות המשתנות והפעולות שלו, משותף לחדרי מחשבים, למשרד השיתופי ולהנה"ח הראשית |
| `apps/web/components/expenses/branch-expense-table.tsx` | רשימת הסניפים במסכי ההוצאות כטבלה קומפקטית, כולל "סה"כ עד היום" ו"מזה לראשי" |
| `apps/web/components/clickable-row.tsx` | שורת טבלה שכולה קישור (`ClickableRow`): לחיצה בכל מקום בשורה מנווטת, והקישורים שבתאים נשארים לפתיחה בלשונית/מקלדת |
| `apps/web/app/dashboard/(computer-rooms)/expenses/add-expense-modal.tsx` | "הוספת הוצאה" בשני צעדים: על מי ההוצאה (סניף / כל הסניפים / סניפים נבחרים) ואז טופס ההוצאה הקבועה או החד-פעמית |
| `apps/web/app/dashboard/(computer-rooms)/expenses/expenses-detail-panel.tsx` | "פירוט הוצאות" — טבלת כל ההוצאות של כל הסניפים, סגורה כברירת מחדל, עם סינון ועריכה בכל שורה |
| `apps/web/app/dashboard/(computer-rooms)/expenses/pending-recurring-rows.tsx` | השורות שדורשות עדכון במסך ההוצאות: הוצאה קבועה-משתנה שחסר לה חודש, עם שם הסניף ושדה הסכום במקום |
| `apps/web/app/dashboard/accounting/receipt-actions.ts` | הפקת קבלה ב-EZcount על שורת הכנסת ניידים ושליחתה במייל ללקוח |
| `apps/web/app/dashboard/accounting/data-table.tsx` | הטבלה המשותפת של ההנה"ח: חיפוש, בוררי סינון פר-עמודה, טווח תאריכים, סידור בלחיצה ועימוד. כל טבלה מגדירה רק עמודות (`value` למיון/סינון, `render` לתצוגה) |
| `apps/web/app/dashboard/accounting/ledger-workspace.tsx` | גוף הספר הראשי: שני כפתורי ההזנה, סרגל חמש הטבלאות (סגור כברירת מחדל) ו"סגירה" |
| `apps/web/app/dashboard/accounting/add-income-button.tsx` / `add-expense-button.tsx` / `modal.tsx` | חלונות ההזנה — הכנסה (4 סוגים) והוצאה (קבועה / קבועה משתנה / רכישה), כל אחד שולח לאותה Server Action שהטופס המקורי שלח |
| `apps/web/app/dashboard/accounting/purchases-table.tsx` / `recurring-purchases-table.tsx` / `fixed-expenses-table.tsx` / `recurring-update-table.tsx` | ארבע הטבלאות שהגיעו מ"הוצאות נוספות" כשהוא נמחק: רכישות חד-פעמיות, סיכום הרכישות החוזרות, ההוצאות הקבועות של העסק, ועדכון החודש של כל ההוצאות הקבועות המשתנות בכל המודולים |
| `apps/web/app/dashboard/accounting/main-fixed-expense-controls.tsx` / `recurring-row-controls.tsx` | "הפסקה"/"חידוש"/מחיקה בתוך שורת טבלה — אותן Server Actions של הכרטיסים שהיו ב"הוצאות נוספות", בגרסת לקוח |
| `apps/web/app/dashboard/accounting/extra-expenses/page.tsx` | `redirect` בלבד ל-`/dashboard/accounting` — הכתובת הישנה של "הוצאות נוספות" |
| `apps/web/vercel.json` | cron יחיד: `/api/cron/cr-income-check` ב-1 לחודש (תזכורת הכנסות חדרי מחשבים, `lib/cr-income-reminder.ts`). השליחה האוטומטית של הדו"ח החודשי הושבתה (2026-10); `/api/rentals/monthly-reports` מחזיר 410 |
| `apps/web/lib/branch-expense-ledger.ts` | מנגנון הבבואות — **כבוי**. `createLinkedOwnerLedgerExpense` הוא no-op (הסיגנטורה נשמרה כדי ששמונת מקומות הקריאה ימשיכו לעבוד); המחיקה נשארה אמיתית, כי הוצאה ישנה עשויה עדיין לשאת בבואה |
| `apps/web/lib/branch-income-ledger.ts` | יצירה/עדכון/מחיקה של רשומת `n_ah_income` מקושרת מהעברת סניף שסומנה כבוצעה (`BranchTransfer.linkedAhIncomeId`) |
| `apps/web/lib/store-wizard.ts` | מנוע ההתאמה של חנות הסניפים: שימושים, ברירות מחדל, `suggestUpgrade`, `sanitizeSpec`, `specToText`, ובניית הנחיית סקירת השוק |
| `apps/web/lib/store-advisor.ts` | יועץ הצ'אט של חנות הסניפים (Haiku 5.5, פלט מובנה, אכיפת שדות נעולים, FAQ בלי מודל) |
| `apps/web/lib/store-notify.ts` | התראות מייל על בדיקת מלאי ותשובות הבעלים |
| `apps/web/lib/store-listings.ts` | חיפוש מודעות זולות בחנויות ישראליות (קישורים אמיתיים מתוצאות החיפוש) למייל בדיקת המלאי |
| `apps/web/lib/store-price-guide.ts` | מחירון שוק יומי: טעינה/שמירה, מיזוג מוגן (`mergeGuide`) והערכת טווח מחיר למפרט |
| `apps/web/app/api/cron/store-prices/route.ts` | cron לילי שמרענן את המחירון (Haiku + חיפוש ברשת) |
| `apps/web/app/api/store/price-research/route.ts` | מסלול רענון חלופי (GET: מה לסרוק, POST: קליטת תוצאות) בהגנת `STORE_INGEST_TOKEN` |
| `apps/web/lib/store-faq.ts` | שאלות חוזרות: נירמול עברית, התאמה, ושמירת שאלות שנלמדו |
| `apps/web/lib/anthropic-client.ts` | לקוח Anthropic עם ניקוי מפתח ואבחון בטוח |
| `apps/web/lib/store-glossary.ts` | מושגי היועץ: ברירות מחדל וטעינה מ-`n_store_glossary` |
| `apps/web/lib/store-commission.ts` | חישוב עמלת סניף וקריאת התחשבנות עסקה |
| `apps/web/lib/store-commission-data.ts` | טעינת כללי העמלה והחודש הנוכחי לפי שעון ישראל |
| `apps/web/lib/store-ai.ts` | הכנה אוטומטית של מחיר שוק (Haiku 5.5 + חיפוש ברשת), בעלים בלבד, דורש `ANTHROPIC_API_KEY` |
| `apps/web/lib/store-default-procedures.ts` | נהלי ברירת המחדל של חנות הסניפים |
| `apps/web/lib/store-pricing.ts` | מרווח המחיר (300-500 ₪) וחישוב טווח ההצעה מממוצע שוק נמוך |
| `apps/web/lib/owner-name.ts` | שמות אמיתיים (לא "אני"/"השותף") לשדות "מי שילם"/"על מי החוב" במסכי הוצאות - `getOwnerName` (שם המשתמש עם `role: "owner"`) ו-`resolveSharedPartnerName` (שם השותף ל"סניף" המדומה המשותף, כשכל סניפי השותפות במודול מסכימים על אותו שותף) |
| `apps/web/lib/help/*` | מרכז העזרה: בסיס הידע (`kb-owner.ts`/`kb-renter.ts`), סינון לפי קהל (`knowledge.ts`), חיפוש (`search.ts`), העוזר החכם (`assistant.ts`) |
| `tools/tutorial-videos/*` | הפקת סרטוני ההדרכה: נתוני הדגמה, הקלטה, הרכבה וקריינות |
| `apps/web/lib/device-trust.ts` | אימות/אמון מכשיר |
| `apps/web/middleware.ts` | middleware של Next (הגנת נתיבים) |
| `apps/web/public/manifest.webmanifest` | הגדרת ה-PWA (אייקונים/צבעים/standalone) |
| `apps/web/public/sw.js` | Service Worker (network-first + cache נכסים סטטיים) |
| `apps/web/app/pwa-register.tsx` | רישום ה-Service Worker בצד לקוח |
| `apps/web/public/.well-known/assetlinks.json` | אימות דומיין ל-TWA (Android App Links) |
| `apps/api/src/branches/*` | מודול NestJS לדוגמה (branches) |
| `apps/api/src/firebase/*` | מודול Firebase ב-NestJS |

---

## 12. פרק יד׳ — מה מנהל הסניף מזין בעצמו

**הכלל:** מנהל הסניף מזין **עובדות**, לעולם לא **תנאים**. כמה, על מה, מתי והקבלה הן עובדות
שרק הוא יודע. מי שילם ועל מי החוב הם תנאי ההסכם — הם נגזרים מ-`Branch.expensePolicy`, ואסור
שיהיו שדה שהוא רואה. הנימוק המלא ב-`apps/web/lib/expense-policy.ts`.

### המצב היום

הכלל **מוגדר ולא מיושם**. מודול `/dashboard/rentals/my-expenses` מימש אותו במלואו
(08/2026), אבל הוא כתב ל-`n_tx` — ואף מסך הנה"ח באפליקציה לא קורא את `n_tx`:

- `lib/branch-accounting-data.ts` — המקור של `/rentals/accounting` ושל ההנה"ח הראשית —
  קורא `n_fixed_expenses` ו-`n_var_expenses` בלבד.
- `loadTransactionModel()` (`lib/tx-data.ts`), הפונקציה היחידה שקוראת `n_tx`, נצרכה
  רק ע"י `my-expenses` עצמו.
- `/dashboard/accounting/review` — רשימת הסקירה של הבעלים, שהמודול הפנה אליה — נמחקה
  בניקוי של 31/08/2026 ולא נבנתה מחדש.

התוצאה: כל הוצאה שמנהל סניף הזין דרך המסך ההוא נשמרה ב-Firestore ולא הופיעה בשום דוח,
בשום התחשבנות ובשום מסך של הבעלים — בעוד שהמסך הבטיח לו במפורש "נכנס להתחשבנות מיד".
לכן המודול הוסר (09/2026), ולמנהל הסניף נשארה לשונית הוצאות אחת בלבד.

**מה לא נגעו בו:** אף מסמך ב-`n_tx` לא נמחק ואין מיגרציה — בדיוק כמו בכל שאר המודל
("סינון במקום מיגרציה", סעיף 10). `lib/expense-policy.ts` ו-`lib/expense-review.ts`
נשארו בקוד ללא צרכן, כהגדרה של הכלל.

### הצעד הבא

להחיל את פרק יד׳ על המסך שכבר מחובר להנה"ח במקום לבנות מסך שני: ב-`/rentals/expenses/[id]`,
כשהמשתמש אינו הבעלים, להסתיר את `paidBy`/`owedBy` מטופסי ההוספה ולגזור אותם בצד השרת
(`expenses/actions.ts`) מ-`paidByForCategory(branch, category)` עם רשימת הקטגוריות הסגורה
מ-`BRANCH_EXPENSE_CATEGORIES`. כך היתרון של פרק יד׳ מגיע לספרים האמיתיים בלי מודול שני
ובלי קולקשן שני.
