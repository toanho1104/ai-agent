"use client";
import { ActivityFeed } from "@/components/app/ActivityFeed";
import { Loaded } from "@/components/app/Loaded";
import { PageHeader } from "@/components/ui";

export default function ActivityPage() {
  return (
    <>
      <PageHeader title="Activity" description="What happened recently" />
      <Loaded>{(data) => <ActivityFeed data={data} />}</Loaded>
    </>
  );
}
