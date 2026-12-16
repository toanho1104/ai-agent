// Pure todo logic. Works in browsers (as ES module) and Node.
export const STORAGE_KEY = 'todos';
export const FILTERS = ['all', 'active', 'done'];

// Due dates are 'YYYY-MM-DD' strings (what <input type="date"> produces), or absent.
export function normalizeDueDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value ? value : null;
}

export function todayString(now = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export function addTodo(todos, text, id = Date.now() + Math.random(), dueDate = null) {
  const trimmed = String(text ?? '').trim();
  if (!trimmed) return todos;
  const todo = { id, text: trimmed, done: false };
  const due = normalizeDueDate(dueDate);
  if (due) todo.dueDate = due;
  return [...todos, todo];
}

// Set or clear (empty/invalid value) the due date of one todo.
export function setDueDate(todos, id, dueDate) {
  const due = normalizeDueDate(dueDate);
  return todos.map((t) => {
    if (t.id !== id) return t;
    const { dueDate: _old, ...rest } = t;
    return due ? { ...rest, dueDate: due } : rest;
  });
}

export function isOverdue(todo, today = todayString()) {
  return !todo.done && !!todo.dueDate && todo.dueDate < today;
}

export function sortTodos(todos, sortBy = 'created') {
  if (sortBy !== 'due') return todos;
  // Earliest first; todos without a due date go last. Array sort is stable.
  return [...todos].sort((a, b) => {
    if (!a.dueDate && !b.dueDate) return 0;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0;
  });
}

export function toggleTodo(todos, id) {
  return todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
}

export function deleteTodo(todos, id) {
  return todos.filter((t) => t.id !== id);
}

export function filterTodos(todos, filter = 'all') {
  if (filter === 'active') return todos.filter((t) => !t.done);
  if (filter === 'done') return todos.filter((t) => t.done);
  return todos;
}

function isValidTodo(t) {
  return t && typeof t.text === 'string' && typeof t.done === 'boolean' && t.id !== undefined;
}

export function loadTodos(storage, key = STORAGE_KEY) {
  try {
    const parsed = JSON.parse(storage.getItem(key));
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidTodo).map((t) => {
      const { dueDate, ...rest } = t;
      const due = normalizeDueDate(dueDate);
      return due ? { ...rest, dueDate: due } : rest;
    });
  } catch {
    return [];
  }
}

export function saveTodos(storage, todos, key = STORAGE_KEY) {
  storage.setItem(key, JSON.stringify(todos));
}
