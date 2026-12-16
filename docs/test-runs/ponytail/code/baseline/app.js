(function () {
  let todos = Todos.loadTodos(localStorage);
  let filter = "all";
  let sort = "added";

  const form = document.getElementById("add-form");
  const input = document.getElementById("new-todo");
  const list = document.getElementById("list");
  const empty = document.getElementById("empty");
  const filters = document.getElementById("filters");
  const dueInput = document.getElementById("new-due");
  const sortSel = document.getElementById("sort");

  function update(next) {
    todos = next;
    Todos.saveTodos(localStorage, todos);
    render();
  }

  function render() {
    list.textContent = "";
    const visible = Todos.sortTodos(Todos.filterTodos(todos, filter), sort);
    const today = Todos.todayString();
    for (const t of visible) {
      const li = document.createElement("li");
      li.className = (t.done ? "done " : "") + (Todos.isOverdue(t, today) ? "overdue" : "");

      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = t.done;
      box.setAttribute("aria-label", "Mark done");
      box.addEventListener("change", () => update(Todos.toggleTodo(todos, t.id)));

      const span = document.createElement("span");
      span.textContent = t.text;

      const due = document.createElement("input");
      due.type = "date";
      due.className = "due";
      due.value = t.dueDate || "";
      due.setAttribute("aria-label", "Due date");
      due.addEventListener("change", () => update(Todos.setDueDate(todos, t.id, due.value)));

      const del = document.createElement("button");
      del.className = "delete";
      del.textContent = "Delete";
      del.addEventListener("click", () => update(Todos.deleteTodo(todos, t.id)));

      li.append(box, span, due, del);
      list.append(li);
    }
    empty.hidden = visible.length > 0;
    for (const b of filters.querySelectorAll("button")) {
      b.classList.toggle("active", b.dataset.filter === filter);
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    update(Todos.addTodo(todos, input.value, Date.now(), dueInput.value));
    input.value = "";
    dueInput.value = "";
    input.focus();
  });

  filters.addEventListener("click", (e) => {
    const f = e.target.dataset && e.target.dataset.filter;
    if (f) { filter = f; render(); }
  });

  sortSel.addEventListener("change", () => { sort = sortSel.value; render(); });

  render();
})();
