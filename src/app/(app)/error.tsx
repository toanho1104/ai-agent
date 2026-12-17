"use client";
import { Button, EmptyState } from "@/components/ui";
import { resetToSeed } from "@/lib/store";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <EmptyState
      title="Something went wrong"
      description={error.message || "An unexpected error occurred. Your stored data may be damaged."}
      action={
        <div className="flex gap-2">
          <Button variant="secondary" onClick={reset}>Try again</Button>
          <Button variant="danger" onClick={() => { resetToSeed(); reset(); }}>Reset to demo data</Button>
        </div>
      }
    />
  );
}
