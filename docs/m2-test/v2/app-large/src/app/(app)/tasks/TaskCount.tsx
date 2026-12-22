import { countNoun } from "@/lib/text";

export function TaskCount({ n }: { n: number }) {
  return <p data-testid="task-count" className="text-[13px] text-muted">{countNoun(n, "task")}</p>;
}
