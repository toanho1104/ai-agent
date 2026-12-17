"use client";
import { useParams } from "next/navigation";
import { PageHeader } from "@/components/ui";

/** Placeholder body for routes later tasks fill in. */
export function StubView({ title }: { title: string }) {
  const { id } = useParams<{ id?: string }>();
  return <PageHeader title={title} description={id ? `ID: ${id}` : undefined} />;
}
