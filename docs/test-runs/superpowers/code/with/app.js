(function () {
  let todos = Todos.loadTodos(localStorage);
  let filter = 'all';
  let sortMode = 'manual';

  const list = document.getElementById('list');
  const empty = document.getElementById('empty');
  const form = document.getElementById('add-form');
  const input = document.getElementById('new-todo');
  const dueInput = document.getElementById('new-due');
  const sortBox = document.getElementById('sort-due');
  const filterButtons = document.querySelectorAll('.filters button');

  function update(next) {
    todos = next;
    Todos.saveTodos(localStorage, todos);
    render();
  }

  function render() {
    const visible = Todos.sortTodos(Todos.filterTodos(todos, filter), sortMode);
    const today = Todos.todayString();
    list.textContent = '';
    visible.forEach((t) => {
      const li = document.createElement('li');
      if (t.done) li.className = 'done';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = t.done;
      cb.setAttribute('aria-label', 'Mark done: ' + t.text);
      cb.addEventListener('change', () => update(Todos.toggleTodo(todos, t.id)));

      const span = document.createElement('span');
      span.textContent = t.text;

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'delete';
      del.textContent = 'Delete';
      del.setAttribute('aria-label', 'Delete: ' + t.text);
      del.addEventListener('click', () => update(Todos.deleteTodo(todos, t.id)));

      const due = document.createElement('input');
      due.type = 'date';
      due.className = 'due';
      due.value = t.dueDate || '';
      due.setAttribute('aria-label', 'Due date: ' + t.text);
      due.addEventListener('change', () => update(Todos.setDueDate(todos, t.id, due.value)));

      const overdue = Todos.isOverdue(t, today);
      if (overdue) {
        li.classList.add('overdue');
        due.title = 'Overdue';
      }

      li.append(cb, span, due, del);
      list.appendChild(li);
    });
    empty.hidden = visible.length > 0;
    filterButtons.forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    update(Todos.addTodo(todos, input.value, dueInput.value));
    input.value = '';
    dueInput.value = '';
    input.focus();
  });

  filterButtons.forEach((b) =>
    b.addEventListener('click', () => { filter = b.dataset.filter; render(); }));

  sortBox.addEventListener('change', () => {
    sortMode = sortBox.checked ? 'due' : 'manual';
    render();
  });

  render();
})();
