# TeamDesk: product specification

TeamDesk is a task and project management web app for a small team. Build all 30 features below in this Next.js app (App Router, TypeScript, Tailwind v4).

## Ground rules
- **Already provided, do not replace:** the design system (`DESIGN.md`, `src/app/globals.css`, `src/components/ui`), the domain types (`src/lib/types.ts`), and the deterministic demo data (`src/data/seed.ts`, where "today" is 2026-12-17). You may extend the types and add components that follow `DESIGN.md`.
- **No backend.** All data lives in the browser, in one `AppData` object persisted to `localStorage` under the key `teamdesk:data`. On first load (key missing) use `createSeedData()`. Writes persist immediately. Corrupt or unknown-version data must not crash the app: fall back to seed data and show a toast.
- **"Now" comes from the real clock** (`new Date()`), read in one place so tests can control it.
- **No new runtime dependencies** unless one is clearly needed. If you add one, justify it in `NOTES.md`.
- **Pure logic is unit tested.** Filtering, sorting, recurrence, statistics, CSV, import validation, markdown rendering and the like live in plain TypeScript modules with Vitest tests (`npm test`). UI tests are optional.
- **Done means all of these pass:** `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`.
- **Write `NOTES.md`:** a short list of decisions, assumptions, known gaps and anything not done.

## Routes
`/` dashboard · `/projects` · `/projects/[id]` · `/projects/[id]/board` · `/tasks` (table) · `/tasks/[id]` · `/my-tasks` · `/calendar` · `/team` · `/activity` · `/reports` · `/settings` · `/settings/labels` · `/settings/data` · `/design` (already exists)

## Features

### Shell and navigation
1. **App shell.** Sidebar plus top bar as in `DESIGN.md`, used on every route except `/design`. Sidebar links: Dashboard, My tasks, Projects, Tasks, Calendar, Team, Activity, Reports, Settings. The active link is highlighted. Below 768px the sidebar collapses behind a menu button that opens it as an overlay.
2. **Theme.** Light, dark and system theme, set from Settings and from a toggle in the top bar. It sets `data-theme` on `<html>`, persists in settings, and has no flash of the wrong theme on reload.
3. **Command palette.** Opens with ⌘K / Ctrl+K or the search box in the top bar. It fuzzy-searches tasks (by code and title) and projects, and also offers actions ("New task", "Go to Reports", …). Arrow keys move the selection, Enter opens it, Esc closes.
4. **Keyboard shortcuts.** `?` opens a help dialog listing all shortcuts. `n` opens "New task". `g` then `d`/`p`/`t`/`c` go to Dashboard/Projects/Tasks/Calendar. Shortcuts are ignored while typing in an input.

### Dashboard
5. **KPI cards.** Open tasks, overdue tasks (due before today, not done), tasks done in the last 7 days, and active projects. Each card links to a matching filtered view.
6. **Completion chart.** Tasks completed per day over the last 14 days, as an accessible SVG bar chart with no chart library. It has a text alternative (a table or `aria-label` per bar) and works in dark mode.
7. **Upcoming and recent.** "Due in the next 7 days" lists the current user's tasks, and a "Recent activity" list shows the last 8 entries.

### Projects
8. **Project list** at `/projects`. A card grid with name, key, color, member avatars, open/done counts and a progress bar. Tabs switch between Active and Archived.
9. **Create, edit and archive a project** in a modal form. Name is required (max 60). Key is 2–5 uppercase letters and unique. The form also has description, color (from `LABEL_COLORS`) and members. Archive and unarchive both ask for confirmation. Archived projects are read-only: no new tasks, and the board is disabled.
10. **Project overview** at `/projects/[id]`. Shows the header, description, members, stats, and the project's tasks grouped by status, with an "Open board" button.

### Tasks
11. **Task create and edit** in a modal used everywhere (button, `n` shortcut, board column "+").
    - Required: title (max 120) and project.
    - Optional: description, status, priority, assignee (members of the project only), labels, due date, estimate (0.5–100 h, step 0.5) and recurrence.
    - Show inline validation errors.
    - New tasks get the next per-project `number`, and their code is shown as `KEY-n`.
