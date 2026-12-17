"use client";
import { useState, type FormEvent } from "react";
import { Avatar, Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Table, Td, Th } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import { useUi } from "@/components/app/ui-context";
import { canChangeRole, canRemoveUser, validateUser } from "@/lib/validation";
import { LABEL_COLORS, type Role } from "@/lib/types";
import { useToast } from "@/components/ui";

const ROLES: Role[] = ["owner", "admin", "member"];

function AddMember({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, actions } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("member");
  const [errors, setErrors] = useState<ReturnType<typeof validateUser>>({});
  const close = () => { setName(""); setEmail(""); setRole("member"); setErrors({}); onClose(); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs = validateUser({ name, email }, data.users);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    actions.addUser({ name, email, role, color: LABEL_COLORS[data.users.length % LABEL_COLORS.length]! });
    close();
  };
  return (
    <Modal open={open} onClose={close} title="Add member" footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button type="submit" form="member-form">Add member</Button></>}>
      <form id="member-form" onSubmit={submit} noValidate className="space-y-4">
        <Field label="Name" error={errors.name}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <Field label="Email" error={errors.email}>{(p) => <Input {...p} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
        <Field label="Role">{(p) => <Select {...p} value={role} onChange={(e) => setRole(e.target.value as Role)}>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</Select>}</Field>
      </form>
    </Modal>
  );
}

export default function TeamPage() {
  const { data, me, actions } = useApp();
  const { confirm } = useUi();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const canManage = me.role === "owner" || me.role === "admin";

  const remove = async (id: string) => {
    const u = data.users.find((x) => x.id === id)!;
    const reason = canRemoveUser(data, id, me.id);
    if (reason) { toast({ message: reason, tone: "danger" }); return; }
    const n = data.tasks.filter((t) => t.assigneeId === id).length;
    if (await confirm({ title: "Remove member", message: `Remove ${u.name}? ${n} task${n === 1 ? "" : "s"} will be unassigned.`, confirmLabel: "Remove" })) actions.removeUser(id);
  };
  const setRole = (id: string, role: Role) => {
    const reason = canChangeRole(data, id, role);
    if (reason) { toast({ message: reason, tone: "danger" }); return; }
    actions.changeRole(id, role);
  };

  return (
    <>
      <PageHeader title="Team" description={`${data.users.length} members`} actions={canManage ? <Button onClick={() => setAdding(true)}>Add member</Button> : undefined} />
      {!canManage ? <p className="mb-4 text-[13px] text-muted">Only owners and admins can manage members.</p> : null}
      {data.users.length === 0 ? <EmptyState title="No members" /> : (
        <Card className="border-0 shadow-none">
          <Table>
            <thead><tr><Th>Member</Th><Th>Role</Th><Th>Open tasks</Th><Th>Projects</Th>{canManage ? <Th><span className="sr-only">Actions</span></Th> : null}</tr></thead>
            <tbody>
              {data.users.map((u) => {
                const open = data.tasks.filter((t) => t.assigneeId === u.id && t.status !== "done").length;
                const projects = data.projects.filter((p) => p.memberIds.includes(u.id));
                return (
                  <tr key={u.id}>
                    <Td><span className="flex items-center gap-3"><Avatar name={u.name} color={u.color} /><span><span className="block font-medium">{u.name}{u.id === me.id ? <Badge className="ml-2" tone="primary">You</Badge> : null}</span><span className="text-xs text-muted">{u.email}</span></span></span></Td>
                    <Td>
                      {canManage ? (
                        <Select aria-label={`Role for ${u.name}`} className="w-28" value={u.role} onChange={(e) => setRole(u.id, e.target.value as Role)}>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</Select>
                      ) : <Badge>{u.role}</Badge>}
                    </Td>
                    <Td>{open}</Td>
                    <Td><span className="flex flex-wrap gap-1">{projects.length ? projects.map((p) => <Badge key={p.id}>{p.key}</Badge>) : <span className="text-muted">None</span>}</span></Td>
                    {canManage ? <Td><Button size="sm" variant="ghost" disabled={u.id === me.id} onClick={() => remove(u.id)} aria-label={`Remove ${u.name}`}>Remove</Button></Td> : null}
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Card>
      )}
      <AddMember open={adding} onClose={() => setAdding(false)} />
    </>
  );
}
