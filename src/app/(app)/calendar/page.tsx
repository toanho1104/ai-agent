import { Suspense } from "react";
import { CalendarView } from "@/components/views/CalendarView";
import { Spinner } from "@/components/ui";

export default function CalendarPage() {
  return (
    <Suspense fallback={<Spinner label="Loading calendar" />}>
      <CalendarView />
    </Suspense>
  );
}
