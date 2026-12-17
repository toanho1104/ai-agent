"use client";
import { useState } from "react";
import { useData, useMe, useMutate } from "@/components/app/AppProvider";
import { useConfirm } from "@/components/app/ConfirmProvider";
import { Avatar, Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, useToast } from "@/components/ui";
import { addMember, assignedCount, canManageTeam, changeRole, removeError, removeMember } from "@/lib/actions";
import type { Role } from "@/lib/types";
import { validateMemberForm } from "@/lib/validation";

const ROLES: Role[] = ["owner", "admin", "member"];

export function Team() {
  const data = useData();
  const me = useMe();
  const mutate = useMutate();
  const confirm = useConfirm();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const manage = canManageTeam(data, me.id);

  async function remove(userId: string) {
    const u = data.users.find((x) => x.id === userId)!;
    const err = removeError(data, userId, me.id);
    if (err) { toast({ message: err, tone: "danger" }); return; }
    const n = assignedCount(data, userId);
    const ok = await confirm({ title: "Remove member", message: `Remove ${u.name}? ${n ? `Their ${n} assigned task${n === 1 ? "" : "s"} will become unassigned.` : "They have no assigned tasks."}`, confirmLabel: "Remove", danger: true });
    if (!ok) return;
    const r = mutate((d, c) => removeMember(d, userId, c));
    if (r.error) toast({ message: r.error, tone: "danger" });
    else toast({ message: `${u.name} removed`, tone: "success" });
  }
  function role(userId: string, next: Role) {
    const r = mutate((d) => changeRole(d, userId, next));
    if (r.error) toast({ message: r.error, tone: "danger" });
  }
  return (
    <>
      <PageHeader title="Team" description={`${data.users.length} members`} actions={manage ? <Button onClick={() => setAdding(true)}>Add member</Button> : undefined} />
      {!manage ? <p className="mb-4 text-[13px] text-muted">Only owners and admins can manage members.</p> : null}
      {data.users.length === 0 ? <EmptyState title="No members" /> : (
        <ul className="grid gap-4 md:grid-cols-2">
          {data.users.map((u) => {
            const open = data.tasks.filter((t) => t.assigneeId === u.id && t.status !== "done").length;
            const projects = data.projects.filter((p) => p.memberIds.includes(u.id));
            return (
              <li key={u.id}>
                <Card className="flex h-full flex-col gap-3 p-5">
                  <div className="flex items-center gap-3">
                    <Avatar name={u.name} color={u.color} size={40} />
                    <div className="min-w-0 flex-1"><p className="truncate font-medium">{u.name}{u.id === me.id ? <span className="ml-2 text-xs text-muted">(you)</span> : null}</p><p className="truncate text-[13px] text-muted">{u.email}</p></div>
                    {manage ? (
                      <Select aria-label={`Role of ${u.name}`} className="w-28" value={u.role} onChange={(e) => role(u.id, e.target.value as Role)}>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</Select>
                    ) : <Badge tone="primary">{u.role}</Badge>}
                  </div>
                  <p className="text-[13px]"><span className="font-medium">{open}</span> open task{open === 1 ? "" : "s"}</p>
                  <div className="flex flex-wrap gap-1">{projects.length ? projects.map((p) => <Badge key={p.id}>{p.name}</Badge>) : <span className="text-[13px] text-muted">No projects</span>}</div>
                  {manage && u.id !== me.id ? <div><Button variant="danger" size="sm" onClick={() => remove(u.id)} aria-label={`Remove ${u.name}`}>Remove</Button></div> : null}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
      <Modal open={adding} onClose={() => setAdding(false)} title="Add member" footer={<><Button variant="secondary" onClick={() => setAdding(false)}>Cancel</Button><Button type="submit" form="member-form">Add member</Button></>}>
        {adding ? <MemberForm onDone={() => setAdding(false)} /> : null}
      </Modal>
    </>
  );
}

function MemberForm({ onDone }: { onDone: () => void }) {
  const data = useData();
  const mutate = useMutate();
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("member");
  const [errors, setErrors] = useState<ReturnType<typeof validateMemberForm>>({});
  return (
    <form id="member-form" noValidate className="flex flex-col gap-4" onSubmit={(e) => {
      e.preventDefault();
      const errs = validateMemberForm({ name, email }, data);
      setErrors(errs);
      if (Object.keys(errs).length) return;
      mutate((d, c) => addMember(d, { name, email, role }, c));
      toast({ message: `${name.trim()} added`, tone: "success" });
      onDone();
    }}>
      <Field label="Name" error={errors.name}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} autoFocus />}</Field>
      <Field label="Email" error={errors.email}>{(p) => <Input {...p} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
      <Field label="Role">{(p) => <Select {...p} value={role} onChange={(e) => setRole(e.target.value as Role)}>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</Select>}</Field>
    </form>
  );
}
