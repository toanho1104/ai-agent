import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addTodo, toggleTodo, deleteTodo, filterTodos, loadTodos, saveTodos, STORAGE_KEY,
  setDueDate, isOverdue, sortByDueDate, normalizeDueDate, todayString,
} from "../todos.js";

function fakeStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
  };
}

const sample = [
  { id: "a", text: "one", done: false, dueDate: null },
  { id: "b", text: "two", done: true, dueDate: null },
];

test("addTodo appends a trimmed, not-done todo without mutating input", () => {
  const before = [];
  const after = addTodo(before, "  buy milk  ", null, "x");
  assert.deepEqual(after, [{ id: "x", text: "buy milk", done: false, dueDate: null }]);
  assert.equal(before.length, 0);
});

test("addTodo ignores blank text", () => {
  assert.equal(addTodo(sample, "   "), sample);
  assert.equal(addTodo(sample, undefined), sample);
});

test("addTodo generates unique ids", () => {
  const list = addTodo(addTodo([], "a"), "b");
  assert.notEqual(list[0].id, list[1].id);
});

test("toggleTodo flips done both ways, only for the given id", () => {
  const once = toggleTodo(sample, "a");
  assert.equal(once[0].done, true);
  assert.equal(once[1].done, true);
  assert.equal(toggleTodo(once, "a")[0].done, false);
  assert.equal(sample[0].done, false); // not mutated
});

test("deleteTodo removes by id; unknown id is a no-op", () => {
  assert.deepEqual(deleteTodo(sample, "a").map((t) => t.id), ["b"]);
  assert.equal(deleteTodo(sample, "zzz").length, 2);
});

test("filterTodos handles all / active / done / unknown", () => {
  assert.equal(filterTodos(sample, "all").length, 2);
  assert.deepEqual(filterTodos(sample, "active").map((t) => t.id), ["a"]);
  assert.deepEqual(filterTodos(sample, "done").map((t) => t.id), ["b"]);
  assert.equal(filterTodos(sample, "bogus").length, 2);
});

test("saveTodos / loadTodos round-trip", () => {
  const s = fakeStorage();
  assert.equal(saveTodos(s, sample), true);
  assert.ok(STORAGE_KEY in s.data);
  assert.deepEqual(loadTodos(s), sample);
});

test("loadTodos returns [] for missing, corrupt, or non-array data", () => {
  assert.deepEqual(loadTodos(fakeStorage()), []);
  assert.deepEqual(loadTodos(fakeStorage({ [STORAGE_KEY]: "{not json" })), []);
  assert.deepEqual(loadTodos(fakeStorage({ [STORAGE_KEY]: '{"a":1}' })), []);
});

test("loadTodos drops malformed entries", () => {
  const raw = JSON.stringify([sample[0], { id: 1 }, null, "x"]);
  assert.deepEqual(loadTodos(fakeStorage({ [STORAGE_KEY]: raw })), [sample[0]]);
});

test("saveTodos returns false when storage throws", () => {
  const s = { setItem() { throw new Error("quota"); } };
  assert.equal(saveTodos(s, sample), false);
});

test("addTodo stores a valid due date and drops an invalid one", () => {
  assert.equal(addTodo([], "a", "2026-03-05")[0].dueDate, "2026-03-05");
  assert.equal(addTodo([], "a", "2026-02-30")[0].dueDate, null);
  assert.equal(addTodo([], "a", "")[0].dueDate, null);
  assert.equal(addTodo([], "a")[0].dueDate, null);
});

test("normalizeDueDate accepts only real YYYY-MM-DD dates", () => {
  assert.equal(normalizeDueDate("2024-02-29"), "2024-02-29");
  assert.equal(normalizeDueDate("2025-02-29"), null);
  assert.equal(normalizeDueDate("03/05/2026"), null);
  assert.equal(normalizeDueDate(42), null);
});

test("setDueDate sets, edits and clears for one todo without mutating", () => {
  const set = setDueDate(sample, "a", "2026-01-01");
  assert.equal(set[0].dueDate, "2026-01-01");
  assert.equal(set[1].dueDate, null);
  assert.equal(sample[0].dueDate, null);
  assert.equal(setDueDate(set, "a", "2026-02-02")[0].dueDate, "2026-02-02");
  assert.equal(setDueDate(set, "a", "")[0].dueDate, null);
});

test("todayString formats local date with padding", () => {
  assert.equal(todayString(new Date(2026, 0, 5)), "2026-01-05");
});

test("isOverdue: past + not done only", () => {
  const today = "2026-06-15";
  assert.equal(isOverdue({ done: false, dueDate: "2026-06-14" }, today), true);
  assert.equal(isOverdue({ done: false, dueDate: "2026-06-15" }, today), false);
  assert.equal(isOverdue({ done: false, dueDate: "2026-06-16" }, today), false);
  assert.equal(isOverdue({ done: true, dueDate: "2026-06-14" }, today), false);
  assert.equal(isOverdue({ done: false, dueDate: null }, today), false);
});

test("sortByDueDate: ascending, undated last, stable, non-mutating", () => {
  const list = [
    { id: "n1", dueDate: null },
    { id: "c", dueDate: "2026-03-01" },
    { id: "a", dueDate: "2026-01-01" },
    { id: "n2", dueDate: null },
    { id: "a2", dueDate: "2026-01-01" },
  ];
  assert.deepEqual(sortByDueDate(list).map((t) => t.id), ["a", "a2", "c", "n1", "n2"]);
  assert.equal(list[0].id, "n1");
});

test("loadTodos migrates legacy todos without dueDate and cleans bad ones", () => {
  const raw = JSON.stringify([{ id: "o", text: "old", done: false }, { id: "p", text: "p", done: false, dueDate: "junk" }]);
  const loaded = loadTodos(fakeStorage({ [STORAGE_KEY]: raw }));
  assert.deepEqual(loaded.map((t) => t.dueDate), [null, null]);
});
