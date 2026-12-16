(function () {
  const T = window.Todos;
  let todos = T.loadTodos(localStorage);
  let filter = 'all';
  let sortDue = false;

  const form = document.getElementById('add-form');
  const input = document.getElementById('new-todo');
  const list = document.getElementById('todo-list');
  const empty = document.getElementById('empty');
  const count = document.getElementById('count');
  const dueInput = document.getElementById('new-due');
  const sortBox = document.getElementById('sort-due');
  const filterBtns = document.querySelectorAll('[data-filter]');

  function update(next) {
    todos = next;
    try { T.saveTodos(localStorage, todos); } catch (e) { /* storage full/disabled */ }
    render();
  }

  function render() {
    list.textContent = '';
    let visible = T.filterTodos(todos, filter);
    if (sortDue) visible = T.sortByDueDate(visible);
    const today = T.todayString();
    for (const todo of visible) {
      const li = document.createElement('li');
      const overdue = T.isOverdue(todo, today);
      li.className = (todo.done ? 'done ' : '') + (overdue ? 'overdue' : '');

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = todo.done;
      cb.setAttribute('aria-label', 'Mark "' + todo.text + '" as done');
      cb.addEventListener('change', () => update(T.toggleTodo(todos, todo.id)));

      const span = document.createElement('span');
      span.textContent = todo.text; // textContent: no HTML injection

      const due = document.createElement('input');
      due.type = 'date';
      due.className = 'due';
      due.value = todo.dueDate || '';
      due.setAttribute('aria-label', 'Due date for "' + todo.text + '"');
      due.addEventListener('change', () => update(T.setDueDate(todos, todo.id, due.value)));

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'delete';
      del.textContent = '×';
      del.setAttribute('aria-label', 'Delete "' + todo.text + '"');
      del.addEventListener('click', () => update(T.deleteTodo(todos, todo.id)));

      li.append(cb, span, due, del);
      list.append(li);
    }
    empty.hidden = visible.length > 0;
    const left = todos.filter((t) => !t.done).length;
    count.textContent = left + (left === 1 ? ' item left' : ' items left');
    filterBtns.forEach((b) => {
      const on = b.dataset.filter === filter;
      b.classList.toggle('selected', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    update(T.addTodo(todos, input.value, undefined, dueInput.value));
    input.value = '';
    dueInput.value = '';
    input.focus();
  });

  filterBtns.forEach((b) =>
    b.addEventListener('click', () => { filter = b.dataset.filter; render(); })
  );

  sortBox.addEventListener('change', () => { sortDue = sortBox.checked; render(); });

  render();
})();
