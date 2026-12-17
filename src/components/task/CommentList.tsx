"use client";
import { useState, type FormEvent } from "react";
import { IconTrash } from "@/components/icons";
import { Markdown } from "@/components/markdown/Markdown";
import { Avatar, Button, Textarea } from "@/components/ui";
import { now } from "@/lib/clock";
import { relativeTime } from "@/lib/dates";
import { LABEL_COLORS, type Task } from "@/lib/types";
import { useActions } from "@/store/actions";
import { useCurrentUser, useLoaded } from "@/store/hooks";

export function CommentList({ task, readOnly = false }: { task: Task; readOnly?: boolean }) {
  const d = useLoaded();
  const me = useCurrentUser();
  const actions = useActions();
  const [body, setBody] = useState("");
  const project = d.projects.find((p) => p.id === task.projectId);
  const members = d.users.filter((u) => project?.memberIds.includes(u.id));
  // Oldest first, newest last; ISO strings compare lexically and the sort is stable.
  const comments = d.comments.filter((c) => c.taskId === task.id).sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    if (actions.addComment(task.id, body)) setBody("");
  };

  return (
    <section aria-label="Comments" className="flex flex-col gap-3">
      <h2 className="text-[15px] font-semibold">Comments ({comments.length})</h2>
      {comments.length === 0 ? (
        <p className="text-[13px] text-muted">No comments yet. Start the conversation.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {comments.map((c) => {
            const author = d.users.find((u) => u.id === c.authorId);
            return (
              <li key={c.id} className="flex gap-3 rounded-lg border border-border bg-surface p-3">
                <Avatar name={author?.name ?? "Unknown"} color={author?.color ?? LABEL_COLORS[7]} size={28} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span><span className="font-medium">{author?.name ?? "Unknown user"}</span> <span className="text-muted">{relativeTime(c.createdAt, now())}</span></span>
                    {c.authorId === me.id && !readOnly ? (
                      <Button variant="ghost" size="sm" aria-label="Delete comment" onClick={() => actions.deleteComment(c.id)}>
                        <IconTrash size={14} />
                      </Button>
                    ) : null}
                  </div>
                  <Markdown source={c.body} members={members} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {readOnly ? null : (
        <form onSubmit={submit} className="flex flex-col items-end gap-2">
          <Textarea aria-label="New comment" placeholder="Write a comment. Markdown and @mentions work." value={body} onChange={(e) => setBody(e.target.value)} />
          <Button type="submit" disabled={!body.trim()}>Add comment</Button>
        </form>
      )}
    </section>
  );
}
