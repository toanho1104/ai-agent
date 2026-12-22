import { feedGroups } from "@/lib/activity/feed";
import { formatDueDate } from "@/lib/tasks";
import type { AppData } from "@/lib/types";

/** Recent activity, grouped by day, newest day first. */
export function ActivityFeed({ data }: { data: AppData }) {
  const groups = feedGroups(data);
  if (groups.length === 0) return <p className="text-[13px] text-muted">No activity yet.</p>;
  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <section key={g.day} data-testid="feed-group">
          <h2 className="mb-2 text-[13px] font-medium text-muted">{formatDueDate(g.day)}</h2>
          <ul className="space-y-1 text-sm">
            {g.items.map((a) => <li key={a.id} data-testid="feed-item">{a.message}</li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}
