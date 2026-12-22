import { available, isOverdue, loansOf, openLoans } from "./lib/library.ts";
import type { Book, Day, Library, Member } from "./lib/types.ts";

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
const post = (action: string, label: string, fields: Record<string, string> = {}): string =>
  `<form method="post" action="${action}" style="display:inline">${Object.entries(fields).map(([k, v]) => `<input type="hidden" name="${k}" value="${esc(v)}">`).join("")}<button>${label}</button></form>`;

export function page(lib: Library, actor: Member, title: string, body: string, flash = ""): string {
  const options = lib.members.map((m) => `<option value="${m.id}"${m.id === actor.id ? " selected" : ""}>${esc(m.name)} (${m.role})</option>`).join("");
  return `<!doctype html><meta charset="utf-8"><title>${esc(title)} · Bookshelf</title>
<style>body{font:15px system-ui;max-width:760px;margin:2rem auto;padding:0 1rem}table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:.35rem .5rem;border-bottom:1px solid #ddd}.overdue{color:#b91c1c}.flash{background:#fef3c7;padding:.5rem}</style>
<header><a href="/">Catalogue</a> · <a href="/members/${actor.id}">My books</a>
<form method="post" action="/act-as" style="float:right">Acting as <select name="memberId" onchange="this.form.submit()">${options}</select></form></header>
${flash ? `<p class="flash">${esc(flash)}</p>` : ""}<h1>${esc(title)}</h1>${body}`;
}

export function catalogue(lib: Library, actor: Member): string {
  const rows = lib.books.map((b) => `<tr><td><a href="/books/${b.id}">${esc(b.title)}</a></td><td>${esc(b.author)}</td><td>${b.copies}</td><td>${available(lib, b)}</td></tr>`).join("");
  const add = actor.role === "librarian" ? `<h2>Add a book</h2><form method="post" action="/books"><input name="title" placeholder="Title" required> <input name="author" placeholder="Author"> <input name="copies" type="number" min="1" value="1"> <button>Add</button></form>` : "";
  return `<table><tr><th>Title</th><th>Author</th><th>Copies</th><th>Available</th></tr>${rows}</table>${add}`;
}

export function bookPage(lib: Library, actor: Member, book: Book, day: Day): string {
  const out = openLoans(lib).filter((l) => l.bookId === book.id);
  const who = (id: string): string => (actor.role === "librarian" || actor.id === id ? esc(lib.members.find((m) => m.id === id)?.name ?? "?") : "a member");
  const list = out.length ? `<ul>${out.map((l) => `<li class="${isOverdue(l, day) ? "overdue" : ""}">On loan to ${who(l.memberId)} until ${l.dueOn}</li>`).join("")}</ul>` : "<p>All copies are on the shelf.</p>";
  const borrow = available(lib, book) > 0 ? post(`/books/${book.id}/borrow`, "Borrow", { memberId: actor.id }) : "<p>No copy is available right now.</p>";
  const remove = actor.role === "librarian" ? post(`/books/${book.id}/remove`, "Remove from catalogue") : "";
  return `<p>${esc(book.author)} · ${book.copies} ${book.copies === 1 ? "copy" : "copies"}, ${available(lib, book)} available</p>${list}${borrow} ${remove}`;
}

export function memberPage(lib: Library, actor: Member, member: Member, day: Day): string {
  if (actor.role !== "librarian" && actor.id !== member.id) return "<p>You can only see your own books.</p>";
  const loans = loansOf(lib, member.id);
  if (!loans.length) return "<p>No books at the moment.</p>";
  const rows = loans.map((l) => { const b = lib.books.find((x) => x.id === l.bookId);
    return `<tr class="${isOverdue(l, day) ? "overdue" : ""}"><td>${esc(b?.title ?? "?")}</td><td>${l.dueOn}${isOverdue(l, day) ? " (overdue)" : ""}</td><td>${post(`/loans/${l.id}/return`, "Return")} ${l.renewed ? "" : post(`/loans/${l.id}/renew`, "Renew")}</td></tr>`; }).join("");
  return `<table><tr><th>Book</th><th>Due</th><th></th></tr>${rows}</table>`;
}
