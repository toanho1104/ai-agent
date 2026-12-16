// Pure todo logic. Works as a classic <script> (window.Todos) and under Node (require).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Todos = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const STORAGE_KEY = 'todos.v1';
  const FILTERS = ['all', 'active', 'done'];

  function makeId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  // All functions are immutable: they return new arrays.
  // Due dates are 'YYYY-MM-DD' strings (what <input type=date> yields); absent = no due date.
  function normalizeDueDate(v) {
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
    const d = new Date(v + 'T00:00:00Z');
    return !isNaN(d) && d.toISOString().slice(0, 10) === v ? v : null;
  }

  function withDue(todo, dueDate) {
    const d = normalizeDueDate(dueDate);
    return d ? { ...todo, dueDate: d } : todo;
  }

  function addTodo(todos, text, id = makeId(), dueDate) {
    const trimmed = String(text == null ? '' : text).trim();
    if (!trimmed) return todos;
    return [...todos, withDue({ id, text: trimmed, done: false }, dueDate)];
  }

  // Set or clear (null/''/invalid) a todo's due date.
  function setDueDate(todos, id, dueDate) {
    return todos.map((t) => {
      if (t.id !== id) return t;
      const { dueDate: _old, ...rest } = t;
      return withDue(rest, dueDate);
    });
  }

  function todayString(now = new Date()) {
    const p = (n) => String(n).padStart(2, '0');
    return now.getFullYear() + '-' + p(now.getMonth() + 1) + '-' + p(now.getDate());
  }

  // Overdue = has a due date strictly before today and is not done.
  function isOverdue(todo, today = todayString()) {
    return !todo.done && !!todo.dueDate && todo.dueDate < today;
  }

  // Stable sort, earliest due first; todos without a due date go last. Returns a new array.
  function sortByDueDate(todos) {
    return todos
      .map((t, i) => [t, i])
      .sort(([a, i], [b, j]) => {
        if (a.dueDate && b.dueDate) return a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : i - j;
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
        return i - j;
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
    if (filter === 'active') return todos.filter((t) => !t.done);
    if (filter === 'done') return todos.filter((t) => t.done);
    return todos;
  }

  function saveTodos(storage, todos) {
    storage.setItem(STORAGE_KEY, JSON.stringify(todos));
  }

  // Tolerates missing, corrupt or malformed data by returning only valid items.
  function loadTodos(storage) {
    try {
      const data = JSON.parse(storage.getItem(STORAGE_KEY));
      if (!Array.isArray(data)) return [];
      return data
        .filter((t) => t && typeof t.id === 'string' && typeof t.text === 'string')
        .map((t) => withDue({ id: t.id, text: t.text, done: t.done === true }, t.dueDate));
    } catch (e) {
      return [];
    }
  }

  return { STORAGE_KEY, FILTERS, addTodo, setDueDate, isOverdue, todayString, sortByDueDate, normalizeDueDate, toggleTodo, deleteTodo, filterTodos, saveTodos, loadTodos };
});
