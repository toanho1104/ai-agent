import { Suspense } from "react";
import { Spinner } from "@/components/ui";
import { LabelsView } from "@/components/views/LabelsView";

export default function LabelsPage() {
  return (
    <Suspense fallback={<Spinner label="Loading labels" />}>
      <LabelsView />
    </Suspense>
  );
}
