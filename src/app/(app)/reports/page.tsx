import { Suspense } from "react";
import { Spinner } from "@/components/ui";
import { ReportsView } from "@/components/views/ReportsView";

export default function ReportsPage() {
  return (
    <Suspense fallback={<Spinner label="Loading reports" />}>
      <ReportsView />
    </Suspense>
  );
}
