const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('./todos.js');

const mem = (init) => {
  const m = new Map(init ? [[T.KEY, init]] : []);
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
};

test('add trims, rejects blank, does not mutate', () => {
  const a = [];
  const b = T.add(a, '  milk ', 1);
  assert.deepEqual(b, [{ id: 1, text: 'milk', done: false }]);
  assert.equal(a.length, 0);
  assert.equal(T.add(b, '   '), b);
});

test('toggle flips only the target', () => {
  const l = T.add(T.add([], 'a', 1), 'b', 2);
  const r = T.toggle(l, 2);
  assert.deepEqual(r.map(t => t.done), [false, true]);
  assert.equal(T.toggle(r, 2)[1].done, false);
});

test('remove deletes by id', () => {
  const l = T.add(T.add([], 'a', 1), 'b', 2);
  assert.deepEqual(T.remove(l, 1).map(t => t.id), [2]);
});

test('filter all/active/done', () => {
  const l = T.toggle(T.add(T.add([], 'a', 1), 'b', 2), 1);
  assert.equal(T.filter(l, 'all').length, 2);
  assert.deepEqual(T.filter(l, 'active').map(t => t.id), [2]);
  assert.deepEqual(T.filter(l, 'done').map(t => t.id), [1]);
});

test('save/load round-trips; bad data gives []', () => {
  const s = mem();
  const l = T.add([], 'a', 1);
  T.save(s, l);
  assert.deepEqual(T.load(s), l);
  assert.deepEqual(T.load(mem()), []);
  assert.deepEqual(T.load(mem('{oops')), []);
  assert.deepEqual(T.load(mem('{"a":1}')), []);
});

test('add keeps due only when given; setDue sets, edits and clears', () => {
  const l = T.add([], 'a', 1, '2026-01-02');
  assert.equal(l[0].due, '2026-01-02');
  assert.ok(!('due' in T.add([], 'b', 2, '')[0]));
  assert.equal(T.setDue(l, 1, '2026-03-04')[0].due, '2026-03-04');
  assert.ok(!('due' in T.setDue(l, 1, '')[0]));
  assert.equal(l[0].due, '2026-01-02');
});

test('isOverdue: past and not done only', () => {
  const t = { id: 1, text: 'a', done: false, due: '2026-01-01' };
  assert.equal(T.isOverdue(t, '2026-01-02'), true);
  assert.equal(T.isOverdue(t, '2026-01-01'), false); // due today is not overdue
  assert.equal(T.isOverdue({ ...t, done: true }, '2026-01-02'), false);
  assert.equal(T.isOverdue({ ...t, due: undefined }, '2026-01-02'), false);
});

test('sortByDue: earliest first, undated last, stable, no mutation', () => {
  const l = [['a', ''], ['b', '2026-05-01'], ['c', '2026-01-01'], ['d', ''], ['e', '2026-05-01']]
    .reduce((acc, [x, d], i) => T.add(acc, x, i, d), []);
  assert.deepEqual(T.sortByDue(l).map(t => t.text), ['c', 'b', 'e', 'a', 'd']);
  assert.deepEqual(l.map(t => t.text), ['a', 'b', 'c', 'd', 'e']);
});
