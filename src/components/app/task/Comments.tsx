"use client";
import { useState, type FormEvent } from "react";
import { Button, Card, CardHeader, Field, Textarea } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import { relativeTime } from "@/lib/dates";
import type { Task } from "@/lib/types";
import { Markdown } from "../Markdown";
import { UserAvatar } from "../common";

export function Comments({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const { data, me, actions } = useApp();
  const [body, setBody] = useState("");
  const comments = data.comments.filter((c) => c.taskId === task.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const submit = (e: FormEvent) => { e.preventDefault(); if (!body.trim()) return; actions.addComment(task.id, body); setBody(""); };
  return (
    <Card>
      <CardHeader title={`Comments (${comments.length})`} />
      {comments.length === 0 ? <p className="px-5 py-4 text-[13px] text-muted">No comments yet.</p> : (
        <ul>
          {comments.map((c) => {
            const author = data.users.find((u) => u.id === c.authorId);
            return (
              <li key={c.id} className="flex gap-3 border-b border-border px-5 py-3 last:border-b-0">
                {author ? <UserAvatar user={author} size={28} /> : <span className="size-7 rounded-full bg-surface-2" aria-hidden />}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span><span className="font-medium">{author?.name ?? "Former member"}</span> <span className="text-muted">· {relativeTime(c.createdAt)}</span></span>
                    {c.authorId === me.id ? <Button size="sm" variant="ghost" onClick={() => actions.deleteComment(c.id)} aria-label="Delete comment">Delete</Button> : null}
                  </div>
                  <Markdown body={c.body} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {!readOnly ? (
        <form onSubmit={submit} className="space-y-2 border-t border-border p-4">
          <Field label="Add a comment" hint="Use @Name to mention a teammate. **bold**, *italic*, `code` and links are supported.">
            {(p) => <Textarea {...p} value={body} onChange={(e) => setBody(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(e); }} />}
          </Field>
          <Button type="submit" disabled={!body.trim()}>Comment</Button>
        </form>
      ) : null}
    </Card>
  );
}
