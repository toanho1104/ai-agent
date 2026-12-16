import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addTodo, toggleTodo, deleteTodo, filterTodos, loadTodos, saveTodos, setDueDate, isOverdue, sortTodos, normalizeDueDate, todayString } from './todos.js';

const memStorage = (init = {}) => {
  const d = { ...init };
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); } };
};

test('addTodo adds trimmed todo without mutating', () => {
  const orig = [];
  const res = addTodo(orig, '  buy milk ', 1);
  assert.deepEqual(res, [{ id: 1, text: 'buy milk', done: false }]);
  assert.equal(orig.length, 0);
});

test('addTodo ignores blank text', () => {
  const orig = [];
  assert.equal(addTodo(orig, '   '), orig);
  assert.equal(addTodo(orig, undefined), orig);
});

test('toggleTodo flips done only for matching id', () => {
  const todos = [{ id: 1, text: 'a', done: false }, { id: 2, text: 'b', done: false }];
  const res = toggleTodo(todos, 2);
  assert.equal(res[0].done, false);
  assert.equal(res[1].done, true);
  assert.equal(toggleTodo(res, 2)[1].done, false);
  assert.equal(todos[1].done, false);
});

test('deleteTodo removes by id', () => {
  const todos = [{ id: 1, text: 'a', done: false }, { id: 2, text: 'b', done: true }];
  assert.deepEqual(deleteTodo(todos, 1).map((t) => t.id), [2]);
  assert.equal(deleteTodo(todos, 99).length, 2);
});

test('filterTodos', () => {
  const todos = [{ id: 1, text: 'a', done: false }, { id: 2, text: 'b', done: true }];
  assert.equal(filterTodos(todos, 'all').length, 2);
  assert.deepEqual(filterTodos(todos, 'active').map((t) => t.id), [1]);
  assert.deepEqual(filterTodos(todos, 'done').map((t) => t.id), [2]);
  assert.equal(filterTodos(todos, 'bogus').length, 2);
});

test('save/load round trip', () => {
  const s = memStorage();
  const todos = [{ id: 1, text: 'a', done: true }];
  saveTodos(s, todos);
  assert.deepEqual(loadTodos(s), todos);
});

test('loadTodos tolerates empty, corrupt, and wrong-shaped data', () => {
  assert.deepEqual(loadTodos(memStorage()), []);
  assert.deepEqual(loadTodos(memStorage({ todos: '{bad' })), []);
  assert.deepEqual(loadTodos(memStorage({ todos: '{"a":1}' })), []);
  assert.deepEqual(loadTodos(memStorage({ todos: '[1,null,{"id":1,"text":"x","done":false}]' })), [
    { id: 1, text: 'x', done: false },
  ]);
});

test('normalizeDueDate accepts only real YYYY-MM-DD dates', () => {
  assert.equal(normalizeDueDate('2026-02-28'), '2026-02-28');
  assert.equal(normalizeDueDate('2026-02-30'), null);
  assert.equal(normalizeDueDate('02/03/2026'), null);
  assert.equal(normalizeDueDate(''), null);
  assert.equal(normalizeDueDate(undefined), null);
});

test('todayString uses local date with zero padding', () => {
  assert.equal(todayString(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

test('addTodo stores a valid due date and ignores invalid ones', () => {
  assert.deepEqual(addTodo([], 'a', 1, '2026-03-01'), [{ id: 1, text: 'a', done: false, dueDate: '2026-03-01' }]);
  assert.deepEqual(addTodo([], 'a', 1, 'nope'), [{ id: 1, text: 'a', done: false }]);
});

test('setDueDate sets, edits and clears without mutating', () => {
  const todos = [{ id: 1, text: 'a', done: false }, { id: 2, text: 'b', done: false }];
  const set = setDueDate(todos, 1, '2026-03-01');
  assert.equal(set[0].dueDate, '2026-03-01');
  assert.equal(set[1], todos[1]);
  assert.equal(todos[0].dueDate, undefined);
  assert.equal(setDueDate(set, 1, '2026-04-01')[0].dueDate, '2026-04-01');
  assert.equal('dueDate' in setDueDate(set, 1, '')[0], false);
});

test('isOverdue only for past, not-done todos', () => {
  const today = '2026-06-15';
  assert.equal(isOverdue({ done: false, dueDate: '2026-06-14' }, today), true);
  assert.equal(isOverdue({ done: false, dueDate: '2026-06-15' }, today), false);
  assert.equal(isOverdue({ done: false, dueDate: '2026-06-16' }, today), false);
  assert.equal(isOverdue({ done: true, dueDate: '2026-06-01' }, today), false);
  assert.equal(isOverdue({ done: false }, today), false);
});

test('sortTodos by due: earliest first, undated last, stable, non-mutating', () => {
  const todos = [
    { id: 1, text: 'a', done: false },
    { id: 2, text: 'b', done: false, dueDate: '2026-05-02' },
    { id: 3, text: 'c', done: false, dueDate: '2026-05-01' },
    { id: 4, text: 'd', done: false },
    { id: 5, text: 'e', done: false, dueDate: '2026-05-02' },
  ];
  assert.deepEqual(sortTodos(todos, 'due').map((t) => t.id), [3, 2, 5, 1, 4]);
  assert.deepEqual(todos.map((t) => t.id), [1, 2, 3, 4, 5]);
  assert.equal(sortTodos(todos, 'created'), todos);
});

test('loadTodos keeps valid dueDate and drops invalid ones', () => {
  const s = memStorage({ todos: JSON.stringify([
    { id: 1, text: 'a', done: false, dueDate: '2026-03-01' },
    { id: 2, text: 'b', done: false, dueDate: 'garbage' },
  ]) });
  assert.deepEqual(loadTodos(s), [
    { id: 1, text: 'a', done: false, dueDate: '2026-03-01' },
    { id: 2, text: 'b', done: false },
  ]);
});
