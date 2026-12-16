(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Todos = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const STORAGE_KEY = 'todos.v1';

  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  // Due dates are 'YYYY-MM-DD' strings (what <input type="date"> yields) or null.
  function normalizeDue(value) {
    if (typeof value !== 'string' || !DATE_RE.test(value)) return null;
    const d = new Date(value + 'T00:00:00Z');
    return !isNaN(d) && d.toISOString().slice(0, 10) === value ? value : null;
  }

  function todayString(now) {
    const d = now || new Date();
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function isOverdue(todo, today) {
    const due = normalizeDue(todo && todo.dueDate);
    return !!due && !todo.done && due < (today || todayString());
  }

  function setDueDate(todos, id, dueDate) {
    const due = normalizeDue(dueDate);
    return todos.map((x) => (x.id === id ? { ...x, dueDate: due } : x));
  }

  // 'due': earliest first, undated last; stable. Anything else: unchanged order.
  function sortTodos(todos, mode) {
    if (mode !== 'due') return todos;
    return todos
      .map((x, i) => [x, i])
      .sort((a, b) => {
        const da = normalizeDue(a[0].dueDate);
        const db = normalizeDue(b[0].dueDate);
        if (da === db) return a[1] - b[1];
        if (!da) return 1;
        if (!db) return -1;
        return da < db ? -1 : 1;
      })
      .map((p) => p[0]);
  }

  function addTodo(todos, text, dueDate) {
    const t = String(text == null ? '' : text).trim();
    if (!t) return todos;
    const id = todos.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1;
    return todos.concat([{ id, text: t, done: false, dueDate: normalizeDue(dueDate) }]);
  }

  function toggleTodo(todos, id) {
    return todos.map((x) => (x.id === id ? { ...x, done: !x.done } : x));
  }

  function deleteTodo(todos, id) {
    return todos.filter((x) => x.id !== id);
  }

  function filterTodos(todos, filter) {
    if (filter === 'active') return todos.filter((x) => !x.done);
    if (filter === 'done') return todos.filter((x) => x.done);
    return todos;
  }

  function saveTodos(storage, todos) {
    storage.setItem(STORAGE_KEY, JSON.stringify(todos));
  }

  function loadTodos(storage) {
    try {
      const data = JSON.parse(storage.getItem(STORAGE_KEY));
      if (!Array.isArray(data)) return [];
      return data
        .filter(
          (x) => x && typeof x === 'object' && x.id != null &&
            typeof x.text === 'string' && typeof x.done === 'boolean'
        )
        .map((x) => ({ ...x, dueDate: normalizeDue(x.dueDate) }));
    } catch (e) {
      return [];
    }
  }

  return { STORAGE_KEY, normalizeDue, todayString, isOverdue, setDueDate, sortTodos, addTodo, toggleTodo, deleteTodo, filterTodos, saveTodos, loadTodos };
});
