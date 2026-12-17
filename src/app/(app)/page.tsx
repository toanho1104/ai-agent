import { Suspense } from "react";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { Spinner } from "@/components/ui";

export default function Home() {
  return (
    <Suspense fallback={<Spinner label="Loading dashboard" />}>
      <DashboardView />
    </Suspense>
  );
}
