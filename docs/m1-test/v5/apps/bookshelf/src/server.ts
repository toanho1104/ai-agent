import { createServer } from "node:http";
import { today } from "./lib/clock.ts";
import { addBook, borrow, giveBack, removeBook, renew } from "./lib/library.ts";
import { load, save } from "./lib/store.ts";
import type { Result } from "./lib/types.ts";
import { bookPage, catalogue, memberPage, page } from "./views.ts";

let flash = "";
createServer(async (req, res) => {
  const lib = load(); const url = new URL(req.url ?? "/", "http://x");
  const cookie = /actor=(\w+)/.exec(req.headers.cookie ?? "")?.[1];
  const actor = lib.members.find((m) => m.id === cookie) ?? lib.members[0];
  const html = (title: string, body: string): void => { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(page(lib, actor, title, body, flash)); flash = ""; };
  const back = (r: Result | null, to: string): void => { if (r) { if (r.ok) save(r.library); else flash = r.error; } res.writeHead(303, { location: to }); res.end(); };
  const parts = url.pathname.split("/").filter(Boolean);
  if (req.method === "POST") {
    let raw = ""; for await (const chunk of req) raw += chunk;
    const form = new URLSearchParams(raw); const ref = req.headers.referer ?? "/";
    if (url.pathname === "/act-as") { res.writeHead(303, { location: ref, "set-cookie": `actor=${form.get("memberId")}; Path=/` }); return void res.end(); }
    if (url.pathname === "/books") return back(addBook(lib, actor, form.get("title") ?? "", form.get("author") ?? "", Number(form.get("copies") ?? 1)), "/");
    if (parts[0] === "books" && parts[2] === "borrow") return back(borrow(lib, actor, form.get("memberId") ?? actor.id, parts[1], today()), ref);
    if (parts[0] === "books" && parts[2] === "remove") return back(removeBook(lib, actor, parts[1]), "/");
    if (parts[0] === "loans" && parts[2] === "return") return back(giveBack(lib, actor, parts[1], today()), ref);
    if (parts[0] === "loans" && parts[2] === "renew") return back(renew(lib, actor, parts[1], today()), ref);
    return back(null, "/");
  }
  if (parts.length === 0) return html("Catalogue", catalogue(lib, actor));
  const book = parts[0] === "books" ? lib.books.find((b) => b.id === parts[1]) : undefined;
  if (book) return html(book.title, bookPage(lib, actor, book, today()));
  const member = parts[0] === "members" ? lib.members.find((m) => m.id === parts[1]) : undefined;
  if (member) return html(member.name, memberPage(lib, actor, member, today()));
  res.writeHead(404); res.end("Not found");
}).listen(4173, () => console.log("Bookshelf on http://localhost:4173"));
