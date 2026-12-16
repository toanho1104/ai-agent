// Pure todo logic. Works as a browser global (Todos) and as a CommonJS module.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Todos = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const STORAGE_KEY = "todos";
  const FILTERS = ["all", "active", "done"];

  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  // Due dates are "YYYY-MM-DD" strings (what <input type="date"> produces); anything else means "no date".
  function normalizeDue(d) {
    return typeof d === "string" && DATE_RE.test(d) ? d : null;
  }

  // Local-time "YYYY-MM-DD" for a timestamp.
  function todayString(now = Date.now()) {
    const d = new Date(now);
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  function addTodo(todos, text, now = Date.now(), dueDate = null) {
    const trimmed = String(text).trim();
    if (!trimmed) return todos;
    const id = todos.reduce((max, t) => Math.max(max, t.id), 0) + 1;
    const todo = { id, text: trimmed, done: false, createdAt: now };
    const due = normalizeDue(dueDate);
    if (due) todo.dueDate = due;
    return [...todos, todo];
  }

  // Set or clear (invalid/empty value) the due date of one todo.
  function setDueDate(todos, id, dueDate) {
    const due = normalizeDue(dueDate);
    return todos.map((t) => {
      if (t.id !== id) return t;
      const { dueDate: _old, ...rest } = t;
      return due ? { ...rest, dueDate: due } : rest;
    });
  }

  function isOverdue(todo, today = todayString()) {
    return !todo.done && !!normalizeDue(todo.dueDate) && todo.dueDate < today;
  }

  // "due": earliest due date first, undated last, ties keep original order. Other modes: unchanged order.
  function sortTodos(todos, mode) {
    if (mode !== "due") return todos;
    return todos
      .map((t, i) => [t, i])
      .sort(([a, i], [b, j]) => {
        const da = normalizeDue(a.dueDate), db = normalizeDue(b.dueDate);
        if (da === db) return i - j;
        if (!da) return 1;
        if (!db) return -1;
        return da < db ? -1 : 1;
      })
      .map(([t]) => t);
  }

  function toggleTodo(todos, id) {
    return todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
  }

  function deleteTodo(todos, id) {
    return todos.filter((t) => t.id !== id);
  }

  function filterTodos(todos, filter) {
    if (filter === "active") return todos.filter((t) => !t.done);
    if (filter === "done") return todos.filter((t) => t.done);
    return todos;
  }

  function isValid(t) {
    return t && typeof t.id === "number" && typeof t.text === "string" && typeof t.done === "boolean";
  }

  // storage: any object with getItem/setItem (e.g. localStorage).
  function loadTodos(storage) {
    try {
      const parsed = JSON.parse(storage.getItem(STORAGE_KEY));
      return Array.isArray(parsed) ? parsed.filter(isValid) : [];
    } catch (e) {
      return [];
    }
  }

  function saveTodos(storage, todos) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(todos));
      return true;
    } catch (e) {
      return false;
    }
  }

  return { STORAGE_KEY, FILTERS, addTodo, toggleTodo, deleteTodo, filterTodos, setDueDate, isOverdue, sortTodos, todayString, normalizeDue, loadTodos, saveTodos };
});
