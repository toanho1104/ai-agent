"use client";
import { useState, type FormEvent } from "react";
import { Avatar, Button, Field, Textarea, useToast } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { formatDate } from "@/lib/dates";
import { addComment, deleteComment } from "@/lib/mutations";
import { getData, useAppData, useUpdate } from "@/lib/store";
import { userById } from "@/lib/selectors";
import { LABEL_COLORS, type Task } from "@/lib/types";

export function Comments({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const data = useAppData()!;
  const update = useUpdate();
  const toast = useToast();
  const [body, setBody] = useState("");
  const comments = data.comments.filter((c) => c.taskId === task.id);
  const names = data.users.flatMap((u) => [u.name, u.name.split(/\s+/)[0]!]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    update((d) => addComment(d, task.id, body));
    setBody("");
  };
  const remove = (id: string) => {
    const r = deleteComment(getData(), id);
    update(() => r.data);
    toast({ message: "Comment deleted", action: { label: "Undo", onClick: () => update(r.restore) } });
  };

  return (
    <section aria-label="Comments" className="flex flex-col gap-3">
      <h2 className="text-[15px] font-semibold">Comments <span className="text-[13px] font-normal text-muted">{comments.length}</span></h2>
      <ul className="flex flex-col gap-3">
        {comments.map((c) => {
          const a = userById(data, c.authorId);
          return (
            <li key={c.id} className="flex gap-3">
              <Avatar name={a?.name ?? "?"} color={a?.color ?? LABEL_COLORS[7]} size={28} />
              <div className="min-w-0 flex-1 text-sm">
                <p className="text-[13px] text-muted"><span className="font-medium text-text">{a?.name ?? "Unknown"}</span> · {formatDate(c.createdAt, data.settings.dateFormat)}</p>
                <Markdown source={c.body} mentionNames={names} />
              </div>
              {c.authorId === data.settings.currentUserId && !readOnly && (
                <Button size="sm" variant="ghost" aria-label="Delete comment" onClick={() => remove(c.id)}>Delete</Button>
              )}
            </li>
          );
        })}
        {comments.length === 0 && <li className="text-[13px] text-muted">No comments yet.</li>}
      </ul>
      {!readOnly && (
        <form onSubmit={submit} className="flex flex-col gap-2">
          <Field label="Add a comment" hint="Type @Name to mention a teammate. Supports **bold**, *italic*, `code`.">
            {(p) => <Textarea {...p} value={body} onChange={(e) => setBody(e.target.value)} />}
          </Field>
          <div><Button type="submit" disabled={!body.trim()}>Comment</Button></div>
        </form>
      )}
    </section>
  );
}
