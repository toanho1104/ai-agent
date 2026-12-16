import {
  addTodo, toggleTodo, deleteTodo, filterTodos, loadTodos, saveTodos,
  setDueDate, isOverdue, sortByDueDate, todayString,
} from "./todos.js";

let todos = loadTodos(localStorage);
let filter = "all";
let sortByDue = false;

const form = document.getElementById("add-form");
const input = document.getElementById("new-todo");
const list = document.getElementById("todo-list");
const dueInput = document.getElementById("new-due");
const sortBox = document.getElementById("sort-due");
const empty = document.getElementById("empty");
const count = document.getElementById("count");
const filterButtons = document.querySelectorAll("[data-filter]");

function update(next) {
  todos = next;
  saveTodos(localStorage, todos);
  render();
}

function render() {
  list.replaceChildren();
  const today = todayString();
  const visible = filterTodos(todos, filter);
  for (const todo of sortByDue ? sortByDueDate(visible) : visible) {
    const li = document.createElement("li");
    li.className = [todo.done && "done", isOverdue(todo, today) && "overdue"].filter(Boolean).join(" ");

    const label = document.createElement("label");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = todo.done;
    box.addEventListener("change", () => update(toggleTodo(todos, todo.id)));
    const span = document.createElement("span");
    span.textContent = todo.text; // textContent: no HTML injection
    label.append(box, " ", span);

    const due = document.createElement("input");
    due.type = "date";
    due.className = "due";
    due.value = todo.dueDate ?? "";
    due.setAttribute("aria-label", `Due date for "${todo.text}"`);
    due.addEventListener("change", () => update(setDueDate(todos, todo.id, due.value)));

    const del = document.createElement("button");
    del.type = "button";
    del.className = "delete";
    del.textContent = "×";
    del.setAttribute("aria-label", `Delete "${todo.text}"`);
    del.addEventListener("click", () => update(deleteTodo(todos, todo.id)));

    li.append(label, due, del);
    list.append(li);
  }
  empty.hidden = list.children.length > 0;
  const left = filterTodos(todos, "active").length;
  count.textContent = `${left} item${left === 1 ? "" : "s"} left`;
  filterButtons.forEach((b) => b.classList.toggle("active", b.dataset.filter === filter));
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  update(addTodo(todos, input.value, dueInput.value));
  input.value = "";
  dueInput.value = "";
  input.focus();
});

filterButtons.forEach((b) =>
  b.addEventListener("click", () => { filter = b.dataset.filter; render(); }));

sortBox.addEventListener("change", () => { sortByDue = sortBox.checked; render(); });

render();
