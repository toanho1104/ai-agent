const { test } = require('node:test');
const assert = require('node:assert/strict');
const T = require('./todos.js');

const memStorage = (init = {}) => {
  const d = { ...init };
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); } };
};

test('addTodo adds a trimmed, not-done todo without mutating input', () => {
  const orig = [];
  const r = T.addTodo(orig, '  buy milk ', 'a');
  assert.deepEqual(r, [{ id: 'a', text: 'buy milk', done: false }]);
  assert.equal(orig.length, 0);
});

test('addTodo ignores empty/whitespace/null text', () => {
  const orig = [];
  for (const s of ['', '   ', null, undefined]) assert.equal(T.addTodo(orig, s), orig);
});

test('addTodo generates unique ids by default', () => {
  const r = T.addTodo(T.addTodo([], 'a'), 'b');
  assert.notEqual(r[0].id, r[1].id);
});

test('toggleTodo flips done both ways and only the target', () => {
  const a = [{ id: '1', text: 'x', done: false }, { id: '2', text: 'y', done: false }];
  const b = T.toggleTodo(a, '1');
  assert.deepEqual(b.map((t) => t.done), [true, false]);
  assert.equal(a[0].done, false);
  assert.equal(T.toggleTodo(b, '1')[0].done, false);
});

test('toggleTodo with unknown id changes nothing', () => {
  const a = [{ id: '1', text: 'x', done: false }];
  assert.deepEqual(T.toggleTodo(a, 'nope'), a);
});

test('deleteTodo removes only the target', () => {
  const a = [{ id: '1', text: 'x', done: false }, { id: '2', text: 'y', done: true }];
  assert.deepEqual(T.deleteTodo(a, '1'), [a[1]]);
  assert.equal(a.length, 2);
});

test('filterTodos handles all/active/done and unknown filter', () => {
  const a = [{ id: '1', text: 'x', done: false }, { id: '2', text: 'y', done: true }];
  assert.equal(T.filterTodos(a, 'all').length, 2);
  assert.deepEqual(T.filterTodos(a, 'active'), [a[0]]);
  assert.deepEqual(T.filterTodos(a, 'done'), [a[1]]);
  assert.equal(T.filterTodos(a, 'bogus').length, 2);
});

test('save then load round-trips', () => {
  const s = memStorage();
  const a = [{ id: '1', text: 'x', done: true }];
  T.saveTodos(s, a);
  assert.deepEqual(T.loadTodos(s), a);
});

test('loadTodos returns [] for empty, corrupt, or non-array data', () => {
  assert.deepEqual(T.loadTodos(memStorage()), []);
  assert.deepEqual(T.loadTodos(memStorage({ [T.STORAGE_KEY]: '{oops' })), []);
  assert.deepEqual(T.loadTodos(memStorage({ [T.STORAGE_KEY]: '{"a":1}' })), []);
});

test('loadTodos drops malformed items and normalizes done', () => {
  const raw = JSON.stringify([{ id: '1', text: 'ok', done: 'yes' }, { id: 2, text: 'bad' }, null, { text: 'noid' }]);
  assert.deepEqual(T.loadTodos(memStorage({ [T.STORAGE_KEY]: raw })), [{ id: '1', text: 'ok', done: false }]);
});

test('addTodo stores a valid due date, ignores invalid ones', () => {
  assert.deepEqual(T.addTodo([], 'x', 'a', '2026-03-05'), [{ id: 'a', text: 'x', done: false, dueDate: '2026-03-05' }]);
  for (const bad of ['', null, 'tomorrow', '2026-02-30', '2026-3-5'])
    assert.deepEqual(T.addTodo([], 'x', 'a', bad), [{ id: 'a', text: 'x', done: false }]);
});

test('setDueDate sets, edits and clears only the target without mutating', () => {
  const a = [{ id: '1', text: 'x', done: false }, { id: '2', text: 'y', done: false }];
  const b = T.setDueDate(a, '1', '2026-01-02');
  assert.equal(b[0].dueDate, '2026-01-02');
  assert.equal(a[0].dueDate, undefined);
  assert.equal(b[1], a[1]);
  assert.equal(T.setDueDate(b, '1', '2026-05-06')[0].dueDate, '2026-05-06');
  assert.deepEqual(T.setDueDate(b, '1', ''), a);
  assert.deepEqual(T.setDueDate(b, '1', 'junk'), a);
});

test('todayString uses local date with zero padding', () => {
  assert.equal(T.todayString(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

test('isOverdue: past and not done only', () => {
  const today = '2026-06-10';
  assert.equal(T.isOverdue({ done: false, dueDate: '2026-06-09' }, today), true);
  assert.equal(T.isOverdue({ done: false, dueDate: '2026-06-10' }, today), false);
  assert.equal(T.isOverdue({ done: false, dueDate: '2026-06-11' }, today), false);
  assert.equal(T.isOverdue({ done: true, dueDate: '2026-06-09' }, today), false);
  assert.equal(T.isOverdue({ done: false }, today), false);
});

test('sortByDueDate orders by date, undated last, stable, non-mutating', () => {
  const a = [
    { id: 'n1', text: '', done: false },
    { id: 'late', text: '', done: false, dueDate: '2026-09-01' },
    { id: 'n2', text: '', done: false },
    { id: 'early', text: '', done: false, dueDate: '2026-01-01' },
    { id: 'late2', text: '', done: false, dueDate: '2026-09-01' },
  ];
  assert.deepEqual(T.sortByDueDate(a).map((t) => t.id), ['early', 'late', 'late2', 'n1', 'n2']);
  assert.equal(a[0].id, 'n1');
});

test('due dates survive save/load; invalid stored due dates are dropped', () => {
  const s = memStorage();
  const a = [{ id: '1', text: 'x', done: false, dueDate: '2026-01-02' }];
  T.saveTodos(s, a);
  assert.deepEqual(T.loadTodos(s), a);
  const raw = JSON.stringify([{ id: '1', text: 'x', dueDate: 'garbage' }]);
  assert.deepEqual(T.loadTodos(memStorage({ [T.STORAGE_KEY]: raw })), [{ id: '1', text: 'x', done: false }]);
});
