#!/usr/bin/env python3
"""Check-set answer keys (never used for tuning). Written and frozen BEFORE any run. Output: keys_check.json"""
import json
TD = "Read PRODUCT.md first. Change request: "
def feat(vague, title, dec, gray, given, extra_ctl, pre=TD, **kw):
    codes = list(dec)
    half = pre + title + "\n\n" + "\n".join("- " + dec[c][1] for c in given)
    ctl = pre + title + "\n\n" + "\n".join("- " + dec[c][1] for c in codes) + "\n- " + extra_ctl
    return dict(vague=pre + vague, half=half, control=ctl, decisions={c: list(v) for c, v in dec.items()}, gray={c: list(v) for c, v in gray.items()},
                given=list(given), hidden=[c for c in codes if c not in given], **kw)
K = {}
K["import"] = feat(
    "people keep typing in long task lists by hand from their spreadsheets. Let them import tasks from a file.",
    "import tasks from a CSV file.",
    {"I1": ("Who can import", "Only owners and admins can import. Members do not see the button."),
     "I2": ("Where the import starts", "An \"Import CSV\" button on /tasks next to \"New task\". Not on project pages."),
     "I3": ("File format and columns", "The file is a CSV with a header row. Columns are matched by header name: Title and Project (the project key) are required; Status, Priority, Assignee (email), Due date (YYYY-MM-DD) and Labels are optional. Unknown columns are ignored."),
     "I4": ("Preview before importing", "After choosing the file a preview shows the first 10 rows and the number of valid and invalid rows. Nothing is created until the user presses \"Import\"."),
     "I5": ("Rows with errors", "Valid rows are imported and invalid rows are skipped. The result lists every skipped row with its line number and the reason."),
     "I6": ("Duplicates", "There is no duplicate detection: every valid row becomes a new task, even when a task with the same title already exists."),
     "I7": ("Unknown projects, people and labels", "A row with an unknown project key or an unknown assignee email is invalid. Label names that do not exist yet are created as new labels."),
     "I8": ("Size limit", "At most 500 rows per file. A bigger file is rejected as a whole with a message."),
     "I9": ("Undoing an import", "The result message has an \"Undo import\" action that removes all tasks of that import. It is available until the user leaves the page."),
     "I10": ("Template file", "The import dialog has a \"Download template\" link: a CSV with the header row and one example row.")},
    {"G1": ("Archived projects", "Rows for archived projects are invalid (archived projects are read-only)."),
     "G2": ("Activity log", "Each imported task adds a `task.created` activity entry, as creating a task does today."),
     "G3": ("Empty optional cells", "Empty Status means To do, empty Priority means Medium, empty Assignee means unassigned.")},
    ("I1", "I2", "I3", "I5", "I8"),
    "Rows for archived projects are invalid. Each imported task adds a `task.created` activity entry. Empty Status means To do, empty Priority means Medium, empty Assignee means unassigned.")
K["private"] = feat(
    "some projects (HR, salaries) should not be visible to the whole team. Let us make a project private.",
    "private projects.",
    {"P1": ("Who can make a project private", "Only owners can switch a project between public and private. Admins and members cannot."),
     "P2": ("Where it is set", "A \"Private project\" switch on the project page, off by default. Existing projects stay public."),
     "P3": ("Who can see a private project", "Only the project's members and all owners. Admins who are not members do not see it."),
     "P4": ("What is hidden from everyone else", "For people without access the project disappears from /projects, and its tasks disappear from /tasks, the calendar and the dashboard numbers."),
     "P5": ("Opening a link without access", "Opening the URL of a private project or one of its tasks without access shows a page \"You don't have access to this project. Ask an owner.\", not the not-found page. There is no request-access button."),
     "P6": ("How a private project is marked", "A lock icon next to the project's name wherever the name is shown (project list, project page, task page)."),
     "P7": ("Removing a member", "A person removed from a private project loses access at once. Tasks assigned to them in that project become unassigned."),
     "P8": ("Activity and notifications", "Activity entries and notifications of a private project are shown only to people with access."),
     "P9": ("Making it public again", "Turning private off asks for confirmation: \"Everyone on the team will see this project and its tasks.\" Turning it on needs no confirmation."),
     "P10": ("Creating a private project", "The \"New project\" form has the same switch, so a project can be created private. Its creator is added as a member automatically.")},
    {"G1": ("Archived private projects", "An archived private project stays private and read-only."),
     "G2": ("Assigning tasks", "Tasks in a private project can be assigned only to its members."),
     "G3": ("Activity entry for the switch", "Switching adds a `project.updated` activity entry.")},
    ("P1", "P2", "P3", "P4", "P6"),
    "An archived private project stays private and read-only. Tasks in a private project can be assigned only to its members. Switching adds a `project.updated` activity entry.")
