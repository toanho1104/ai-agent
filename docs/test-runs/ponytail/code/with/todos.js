// Pure todo logic. Works as a classic <script> (global Todos) and via require() in node.
(function (root) {
  const KEY = 'todos';

  // due is an optional 'YYYY-MM-DD' string (what <input type=date> gives); omitted when empty.
  const add = (todos, text, id = Date.now() + Math.random(), due = '') => {
    text = String(text).trim();
    return text ? [...todos, { id, text, done: false, ...(due && { due }) }] : todos;
  };
  const setDue = (todos, id, due) =>
    todos.map(t => {
      if (t.id !== id) return t;
      const { due: _, ...rest } = t;
      return due ? { ...rest, due } : rest;
    });
  // ISO dates compare correctly as strings. today: 'YYYY-MM-DD' in local time.
  const isOverdue = (t, today) => !t.done && !!t.due && t.due < today;
  // Earliest first, undated last; stable, does not mutate.
  const sortByDue = todos =>
    [...todos].sort((a, b) => (a.due || '9999') < (b.due || '9999') ? -1 : (a.due || '9999') > (b.due || '9999') ? 1 : 0);
  const toggle = (todos, id) => todos.map(t => (t.id === id ? { ...t, done: !t.done } : t));
  const remove = (todos, id) => todos.filter(t => t.id !== id);
  const filter = (todos, mode) =>
    mode === 'active' ? todos.filter(t => !t.done) : mode === 'done' ? todos.filter(t => t.done) : todos;

  const load = (storage) => {
    try {
      const data = JSON.parse(storage.getItem(KEY));
      return Array.isArray(data) ? data : [];
    } catch { return []; } // corrupt JSON: start empty rather than crash
  };
  const save = (storage, todos) => storage.setItem(KEY, JSON.stringify(todos));

  const api = { KEY, add, setDue, isOverdue, sortByDue, toggle, remove, filter, load, save };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Todos = api;
})(this);
