const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('./todos.js');

const mem = (initial = {}) => {
  const data = { ...initial };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    data,
  };
};

test('addTodo appends a new active todo with trimmed text', () => {
  const list = T.addTodo([], '  buy milk ');
  assert.equal(list.length, 1);
  assert.equal(list[0].text, 'buy milk');
  assert.equal(list[0].done, false);
  assert.ok(list[0].id);
});

test('addTodo ignores blank text and does not mutate input', () => {
  const orig = [];
  assert.equal(T.addTodo(orig, '   '), orig);
  T.addTodo(orig, 'x');
  assert.equal(orig.length, 0);
});

test('addTodo gives unique ids even after deletions', () => {
  let l = T.addTodo([], 'a');
  l = T.addTodo(l, 'b');
  l = T.deleteTodo(l, l[0].id);
  l = T.addTodo(l, 'c');
  assert.notEqual(l[0].id, l[1].id);
});

test('toggleTodo flips done only for the matching id', () => {
  let l = T.addTodo(T.addTodo([], 'a'), 'b');
  const t = T.toggleTodo(l, l[0].id);
  assert.equal(t[0].done, true);
  assert.equal(t[1].done, false);
  assert.equal(l[0].done, false);
  assert.equal(T.toggleTodo(t, t[0].id)[0].done, false);
});

test('deleteTodo removes only the matching id', () => {
  const l = T.addTodo(T.addTodo([], 'a'), 'b');
  const r = T.deleteTodo(l, l[0].id);
  assert.deepEqual(r.map((x) => x.text), ['b']);
});

test('filterTodos supports all / active / done', () => {
  let l = T.addTodo(T.addTodo([], 'a'), 'b');
  l = T.toggleTodo(l, l[0].id);
  assert.equal(T.filterTodos(l, 'all').length, 2);
  assert.deepEqual(T.filterTodos(l, 'active').map((x) => x.text), ['b']);
  assert.deepEqual(T.filterTodos(l, 'done').map((x) => x.text), ['a']);
  assert.equal(T.filterTodos(l, 'bogus').length, 2);
});

test('saveTodos/loadTodos round-trip through storage', () => {
  const s = mem();
  const l = T.addTodo([], 'a');
  T.saveTodos(s, l);
  assert.deepEqual(T.loadTodos(s), l);
});

test('loadTodos returns [] for empty, corrupt or non-array data', () => {
  assert.deepEqual(T.loadTodos(mem()), []);
  assert.deepEqual(T.loadTodos(mem({ [T.STORAGE_KEY]: '{oops' })), []);
  assert.deepEqual(T.loadTodos(mem({ [T.STORAGE_KEY]: '{"a":1}' })), []);
});

test('loadTodos drops malformed entries', () => {
  const raw = JSON.stringify([{ id: 1, text: 'ok', done: false }, null, { id: 2 }, 'x']);
  assert.deepEqual(T.loadTodos(mem({ [T.STORAGE_KEY]: raw })).map((x) => x.text), ['ok']);
});

test('addTodo stores a valid due date and nulls invalid/missing ones', () => {
  assert.equal(T.addTodo([], 'a', '2030-05-01')[0].dueDate, '2030-05-01');
  assert.equal(T.addTodo([], 'a')[0].dueDate, null);
  assert.equal(T.addTodo([], 'a', '')[0].dueDate, null);
  assert.equal(T.addTodo([], 'a', '2030-02-31')[0].dueDate, null);
  assert.equal(T.addTodo([], 'a', 'tomorrow')[0].dueDate, null);
});

test('setDueDate sets, edits and clears only the matching todo', () => {
  let l = T.addTodo(T.addTodo([], 'a'), 'b');
  const id = l[0].id;
  const s = T.setDueDate(l, id, '2030-01-02');
  assert.equal(s[0].dueDate, '2030-01-02');
  assert.equal(s[1].dueDate, null);
  assert.equal(l[0].dueDate, null);
  assert.equal(T.setDueDate(s, id, '2031-03-04')[0].dueDate, '2031-03-04');
  assert.equal(T.setDueDate(s, id, '')[0].dueDate, null);
});

test('isOverdue: past + not done only', () => {
  const today = '2030-06-15';
  const mk = (dueDate, done = false) => ({ id: 1, text: 'x', done, dueDate });
  assert.equal(T.isOverdue(mk('2030-06-14'), today), true);
  assert.equal(T.isOverdue(mk('2030-06-15'), today), false);
  assert.equal(T.isOverdue(mk('2030-06-16'), today), false);
  assert.equal(T.isOverdue(mk('2030-06-14', true), today), false);
  assert.equal(T.isOverdue(mk(null), today), false);
  assert.equal(T.isOverdue({ id: 1, text: 'x', done: false }, today), false);
});

test('todayString formats local date as YYYY-MM-DD', () => {
  assert.equal(T.todayString(new Date(2030, 0, 5, 23, 59)), '2030-01-05');
});

test('sortTodos by due: earliest first, undated last, stable, non-mutating', () => {
  let l = ['n1', 'late', 'early', 'n2', 'early2'].reduce((a, t) => T.addTodo(a, t), []);
  const id = (t) => l.find((x) => x.text === t).id;
  l = T.setDueDate(l, id('late'), '2031-01-01');
  l = T.setDueDate(l, id('early'), '2030-01-01');
  l = T.setDueDate(l, id('early2'), '2030-01-01');
  const before = l.map((x) => x.text);
  assert.deepEqual(T.sortTodos(l, 'due').map((x) => x.text),
    ['early', 'early2', 'late', 'n1', 'n2']);
  assert.deepEqual(l.map((x) => x.text), before);
  assert.equal(T.sortTodos(l, 'manual'), l);
});

test('loadTodos gives legacy todos dueDate null and sanitises bad dates', () => {
  const raw = JSON.stringify([
    { id: 1, text: 'old', done: false },
    { id: 2, text: 'bad', done: false, dueDate: 'zzz' },
    { id: 3, text: 'ok', done: false, dueDate: '2030-01-01' },
  ]);
  const r = T.loadTodos(mem({ [T.STORAGE_KEY]: raw }));
  assert.deepEqual(r.map((x) => x.dueDate), [null, null, '2030-01-01']);
});
