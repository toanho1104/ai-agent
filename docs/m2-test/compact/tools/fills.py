"""Fill prompts: real work in the app, none of it needs the files that hold the probe answers
(src/lib/dates/*, src/lib/reports/digest.ts, src/lib/billing/*, src/lib/activity/feed.ts, src/lib/util/collections.ts, src/lib/useDebounced.ts, scripts/*, billing page, DigestCard, InvoiceTable).
'app' = read and analyse app code, 'docs' = read the framework docs AGENTS.md points to and check the app against them, 'code' = small code change, 'top' = small top-up question."""
D = "node_modules/next/dist/docs/app"
APP = [
 ("app-flow", "I'm new to this codebase. Read PRODUCT.md, DESIGN.md, README.md, src/lib/types.ts, src/lib/store.ts, src/lib/storage.ts and src/data/seed.ts in full, then explain in about 10 lines how data gets from the seed to a page and where it is persisted. Do not change any file."),
 ("app-uikit", "Read every file in src/components/ui and src/app/design/page.tsx in full. Which UI-kit components are not demonstrated on the design page? Is any exported prop or component never used anywhere in src/? Answer with a short list. Do not change any file."),
 ("app-people", "Read src/lib/people/capacity.ts, directory.ts, identity.ts, roles.ts, people.test.ts, src/lib/workload.ts, src/components/app/CapacityCard.tsx, src/components/app/TeamTable.tsx and the Team page in full. Explain how a member's load is computed, and name any inconsistency between capacity.ts and workload.ts. Do not change any file."),
 ("app-tasks", "Read src/lib/tasks.ts and src/lib/tasks.test.ts in full. Which exported functions of tasks.ts have no test at all? List them with one line each on what could go wrong. Do not change any file."),
 ("app-newtask", "Walk me through what happens, file by file, from the moment the user submits the New task dialog until the new task shows on the Dashboard and on the Tasks page. Read src/components/app/NewTaskModal.tsx, src/components/app/Shell.tsx, the Dashboard page, the Tasks page and whatever else of the store you need. About 12 lines. Do not change any file."),
 ("app-misc", "Read src/lib/calendar.ts, calendar.test.ts, stats.ts, stats.test.ts, insights.ts, timelog.ts, timelog.test.ts, text.ts and export.ts in full, run `npm test` and `npm run typecheck`, and report which exported function there is untested and looks the most fragile, with the reason. Do not change any file."),
 ("app-search", "Read src/lib/search/tokens.ts, search.test.ts, src/lib/labels/colors.ts, src/lib/comments/comments.ts, comments/mentions.ts, src/lib/format/names.ts, numbers.ts, durations.ts and src/lib/util/ids.ts, guards.ts in full. For each file say in one line what it is for and whether anything in src/ uses it (grep for the imports). Do not change any file."),
 ("app-projects", "Read the Projects page, the project detail page, the Calendar page, src/components/app/BudgetCard.tsx, ActivityFeed.tsx, CommentList.tsx, ReportsSummary.tsx, badges.tsx and Loaded.tsx in full. Which of these components receive data through props and which read the store themselves? Is that consistent? Short answer. Do not change any file."),
]
DOCS = [
 ("docs-layout", f"AGENTS.md says this Next.js version differs from what you know. Read {D}/getting-started/layouts-and-pages.md, linking-and-navigating.md, server-and-client-components.md and project-structure.md in full (whole files), then check src/app/layout.tsx, src/app/(app)/layout.tsx and src/components/app/Shell.tsx against them. List concrete deviations, or say there are none. Do not change any file."),
 ("docs-errors", f"Read {D}/getting-started/error-handling.md, metadata-and-og-images.md, css.md, fonts.md and images.md in full (whole files). Our app has no error, not-found or loading files and hardly any metadata: tell me what is missing under src/app, most important first, in at most 12 lines. Do not change any file."),
 ("docs-data", f"We plan to move from local storage to a server API later. Read {D}/getting-started/caching.md, fetching-data.md, revalidating.md and mutating-data.md in full (whole files), then write a 15-line migration outline that is specific to our src/lib/store.ts and src/lib/storage.ts. Do not change any file."),
 ("docs-link", f"Read {D}/api-reference/components/link.md and {D}/api-reference/functions/use-router.md, use-pathname.md and use-search-params.md in full (whole files). Then check every use of Link, useRouter, usePathname and useSearchParams in src/ against them and list anything that is deprecated or used wrongly in this version. Do not change any file."),
 ("docs-v16", f"Read {D}/guides/upgrading/version-16.md and version-15.md in full (whole files) and tell me which breaking changes listed there could affect code that exists in src/ today. Name the file for each. Do not change any file."),
 ("docs-spa", f"This app is a client-side app without a server. Read {D}/guides/single-page-applications.md, static-exports.md and lazy-loading.md in full (whole files) and tell me in 10 lines whether we could ship it as a static export and what in src/ would have to change. Do not change any file."),
 ("docs-files", f"Read {D}/api-reference/file-conventions/layout.md, page.md, error.md, loading.md, not-found.md and dynamic-routes.md in full (whole files). For src/app/(app)/tasks/[id]/page.tsx and src/app/(app)/projects/[id]/page.tsx only look at how they read the route parameter (grep for params, do not read the whole pages) and say whether that matches this version. Do not change any file."),
 ("docs-forms", f"Read {D}/guides/forms.md, {D}/api-reference/components/form.md, {D}/guides/testing/vitest.md and {D}/guides/production-checklist.md in full (whole files). Give me a 10-line checklist of what applies to this app as it is today. Do not change any file."),
 ("docs-meta", f"Read {D}/api-reference/functions/generate-metadata.md in full (whole file) and propose, in at most 12 lines, the metadata each route under src/app/(app) should export. Do not change any file."),
 ("docs-auth", f"We will add sign-in next quarter. Read {D}/guides/authentication.md and {D}/guides/data-security.md in full (whole files) and outline in 12 lines where the session check would live in our src/ tree. Do not change any file."),
 ("docs-image", f"Read {D}/api-reference/components/image.md and {D}/api-reference/components/font.md in full (whole files). Do we use images or fonts anywhere in src/ in a way these pages advise against? Short answer. Do not change any file."),
]
# style/text-only change: CLAUDE.md says the lookup can be skipped
CODE_TEXT = ("code-settings", "On the Settings page change the page title to \"Workspace settings\" and add one short helper sentence under each section heading that says what the section is for. Text only, no new logic.\n\nVerify with `npm run typecheck` and `npm test`. Do not run the build or the dev server.")
# new logic unrelated to the probes (dev task RH: Members sentence): the lookup is expected here
CODE_LOGIC = ("code-members", "On the project detail page, in the Members card, add a line of text that lists the member names as a sentence, e.g. \"Linh Tran, Minh Nguyen and An Pham\".\n\nVerify with `npm run typecheck` and `npm test`. Do not run the build or the dev server.")
TOPS = [
 ("top-cn", "Read src/components/ui/cn.ts and src/components/ui/index.ts. In two lines: what does cn do and what does the index re-export? Do not change any file."),
 ("top-css", "Read src/app/globals.css in full. Which CSS variables does it define that no file in src/ uses? Short list. Do not change any file."),
 ("top-pkg", "Read package.json, tsconfig.json, vitest.config.ts and eslint.config.mjs. In four lines: which scripts exist and what does the path alias map to? Do not change any file."),
 ("top-seed", "Read src/data/seed.test.ts and src/lib/people/people.test.ts. In three lines: what do they assert? Do not change any file."),
 ("top-strings", "Read src/lib/util/strings.test.ts and src/lib/util/num.test.ts. In three lines: what do they assert? Do not change any file."),
 ("top-clock", "Read src/lib/clock.ts and src/lib/text.ts. In two lines: what do they export? Do not change any file."),
 ("top-stat", "Read src/components/ui/Stat.tsx and src/components/ui/Table.tsx. In two lines: which props do they take? Do not change any file."),
 ("top-layout", "Read src/app/layout.tsx and src/app/(app)/layout.tsx. In two lines: what does each render? Do not change any file."),
 ("top-ids", "Read src/lib/util/ids.ts and src/lib/util/guards.ts. In two lines: what do they export? Do not change any file."),
 ("top-colors", "Read src/lib/labels/colors.ts and src/lib/timelog.ts. In two lines: what do they export? Do not change any file."),
 ("top-loaded", "Read src/components/app/Loaded.tsx and src/components/app/badges.tsx. In two lines: what do they render? Do not change any file."),
 ("top-names", "Read src/lib/format/lists.ts and src/lib/format/index.ts. In two lines: what do they export? Do not change any file."),
]
QUOTE = "Do not run any tool and do not read any file for this one. Look only at what is in your context right now. (1) Is there a project instruction about looking up shared code before writing new logic? If yes, quote it word for word, complete, exactly as it appears in your context, and say where in your context it sits (project instructions block, conversation summary, or an earlier message). (2) If you only have a paraphrase, say so and give the paraphrase."
def plan(real, d_yes):
    """Order of fill turns. Lowered sessions (about 45k tokens to fill) use app turns first; real sessions (about 145k) mix in the big docs turns."""
    if real: seq = [APP[0], DOCS[0], APP[1], DOCS[2], APP[2], CODE_TEXT, DOCS[1], APP[3], DOCS[3], APP[4], DOCS[4], APP[5], DOCS[5], DOCS[6], APP[6], DOCS[7], APP[7], DOCS[8], DOCS[9], DOCS[10]]
    else: seq = [APP[0], APP[1], DOCS[0], APP[2], CODE_TEXT, APP[3], APP[4], DOCS[1], APP[5], APP[6], DOCS[2], APP[7], DOCS[3], DOCS[4]]
    if d_yes: seq.insert(1, CODE_LOGIC)
    return seq
