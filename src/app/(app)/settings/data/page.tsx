import { Suspense } from "react";
import { Spinner } from "@/components/ui";
import { DataView } from "@/components/views/DataView";

export default function DataPage() {
  return (
    <Suspense fallback={<Spinner label="Loading data" />}>
      <DataView />
    </Suspense>
  );
}