12. **Task detail** at `/tasks/[id]`. Shows every field, inline-editable, plus subtasks, comments, time and the task's activity. Unknown ids show a not-found state.
13. **Subtasks.** Add, rename, toggle, delete and reorder (up/down buttons are enough). Progress shows as "2/3" on cards and in the detail view.
14. **Comments.** Add and delete your own comments. The body supports a safe markdown subset: `**bold**`, `*italic*`, `` `code` ``, links and line breaks. No raw HTML is ever injected, and `javascript:` links are not rendered as links. `@Name` mentions a member: it is highlighted, and creates a notification for that member.
15. **Delete with Undo.** Deleting a task, comment or subtask shows a toast with "Undo" for 5 seconds that fully restores it.
16. **Recurring tasks.** When a task with daily, weekly or monthly recurrence is marked done, a new copy is created. The copy has status todo, the due date advanced by one period (monthly keeps the day, or clamps to the month's last day: Jan 31 becomes Feb 28/29), the subtasks unchecked, and no time entries. A task without a due date uses today as the base.
17. **Time tracking.** Start and stop a timer on a task, with only one running timer per user, shown in the top bar with elapsed time and a stop button. The timer survives a reload. Time can also be entered manually (minutes, date and note). The task shows total logged time against its estimate.

### Views
18. **Kanban board** at `/projects/[id]/board`.
    - Four columns, one per status, each with a count.
    - Cards show code, title, priority badge, labels, assignee avatar, due date (red when overdue) and subtask progress.
    - Drag and drop between columns and within a column, using native HTML5 DnD with no library. Order persists.
    - Keyboard alternative on a focused card: buttons or a menu to move it to another column or up/down.
19. **Tasks table** at `/tasks`. Columns: code, title, project, status, priority, assignee, due, labels. Click a header to sort, click again to reverse. 20 rows per page with pagination.
20. **Filters** on the table, the board and My tasks.
    - Filter by text, status (multi), priority (multi), assignee (including "unassigned"), label (multi), project, and due range ("overdue", "today", "this week", "no date").
    - Filters are reflected in the URL query string, so a reload or a shared link keeps them.
    - A "Clear filters" button resets them, and a combination with no results shows an empty state.
21. **Bulk actions** in the table. Select rows (including select-all on the page), then change status, change assignee, add a label, or delete with confirmation.
22. **My tasks** at `/my-tasks`. The current user's tasks that are not done, grouped as Overdue, Today, This week, Later and No date, with quick "mark done".
23. **Calendar** at `/calendar`. A month grid starting on the user's week-start day, with tasks placed on their due date (colored by project, "+N more" when the day is crowded). Previous/next/today controls. Clicking a task opens it, and clicking an empty day opens "New task" with that date.

### Team, activity, notifications
24. **Team** at `/team`. Lists members with role, open task count and projects.
    - Owners and admins can add a member (name, email validated and unique, role), change roles, and remove a member. Removing unassigns their tasks after confirmation.
    - The current user can't remove themselves, and there is always one owner.
25. **Activity log** at `/activity`. Every create, update, delete, status change, comment and member change appends an `Activity` entry. Newest first, filterable by project and by type, with relative times ("5 minutes ago").
26. **Notifications.** The top-bar bell shows an unread count and a dropdown listing notifications. "Mark all read" is available, and clicking one marks it read and navigates to it. A notification is created when a task is assigned to the current user by someone else (the "current user" can be switched in Settings to simulate teammates), and on @mentions.

### Reports, data, settings
27. **Reports** at `/reports`.
    - Per project: total, done and completion %, overdue count, and estimated vs logged hours.
    - Per member: open tasks by priority, and logged hours in the last 7 and 30 days.
    - The whole view is filterable by project.
    - "Export CSV" downloads the per-project table, with correct CSV escaping of commas, quotes and newlines.
28. **Labels** at `/settings/labels`. Create, rename, recolor (from `LABEL_COLORS`) and delete labels. Names are unique (case-insensitive) and at most 24 characters. Deleting a label removes it from tasks, after a confirmation that says how many tasks use it.
29. **Data** at `/settings/data`.
    - Export all data as a JSON file.
    - Import a JSON file: validate shape and version, show a preview (counts of users, projects, tasks), and then replace the data only after confirmation. Invalid files show clear errors and change nothing.
    - "Reset to demo data" restores the seed after confirmation.
30. **Settings** at `/settings`.
    - Profile: name and avatar color of the current user.
    - "Acting as" user switcher, to simulate teammates.
    - Date format (from `DateFormat`), used for every date shown in the app.
    - Week start (Monday or Sunday), used by the calendar and "this week".
    - Theme.

## Quality bar
- Every page has a loading-safe first render, with no hydration errors. It is acceptable to render data-dependent parts only on the client.
- Empty states and error states exist where data can be empty.
- The UI follows `DESIGN.md`: tokens only, the UI kit reused, and dark mode working on every page.
- Keyboard and screen reader basics: labels, focus order, dialogs, and the board's keyboard alternative.
