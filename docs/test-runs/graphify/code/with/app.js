import { todayString, addTodo, toggleTodo, deleteTodo, filterTodos, loadTodos, saveTodos, setDueDate, isOverdue, sortTodos } from './todos.js';

let todos = loadTodos(localStorage);
let filter = 'all';
let sortBy = 'created';

const form = document.getElementById('add-form');
const input = document.getElementById('new-todo');
const dueInput = document.getElementById('new-due');
const sortToggle = document.getElementById('sort-due');
const list = document.getElementById('list');
const empty = document.getElementById('empty');
const filterButtons = document.querySelectorAll('.filters button');

function commit(next) {
  todos = next;
  saveTodos(localStorage, todos);
  render();
}

function render() {
  list.replaceChildren();
  const visible = sortTodos(filterTodos(todos, filter), sortBy);
  const today = todayString();
  for (const t of visible) {
    const li = document.createElement('li');
    li.classList.toggle('done', t.done);
    li.classList.toggle('overdue', isOverdue(t, today));

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = t.done;
    cb.setAttribute('aria-label', `Mark "${t.text}" done`);
    cb.addEventListener('change', () => commit(toggleTodo(todos, t.id)));

    const span = document.createElement('span');
    span.textContent = t.text;

    const due = document.createElement('input');
    due.type = 'date';
    due.className = 'due';
    due.value = t.dueDate ?? '';
    due.setAttribute('aria-label', `Due date for "${t.text}"`);
    due.addEventListener('change', () => commit(setDueDate(todos, t.id, due.value)));

    const del = document.createElement('button');
    del.className = 'delete';
    del.textContent = '✕';
    del.setAttribute('aria-label', `Delete "${t.text}"`);
    del.addEventListener('click', () => commit(deleteTodo(todos, t.id)));

    li.append(cb, span, due, del);
    list.append(li);
  }
  empty.hidden = visible.length > 0;
  filterButtons.forEach((b) => b.classList.toggle('active', b.dataset.filter === filter));
  sortToggle.checked = sortBy === 'due';
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  commit(addTodo(todos, input.value, undefined, dueInput.value));
  input.value = '';
  dueInput.value = '';
  input.focus();
});

filterButtons.forEach((b) =>
  b.addEventListener('click', () => {
    filter = b.dataset.filter;
    render();
  })
);

sortToggle.addEventListener('change', () => {
  sortBy = sortToggle.checked ? 'due' : 'created';
  render();
});

render();
