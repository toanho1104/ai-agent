// Pure todo logic: no DOM access, so it can be unit-tested in Node.

export const STORAGE_KEY = "todos";
export const FILTERS = ["all", "active", "done"];

let counter = 0;
function newId() {
  counter += 1;
  return `${Date.now().toString(36)}-${counter}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Returns a new list with a todo appended. Blank text is ignored. */
export function addTodo(todos, text, dueDate = null, id = newId()) {
  const trimmed = String(text ?? "").trim();
  if (!trimmed) return todos;
  return [...todos, { id, text: trimmed, done: false, dueDate: normalizeDueDate(dueDate) }];
}

/** Due dates are "YYYY-MM-DD" strings (what <input type=date> yields), or null. */
export function normalizeDueDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value ? value : null;
}

/** Sets (or clears, with null/""/invalid) the due date of one todo. */
export function setDueDate(todos, id, dueDate) {
  return todos.map((t) => (t.id === id ? { ...t, dueDate: normalizeDueDate(dueDate) } : t));
}

/** Today's local date as "YYYY-MM-DD". */
export function todayString(now = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/** Overdue = has a due date strictly before today and is not done. */
export function isOverdue(todo, today = todayString()) {
  return !todo.done && !!todo.dueDate && todo.dueDate < today;
}

/** Returns a new list sorted by due date ascending; undated todos go last. Stable. */
export function sortByDueDate(todos) {
  return [...todos].sort((a, b) => {
    if (a.dueDate === b.dueDate) return 0;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate < b.dueDate ? -1 : 1;
  });
}

export function toggleTodo(todos, id) {
  return todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
}

export function deleteTodo(todos, id) {
  return todos.filter((t) => t.id !== id);
}

export function filterTodos(todos, filter = "all") {
  switch (filter) {
    case "active":
      return todos.filter((t) => !t.done);
    case "done":
      return todos.filter((t) => t.done);
    default:
      return todos;
  }
}

function isValidTodo(t) {
  return (
    t && typeof t === "object" &&
    typeof t.id === "string" &&
    typeof t.text === "string" &&
    typeof t.done === "boolean"
  );
}

/** Loads todos from a storage object (localStorage-like). Tolerates bad data. */
export function loadTodos(storage, key = STORAGE_KEY) {
  try {
    const raw = storage.getItem(key);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data)
      ? data.filter(isValidTodo).map((t) => ({ ...t, dueDate: normalizeDueDate(t.dueDate) }))
      : [];
  } catch {
    return [];
  }
}

export function saveTodos(storage, todos, key = STORAGE_KEY) {
  try {
    storage.setItem(key, JSON.stringify(todos));
    return true;
  } catch {
    return false;
  }
}
