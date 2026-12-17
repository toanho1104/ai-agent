"use client";
import { useState, type FormEvent } from "react";
import { Avatar, Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select } from "@/components/ui";
import { addMember, removeMember, setRole } from "@/lib/actions";
import { validateMemberForm } from "@/lib/validate";
import type { Role } from "@/lib/types";
import { mutate, useApp } from "@/components/app/AppProvider";

const ROLES: Role[] = ["owner", "admin", "member"];

function AddMemberModal({ onClose }: { onClose: () => void }) {
  const { data, toast } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRoleV] = useState<Role>("member");
  const [errors, setErrors] = useState<Record<string, string>>({});
  function submit(e: FormEvent) {
    e.preventDefault();
    const errs = validateMemberForm({ name, email }, data.users);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    mutate((d, c) => addMember(d, { name, email, role }, c));
    toast({ message: `${name.trim()} added`, tone: "success" });
    onClose();
  }
  return (
    <Modal open onClose={onClose} title="Add member" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="member-form">Add member</Button></>}>
      <form id="member-form" onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label="Name" error={errors.name}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} autoFocus />}</Field>
        <Field label="Email" error={errors.email}>{(p) => <Input {...p} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
        <Field label="Role">{(p) => <Select {...p} value={role} onChange={(e) => setRoleV(e.target.value as Role)}>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</Select>}</Field>
      </form>
    </Modal>
  );
}

export default function TeamPage() {
  const { data, me, confirm, toast } = useApp();
  const [adding, setAdding] = useState(false);
  const canManage = me.role === "owner" || me.role === "admin";

  async function remove(userId: string) {
    const u = data.users.find((x) => x.id === userId)!;
    const n = data.tasks.filter((t) => t.assigneeId === userId).length;
    if (!(await confirm({ title: "Remove member", message: `Remove ${u.name}? ${n} task${n === 1 ? "" : "s"} will be unassigned.`, confirmLabel: "Remove", danger: true }))) return;
    const r = mutate((d, c) => removeMember(d, userId, c));
    if (r.error) toast({ message: r.error, tone: "danger" });
    else toast({ message: `${u.name} removed`, tone: "success" });
  }
  function changeRole(userId: string, role: Role) {
    const r = mutate((d) => setRole(d, userId, role));
    if (r.error) toast({ message: r.error, tone: "danger" });
  }

  return (
    <>
      <PageHeader title="Team" description={`${data.users.length} members`} actions={canManage ? <Button onClick={() => setAdding(true)}>Add member</Button> : undefined} />
      {data.users.length === 0 ? <EmptyState title="No members" /> : (
        <ul className="grid gap-4 md:grid-cols-2">
          {data.users.map((u) => {
            const open = data.tasks.filter((t) => t.assigneeId === u.id && t.status !== "done").length;
            const projects = data.projects.filter((p) => p.memberIds.includes(u.id));
            return (
              <li key={u.id}>
                <Card className="p-5">
                  <div className="flex items-start gap-3">
                    <Avatar name={u.name} color={u.color} size={40} />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{u.name}{u.id === me.id ? <span className="ml-2 text-xs text-muted">(you)</span> : null}</p>
                      <p className="truncate text-[13px] text-muted">{u.email}</p>
                    </div>
                    {canManage ? (
                      <Select aria-label={`Role for ${u.name}`} className="w-28" value={u.role} onChange={(e) => changeRole(u.id, e.target.value as Role)}>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</Select>
                    ) : <Badge tone={u.role === "owner" ? "primary" : "neutral"}>{u.role}</Badge>}
                  </div>
                  <p className="mt-3 text-[13px]"><span className="font-medium">{open}</span> open task{open === 1 ? "" : "s"}</p>
                  <p className="mt-1 text-[13px] text-muted">{projects.length ? projects.map((p) => p.name).join(", ") : "Not in any project"}</p>
                  {canManage ? <div className="mt-3"><Button size="sm" variant="secondary" disabled={u.id === me.id} title={u.id === me.id ? "You can't remove yourself" : undefined} onClick={() => remove(u.id)}>Remove<span className="sr-only"> {u.name}</span></Button></div> : null}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
      {adding ? <AddMemberModal onClose={() => setAdding(false)} /> : null}
    </>
  );
}
