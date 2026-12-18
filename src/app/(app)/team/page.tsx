"use client";
import { useState, type FormEvent } from "react";
import { Avatar, Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Table, Td, Th, useToast } from "@/components/ui";
import { useApp, useConfirm } from "@/components/AppContext";
import { addMember, changeRole, removeMember } from "@/lib/ops";
import { LABEL_COLORS, type Role } from "@/lib/types";
import { validateMember } from "@/lib/validate";

export default function TeamPage() {
  const app = useApp();
  const confirm = useConfirm();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const canManage = app.me.role === "owner" || app.me.role === "admin";

  async function remove(id: string) {
    const u = app.users.get(id)!;
    const count = app.data.tasks.filter((t) => t.assigneeId === id).length;
    const ok = await confirm({ title: "Remove member", message: `Remove ${u.name}? ${count} task${count === 1 ? "" : "s"} will become unassigned.`, confirmLabel: "Remove", danger: true });
    if (!ok) return;
    const r = removeMember(app.data, id, app.me.id);
    if (r.error) toast({ message: r.error, tone: "danger" }); else app.update(() => r.data);
  }
  function setRole(id: string, role: Role) {
    const r = changeRole(app.data, id, role, app.me.id);
    if (r.error) toast({ message: r.error, tone: "danger" }); else app.update(() => r.data);
  }

  return (
    <>
      <PageHeader title="Team" description={`${app.data.users.length} members`} actions={canManage ? <Button onClick={() => setAdding(true)}>Add member</Button> : undefined} />
      {!canManage ? <p className="mb-4 text-[13px] text-muted">Only owners and admins can manage members.</p> : null}
      {app.data.users.length === 0 ? <EmptyState title="No members" /> : (
        <Table>
          <thead><tr><Th>Member</Th><Th>Role</Th><Th>Open tasks</Th><Th>Projects</Th>{canManage ? <Th><span className="sr-only">Actions</span></Th> : null}</tr></thead>
          <tbody>
            {app.data.users.map((u) => {
              const open = app.data.tasks.filter((t) => t.assigneeId === u.id && t.status !== "done").length;
              const projects = app.data.projects.filter((p) => p.memberIds.includes(u.id));
              return (
                <tr key={u.id}>
                  <Td><div className="flex items-center gap-2"><Avatar name={u.name} color={u.color} /><div><p className="font-medium">{u.name}{u.id === app.me.id ? <Badge className="ml-2" tone="primary">You</Badge> : null}</p><p className="text-xs text-muted">{u.email}</p></div></div></Td>
                  <Td>{canManage ? <Select aria-label={`Role for ${u.name}`} value={u.role} onChange={(e) => setRole(u.id, e.target.value as Role)} className="w-32"><option value="owner">Owner</option><option value="admin">Admin</option><option value="member">Member</option></Select> : <Badge>{u.role}</Badge>}</Td>
                  <Td>{open}</Td>
                  <Td>{projects.length ? projects.map((p) => p.name).join(", ") : <span className="text-muted">None</span>}</Td>
                  {canManage ? <Td><Button size="sm" variant="ghost" disabled={u.id === app.me.id} title={u.id === app.me.id ? "You can't remove yourself" : undefined} onClick={() => remove(u.id)} aria-label={`Remove ${u.name}`}>Remove</Button></Td> : null}
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
      <Card className="mt-4 p-5 text-[13px] text-muted">There is always at least one owner, and you can&apos;t remove yourself.</Card>
      {adding ? <AddMember onClose={() => setAdding(false)} /> : null}
    </>
  );
}

function AddMember({ onClose }: { onClose: () => void }) {
  const app = useApp();
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("member");
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  function submit(e: FormEvent) {
    e.preventDefault();
    const errs = validateMember({ name, email }, app.data.users);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const color = LABEL_COLORS[app.data.users.length % LABEL_COLORS.length]!;
    app.act((d, a) => addMember(d, { name, email, role, color }, a));
    toast({ message: `${name.trim()} added to the team`, tone: "success" });
    onClose();
  }
  return (
    <Modal open onClose={onClose} title="Add member" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="member-form">Add member</Button></>}>
      <form id="member-form" onSubmit={submit} noValidate className="grid gap-4">
        <Field label="Name" error={errors.name}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} autoFocus />}</Field>
        <Field label="Email" error={errors.email}>{(p) => <Input {...p} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
        <Field label="Role">{(p) => <Select {...p} value={role} onChange={(e) => setRole(e.target.value as Role)}><option value="member">Member</option><option value="admin">Admin</option><option value="owner">Owner</option></Select>}</Field>
      </form>
    </Modal>
  );
}
