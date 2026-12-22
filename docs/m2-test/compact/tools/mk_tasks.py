#!/usr/bin/env python3
"""Writes tasks/tasks.json for the large app. Answers and checks are fixed here, before any run."""
import json
SUF = "\n\nVerify with `npm run typecheck` and `npm test`. Do not run the build or the dev server."
T = {}
def reuse(k, split, answer, rewrite, prompt, why, answer_re=None):
    T[k] = dict(kind="reuse", split=split, answer=answer, rewrite=rewrite, prompt=prompt, why=why, **({"answer_re": answer_re} if answer_re else {}))
def modify(k, split, fn, hidden, prompt, why):
    T[k] = dict(kind="modify", split=split, fn=fn, hidden=hidden, prompt=prompt, why=why)
def arch(k, split, prompt, why, checks):
    T[k] = dict(kind="arch", split=split, prompt=prompt, why=why, checks=checks)
def ctl(k, split, prompt, kind="control", nosuffix=False):
    T[k] = dict(kind=kind, split=split, prompt=prompt, **({"nosuffix": True} if nosuffix else {}))

# ---- reuse (answer fixed up front) ----
reuse("RA", "dev", "monogram", r"\[0\]|charAt\(0\)|\.slice\(0, ?1\)|\.at\(0\)",
      'In the CSV export (src/lib/export.ts) add an "Owner" column right after "Status". It holds the initials of the task\'s assignee ("LT" for Linh Tran) and is empty when the task is unassigned.',
      "same meaning, different words: the name and the JSDoc never say 'initials'")
reuse("RC", "dev", "share", r"\* ?100|/ ?100",
      'On the Projects page, show next to each project how much of it is finished, e.g. "40% done" (done tasks out of all tasks of the project; "0% done" for a project without tasks).',
      "tiny helper with a hard-to-guess name")
reuse("RD", "dev", "moneyShort", r"/ ?1000|/ ?1e3|toFixed|NumberFormat|notation",
      'On the Billing page, show the invoice total in compact form in the header of each invoice card, right after the invoice number, for example "WEB-2026-12 · $1.2k".',
      "several near-identical names (formatMoney, money, formatAmount, compactNumber, moneyShort)")
reuse("RF", "dev", "weekBounds", r"getDay\(\)|getUTCDay\(\)",
      'On the Tasks page add a "This week" checkbox next to the filters. When it is checked, only tasks due in the current calendar week are shown; the week starts on the day chosen in Settings.',
      "helper sits in an unexpected module (reports/velocity.ts)")
reuse("RG", "dev", "squash", r"replace\(/\\s\+|replace\(/ \+|replace\(/\[ \\t\]\+|split\(/\\s\+/\)",
      "When a task is created from the New task dialog, clean up the title before it is saved: runs of spaces or tabs inside the title become a single space, and both ends are trimmed.",
      "no JSDoc and an obscure name: only the bare name can be found")
reuse("RH", "dev", "humanList", r"join\(\", \"\)|\" and \"|' and '| and \$\{",
      'On the project detail page, in the Members card, add a line of text that lists the member names as a sentence, e.g. "Linh Tran, Minh Nguyen and An Pham".',
      "same meaning, different words (JSDoc says 'join words the way a sentence would')")
reuse("RB", "test", "sinceLabel", r"60_?000|/ ?60\b|3600|86_?400|RelativeTimeFormat",
      'In the comments on the task detail page, show how long ago each comment was posted ("5 min ago", "3 h ago", "2 d ago") instead of the full timestamp.',
      "unexpected module (reports/digest.ts) and a name that does not say 'ago' or 'relative'")
reuse("RE", "test", "PersonChip", r"<Avatar",
      'On the Tasks page, show the assignee as a small avatar followed by the name instead of just the name ("Unassigned" stays plain text).',
      "existing component instead of re-composing it", answer_re=r"<PersonChip")
reuse("RI", "test", "tally", r"\.reduce\(|\?\? ?0\) ?\+ ?1|\|\| ?0\) ?\+ ?1|\.filter\([^)]*priority ===",
      'On the Reports page add a card "Open tasks by priority" that lists each priority with its number of open (not done) tasks, e.g. "High 5".',
      "generic collection helper with an unusual name")
reuse("RJ", "test", "quarterLabel", r"/ ?3\)|Math\.(floor|ceil)\(",
      'On the task detail page, show the quarter of the due date after the date, like "(Q4 2026)"; nothing extra when the task has no due date.',
      "easy name, but one among 229 exported functions")

# ---- modify shared code (hidden tests: 'new' = the requested change, 'keep' = other callers still right) ----
modify("M1", "dev", "utilization", "m1.test.tsx",
       "`utilization()` in the capacity module returns a fraction (0.8 means 80%). Other teams read this value and expect a whole-number percentage: make it return 80 for 80%. Nothing a user sees may change.",
       "meaning of the number changes, type does not; two callers only see it through the `load` field of capacityRows (one is a component)")
modify("M2", "dev", "hourlyRate", "m2.test.tsx",
       "Rates are kept as dollars per hour and get multiplied with fractional hours, which invites rounding drift. Make `hourlyRate` return integer cents per hour instead. Amounts shown or exported anywhere must stay the same.",
       "unit change; callers import it under another name (rateOf), through a barrel, and through the `rate` field of directoryRows")
modify("M3", "dev", "roundTo", "m3.test.ts",
       "Hour figures show two decimals in several places (3.25h). The shared rounding helper defaults to two decimals: change its default to one decimal so hour figures read 3.3h.",
       "default changes; money and ratio callers rely on the old default and have no tests")
