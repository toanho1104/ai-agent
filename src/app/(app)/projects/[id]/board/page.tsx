import { Suspense } from "react";
import { BoardView } from "@/components/views/BoardView";
import { Spinner } from "@/components/ui";

export default function BoardPage() {
  return (
    <Suspense fallback={<Spinner label="Loading board" />}>
      <BoardView />
    </Suspense>
  );
}