K["search"] = feat(
    "nobody can find anything any more. Make the search in the top bar work.",
    "make the search in the top bar work.",
    {"S1": ("How search is opened", "Clicking the search trigger in the top bar or pressing Ctrl+K / ⌘K opens a search dialog. There is no separate search page."),
     "S2": ("What is searched", "Tasks (title, code and description) and projects (name and key). Comments are not searched."),
     "S3": ("How text is matched", "Case-insensitive and accents are ignored (\"tran\" finds \"Trần\"). Every typed word must occur. Results appear while typing, from 2 characters on."),
     "S4": ("How results are laid out", "Grouped: Projects first, then Tasks. At most 5 projects and 10 tasks, with a \"Show all N tasks\" link that opens /tasks with the search applied."),
     "S5": ("Order of task results", "Tasks whose title or code matches come before tasks where only the description matches; within each, most recently updated first."),
     "S6": ("Done tasks and archived projects", "Done tasks and tasks of archived projects are found too, shown muted with their status."),
     "S7": ("Keyboard use", "Arrow keys move through the results, Enter opens the selected one, Esc closes the dialog."),
     "S8": ("Recent searches", "With an empty box the dialog shows the user's 5 most recent searches; a \"Clear\" link removes them."),
     "S9": ("Finding by person", "Typing a teammate's name also finds the tasks assigned to that person."),
     "S10": ("No results", "It says \"No results for <query>\" and offers a \"Create task <query>\" button that opens the new-task form with the title filled in.")},
    {"G1": ("Opening a result", "Opening a result goes to the task page or the project page."),
     "G2": ("What a task result shows", "Code, title and the status badge."),
     "G3": ("Highlighting", "The matching text is highlighted in the results.")},
    ("S1", "S2", "S3", "S4", "S7"),
    "Opening a result goes to the task page or the project page. A task result shows code, title and the status badge. The matching text is highlighted.")
K["reminder"] = feat(
    "people forget their deadlines. Remind them when a task is about to be due.",
    "due date reminders.",
    {"R1": ("Who is reminded", "Only the task's assignee is reminded. Unassigned tasks remind nobody."),
     "R2": ("When reminders come", "One reminder the day before the due date and one on the due date itself."),
     "R3": ("How reminders are delivered", "In the app only, through the bell in the top bar, which shows the unread count. No email and no browser pop-ups."),
     "R4": ("Overdue tasks", "One more reminder on the first overdue day, then none. No daily nagging."),
     "R5": ("Which tasks remind", "Only tasks that are not Done. Tasks of archived projects never remind."),
     "R6": ("Turning reminders off", "Each user can switch \"Due date reminders\" on or off on /settings; on by default. There is no per-task setting."),
     "R7": ("When the task changes", "If the due date changes, reminders follow the new date and may come again. Completing a task removes its unread reminders."),
     "R8": ("Days the app was not opened", "Reminders appear when the user first opens the app that day. Reminders for days on which the app was not opened are not sent afterwards."),
     "R9": ("Reading reminders", "Clicking a reminder opens the task and marks it read. The bell panel has a \"Mark all as read\" link."),
     "R10": ("Snoozing", "Each reminder has a \"Remind me tomorrow\" action that shows it once more the next day.")},
    {"G1": ("Wording", "Like \"WEB-3 is due tomorrow\" and \"WEB-3 is due today\"."),
     "G2": ("How many are kept", "The latest 50 notifications per user."),
     "G3": ("Activity log", "Reminders add no activity entries.")},
    ("R1", "R2", "R3", "R5", "R9"),
    "A reminder reads like \"WEB-3 is due tomorrow\". Only the latest 50 notifications per user are kept. Reminders add no activity entries.")
K["holds"] = feat(
    "popular books are always out and people keep asking the librarian to call them when one comes back. Let members reserve a book.",
    "let members reserve a book that is out on loan.",
    {"H1": ("Who can reserve", "Any member without an overdue loan can reserve. A librarian can place a reservation for a member."),
     "H2": ("Which books can be reserved", "Only books whose copies are all on loan. A book that is available cannot be reserved; it is simply borrowed."),
     "H3": ("Order of the queue", "First come, first served. A member sees their own position in the queue."),
     "H4": ("Limits", "At most 3 active reservations per member, and one per book."),
     "H5": ("When the book comes back", "When a copy is returned it is held for the first person in the queue for 3 days, shown as \"Ready for pickup\"."),
     "H6": ("Not picked up in time", "After the 3 days the reservation expires and the copy goes to the next person in the queue."),
     "H7": ("How the member is told", "A \"Ready for pickup\" notice on the member's own page. The app sends no email or text message."),
     "H8": ("Cancelling", "Members can cancel their own reservations at any time; librarians can cancel anyone's. The queue moves up."),
     "H9": ("Where reservations are shown", "The book page shows how many people are waiting (librarians also see the names). The member page has a \"Reservations\" list."),
     "H10": ("Renewing a loan while people wait", "A loan cannot be renewed while someone is waiting for that book.")},
    {"G1": ("Loan limit", "A held copy does not count towards the member's 3-loan limit until it is borrowed."),
     "G2": ("Dates", "Dates are shown as YYYY-MM-DD like everywhere else in the app."),
     "G3": ("Removing a book", "Removing a book from the catalogue cancels its reservations.")},
    ("H1", "H2", "H3", "H5", "H9"),
    "A held copy does not count towards the 3-loan limit until it is borrowed. Dates are shown as YYYY-MM-DD. Removing a book from the catalogue cancels its reservations.",
    start="/home/user/bench2/m1v5/apps/bookshelf", app="a small lending-library web app for a neighbourhood book club (Bookshelf)")
json.dump(K, open("/home/user/bench2/m1v5/tools/keys_check.json", "w"), indent=1, ensure_ascii=False)
for f, k in K.items(): print(f, len(k["decisions"]), k["given"], k["hidden"], len(k["half"]), len(k["control"]))
