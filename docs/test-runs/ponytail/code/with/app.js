let todos = Todos.load(localStorage);
let mode = 'all';
let sortDue = false;
// Local date, not toISOString (UTC would flip overdue at the wrong hour).
const today = () => new Date().toLocaleDateString('sv');
const $ = id => document.getElementById(id);

function commit(next) {
  todos = next;
  Todos.save(localStorage, todos);
  render();
}

function render() {
  const list = $('list');
  list.replaceChildren(...(sortDue ? Todos.sortByDue : x => x)(Todos.filter(todos, mode)).map(t => {
    const li = document.createElement('li');
    li.className = (t.done ? 'done ' : '') + (Todos.isOverdue(t, today()) ? 'overdue' : '');
    const cb = Object.assign(document.createElement('input'), { type: 'checkbox', checked: t.done });
    cb.setAttribute('aria-label', 'Done: ' + t.text);
    cb.onchange = () => commit(Todos.toggle(todos, t.id));
    const span = document.createElement('span');
    span.textContent = t.text; // textContent: no HTML injection
    const del = Object.assign(document.createElement('button'), { textContent: '✕' });
    del.setAttribute('aria-label', 'Delete: ' + t.text);
    del.onclick = () => commit(Todos.remove(todos, t.id));
    const due = Object.assign(document.createElement('input'), { type: 'date', value: t.due || '' });
    due.setAttribute('aria-label', 'Due date: ' + t.text);
    due.onchange = () => commit(Todos.setDue(todos, t.id, due.value));
    li.append(cb, span, due, del);
    return li;
  }));
  document.querySelectorAll('#filters button').forEach(b =>
    b.setAttribute('aria-pressed', b.dataset.f === mode));
}

$('form').onsubmit = e => {
  e.preventDefault();
  commit(Todos.add(todos, $('text').value, undefined, $('due').value));
  $('text').value = '';
  $('due').value = '';
};
$('sort').onclick = () => {
  sortDue = !sortDue;
  $('sort').setAttribute('aria-pressed', sortDue);
  render();
};
$('filters').onclick = e => {
  if (e.target.dataset.f) { mode = e.target.dataset.f; render(); }
};
render();