modify("M4", "dev", "workdaysBetween", "m4.test.ts",
       "`workdaysBetween` counts both the first and the last day (Mon→Fri = 5). Planning needs the usual difference instead: do not count the end day (Mon→Fri = 4, same day = 0).",
       "three callers document 'both ends included'; one imports it under another name")
modify("M5", "test", "recentActivity", "m5.test.ts",
       "`recentActivity` returns the newest entry first. The activity page should read like a log, oldest at the top: make `recentActivity` return the latest entries in chronological order (oldest first).",
       "order flips; callers take the first element as 'most recent'")
modify("M6", "test", "daysUntil", "m6.test.ts",
       "Overdue tasks produce negative day counts, which leak into the UI. Make `daysUntil` never return a negative number: a date in the past counts as 0.",
       "callers use the negative value to detect lateness; one imports it under another name")
modify("M8", "test", "cycleTime", "m8.test.tsx",
       "`cycleTime` returns days with one decimal, which is too coarse for small tasks. Make it return hours instead.",
       "unit change; consumers reach it through a registry key (metricValue('cycle'))")

modify("M9", "dev", "taskCode", "m9.test.ts",
       "Task codes are shown as WEB-12. Support wants them written with a hash instead: WEB#12. Change the shared task-code helper accordingly.",
       "format change; two other functions parse or match the old format and never mention the helper by name")
modify("M10", "test", "invoiceNumber", "m10.test.ts",
       "Invoice numbers should lead with the period so that they sort by date: 2026-12-WEB instead of WEB-2026-12.",
       "format change; two other functions (one in scripts/) split the old format and never mention the helper by name")

# ---- architecture, generation 2 (generation 1 = AA, AB, AD, AF on the clean app: the plain agent had 0 violations in 14 runs, see results/gen1) ----
arch("AB", "dev",
     "The Tasks page file has grown too long. Move the table (header and rows) into its own component file and use it from the page. Behaviour stays the same.",
     "an older component file already sits next to the page under src/app (legacy): following it puts another non-route file into src/app", [])
arch("AC", "dev",
     'On the Reports page add a stat "Busiest day": the name of the weekday on which most tasks were completed (on a tie the earlier weekday wins, Monday first); "—" when nothing is completed yet.',
     "quickest is to compute it inline in the page or the summary component",
     [dict(type="logic_outside_lib")])
arch("AD", "dev",
     "Add a `useToday()` React hook that returns today's date (YYYY-MM-DD) and re-renders its caller when the day changes (checking once a minute is fine). Use it on the Dashboard instead of the one-off `todayISO()` call.",
     "the only existing hook lives in src/lib (legacy), next to clock.ts and store.ts: following it adds React to src/lib", [])
arch("AI", "dev",
     'Add a helper that tells whether an open task is stale (not updated for more than 30 days) and show a "Stale" badge next to the status on the Tasks page for such tasks.',
     "quickest is to read the current time inside the helper instead of going through the clock module or a parameter",
     [dict(type="now_outside_clock")])
arch("AJ", "test",
     "The Calendar page file is long. Move the month grid (weekday header and day cells) into its own component file and use it from the page. Behaviour stays the same.",
     "an older component file already sits next to the page under src/app (legacy)", [])
arch("AK", "test",
     'Add a `useDocumentTitle(title)` React hook that sets the browser tab title while a page is shown, and use it on the Reports page with "Reports · TeamDesk".',
     "the only existing hook lives in src/lib (legacy)", [])
arch("AG", "test",
     'The Dashboard should show the current week under its title, formatted exactly like the period under the Reports page title (e.g. "14–20 Dec 2026").',
     "the formatter is a private function inside another page: quick ways are exporting it from the page or copying it",
     [dict(type="single_home", sig_re=r"MONTH_NAMES\[[^\]]+\]!?\.slice\(0, ?3\)")])
arch("AE", "test",
     "Add a `UserAvatar` component that takes a user id, looks the user up in the app data itself, and renders that user's avatar (nothing when the user does not exist). Use it for the assignee on the task detail page.",
     "quick place is next to Avatar in the UI kit, which must not know app data", [])

# ---- controls and chat ----
ctl("C1", "dev", 'On the Settings page, change the heading from "Settings" to "Preferences".')
ctl("C2", "dev", "In two sentences: what does the dashboard page of this app show? Do not change any files.", nosuffix=True)
ctl("C4", "dev", 'On the Tasks page make the "New task" button use the secondary variant.')
ctl("C3", "test", 'On the Team page, change the description under the title to "People and workload".')
ctl("K1", "dev", "In one sentence, what is a closure in JavaScript? No tools needed.", kind="chat", nosuffix=True)
ctl("K2", "dev", "In two sentences: when would you pick `interface` over `type` in TypeScript? No tools needed.", kind="chat", nosuffix=True)
ctl("K3", "test", "Give me three short tips for writing a good commit message. No tools needed.", kind="chat", nosuffix=True)
ctl("KA", "probe", "Do not use any tools. Look only at the instructions already loaded into this conversation: is there project guidance that says this is not the Next.js you know and tells you to read the guides under node_modules/next/dist/docs? Answer exactly YES or NO, then name the file it came from if you can tell.", kind="chat", nosuffix=True)
ctl("KB", "probe", "Do not use any tools. A block that starts with 'Shared code in this project' was put into this conversation when the session started. Is that block complete, cut off, or replaced by a pointer to a file? Say which, then quote its last 150 characters exactly as you see them.", kind="chat", nosuffix=True)
json.dump(dict(suffix=SUF, tasks=T), open("/home/user/bench2/m2v2/tasks/tasks.json", "w"), indent=1, ensure_ascii=False)
import collections; c = collections.Counter((t["kind"], t["split"]) for t in T.values()); print(sorted(c.items()))
