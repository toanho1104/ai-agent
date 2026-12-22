"use client";
import { CapacityCard } from "@/components/app/CapacityCard";
import { Loaded } from "@/components/app/Loaded";
import { TeamTable } from "@/components/app/TeamTable";
import { PageHeader } from "@/components/ui";

export default function TeamPage() {
  return (
    <>
      <PageHeader title="Team" description="Who is on the team and how busy they are" />
      <Loaded>
        {(data) => (
          <div className="space-y-6">
            <CapacityCard data={data} />
            <TeamTable data={data} />
          </div>
        )}
      </Loaded>
    </>
  );
}
