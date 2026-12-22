import { commentsFor } from "@/lib/comments/comments";
import { userName } from "@/lib/people/identity";
import { formatTimestampWith } from "@/lib/tasks";
import type { AppData } from "@/lib/types";

/** Comments of a task, oldest first, with author and time. */
export function CommentList({ data, taskId }: { data: AppData; taskId: string }) {
  const comments = commentsFor(data, taskId);
  if (comments.length === 0) return <p className="text-[13px] text-muted">No comments yet.</p>;
  return (
    <ul className="space-y-3">
      {comments.map((c) => (
        <li key={c.id} data-testid="comment" className="text-sm">
          <p className="text-[13px] text-muted"><span className="font-medium text-text">{userName(data, c.authorId)}</span> · <span data-testid="comment-time">{formatTimestampWith(c.createdAt, data.settings.dateFormat)}</span></p>
          <p className="whitespace-pre-wrap">{c.body}</p>
        </li>
      ))}
    </ul>
  );
}
