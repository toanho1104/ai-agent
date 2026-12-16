const test = require("node:test");
const assert = require("node:assert/strict");
const T = require("./todos.js");

function fakeStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    data,
  };
}

test("addTodo appends a trimmed, not-done todo with unique id", () => {
  let l = T.addTodo([], "  buy milk ", 1);
  l = T.addTodo(l, "walk dog", 2);
  assert.equal(l.length, 2);
  assert.deepEqual(l[0], { id: 1, text: "buy milk", done: false, createdAt: 1 });
  assert.notEqual(l[0].id, l[1].id);
});

test("addTodo ignores blank text and does not mutate", () => {
  const orig = [];
  assert.equal(T.addTodo(orig, "   "), orig);
  T.addTodo(orig, "x");
  assert.equal(orig.length, 0);
});

test("ids stay unique after deleting", () => {
  let l = T.addTodo(T.addTodo([], "a"), "b");
  l = T.deleteTodo(l, 1);
  l = T.addTodo(l, "c");
  assert.deepEqual(l.map((t) => t.id), [2, 3]);
});

test("toggleTodo flips only the target, both ways", () => {
  let l = T.addTodo(T.addTodo([], "a"), "b");
  l = T.toggleTodo(l, 1);
  assert.deepEqual(l.map((t) => t.done), [true, false]);
  l = T.toggleTodo(l, 1);
  assert.deepEqual(l.map((t) => t.done), [false, false]);
});

test("deleteTodo removes by id; unknown id is a no-op", () => {
  const l = T.addTodo(T.addTodo([], "a"), "b");
  assert.deepEqual(T.deleteTodo(l, 1).map((t) => t.text), ["b"]);
  assert.equal(T.deleteTodo(l, 99).length, 2);
});

test("filterTodos handles all/active/done and unknown", () => {
  const l = T.toggleTodo(T.addTodo(T.addTodo([], "a"), "b"), 1);
  assert.equal(T.filterTodos(l, "all").length, 2);
  assert.deepEqual(T.filterTodos(l, "active").map((t) => t.text), ["b"]);
  assert.deepEqual(T.filterTodos(l, "done").map((t) => t.text), ["a"]);
  assert.equal(T.filterTodos(l, "bogus").length, 2);
});

test("save then load round-trips", () => {
  const s = fakeStorage();
  const l = T.toggleTodo(T.addTodo([], "a", 5), 1);
  assert.equal(T.saveTodos(s, l), true);
  assert.deepEqual(T.loadTodos(s), l);
});

test("loadTodos tolerates empty, corrupt, wrong-shape data", () => {
  assert.deepEqual(T.loadTodos(fakeStorage()), []);
  assert.deepEqual(T.loadTodos(fakeStorage({ [T.STORAGE_KEY]: "{oops" })), []);
  assert.deepEqual(T.loadTodos(fakeStorage({ [T.STORAGE_KEY]: '{"a":1}' })), []);
  const mixed = JSON.stringify([{ id: 1, text: "ok", done: false }, { id: "x" }, null]);
  assert.equal(T.loadTodos(fakeStorage({ [T.STORAGE_KEY]: mixed })).length, 1);
});

test("saveTodos returns false when storage throws", () => {
  const bad = { setItem() { throw new Error("quota"); } };
  assert.equal(T.saveTodos(bad, []), false);
});

test("addTodo stores a valid due date, ignores invalid ones", () => {
  assert.equal(T.addTodo([], "a", 1, "2026-03-04")[0].dueDate, "2026-03-04");
  assert.equal("dueDate" in T.addTodo([], "a", 1, "garbage")[0], false);
  assert.equal("dueDate" in T.addTodo([], "a", 1, "")[0], false);
});

test("setDueDate sets, edits and clears only the target", () => {
  let l = T.addTodo(T.addTodo([], "a"), "b");
  l = T.setDueDate(l, 1, "2026-01-01");
  assert.deepEqual(l.map((t) => t.dueDate), ["2026-01-01", undefined]);
  l = T.setDueDate(l, 1, "2026-02-02");
  assert.equal(l[0].dueDate, "2026-02-02");
  l = T.setDueDate(l, 1, "");
  assert.equal("dueDate" in l[0], false);
});

test("isOverdue: past and not done only", () => {
  const today = "2026-06-15";
  assert.equal(T.isOverdue({ done: false, dueDate: "2026-06-14" }, today), true);
  assert.equal(T.isOverdue({ done: false, dueDate: "2026-06-15" }, today), false);
  assert.equal(T.isOverdue({ done: false, dueDate: "2026-06-16" }, today), false);
  assert.equal(T.isOverdue({ done: true, dueDate: "2026-06-14" }, today), false);
  assert.equal(T.isOverdue({ done: false }, today), false);
});

test("todayString uses local date", () => {
  assert.equal(T.todayString(new Date(2026, 0, 5, 23, 59).getTime()), "2026-01-05");
});

test("sortTodos by due: earliest first, undated last, stable, non-mutating", () => {
  let l = ["a", "b", "c", "d", "e"].reduce((acc, x) => T.addTodo(acc, x), []);
  l = T.setDueDate(l, 2, "2026-05-01");
  l = T.setDueDate(l, 3, "2026-01-01");
  l = T.setDueDate(l, 4, "2026-05-01");
  const before = l.map((t) => t.text);
  assert.deepEqual(T.sortTodos(l, "due").map((t) => t.text), ["c", "b", "d", "a", "e"]);
  assert.deepEqual(l.map((t) => t.text), before);
  assert.equal(T.sortTodos(l, "added"), l);
});

test("due dates survive save/load", () => {
  const s = fakeStorage();
  const l = T.addTodo([], "a", 1, "2026-03-04");
  T.saveTodos(s, l);
  assert.deepEqual(T.loadTodos(s), l);
});
