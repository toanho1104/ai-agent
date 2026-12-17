"use client";
import { useState } from "react";
import { useApp } from "@/components/app/context";
import { Avatar, Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Table, Td, Th } from "@/components/ui";
import * as A from "@/lib/actions";
import type { Role } from "@/lib/types";

export default function Team() {
  const { data, me, run, confirm, toast } = useApp();
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ name: "", email: "", role: "member" as Role });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const canManage = me.role === "owner" || me.role === "admin";
  const owners = A.ownerCount(data);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = A.validateMember(data, f);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    run((d, c) => A.addMember(d, f, c));
    toast({ message: `Added ${f.name.trim()}`, tone: "success" });
    setF({ name: "", email: "", role: "member" });
    setAdding(false);
  };
  const remove = async (id: string) => {
    const u = data.users.find((x) => x.id === id)!;
    const n = data.tasks.filter((t) => t.assigneeId === id && t.status !== "done").length;
    if (await confirm({ title: "Remove member", message: `Remove ${u.name}? Their ${data.tasks.filter((t) => t.assigneeId === id).length} assigned tasks (${n} open) will become unassigned.`, confirmLabel: "Remove" })) run((d, c) => A.removeMember(d, id, c));
  };
  return (
    <>
      <PageHeader title="Team" description={`${data.users.length} members`} actions={canManage ? <Button onClick={() => setAdding(true)}>Add member</Button> : undefined} />
      {data.users.length === 0 ? <EmptyState title="No members" /> : (
        <Card className="border-0 shadow-none">
          <Table>
            <thead><tr><Th>Member</Th><Th>Role</Th><Th>Open tasks</Th><Th>Projects</Th>{canManage ? <Th><span className="sr-only">Actions</span></Th> : null}</tr></thead>
            <tbody>
              {data.users.map((u) => (
                <tr key={u.id}>
                  <Td><div className="flex items-center gap-3"><Avatar name={u.name} color={u.color} /><div><p className="font-medium">{u.name}{u.id === me.id ? <Badge className="ml-2" tone="primary">You</Badge> : null}</p><p className="text-[13px] text-muted">{u.email}</p></div></div></Td>
                  <Td>
                    {canManage ? (
                      <Select aria-label={`Role of ${u.name}`} className="h-8 w-28" value={u.role} disabled={u.role === "owner" && owners <= 1} onChange={(e) => run((d, c) => A.setRole(d, u.id, e.target.value as Role, c))}>
                        <option value="owner">Owner</option><option value="admin">Admin</option><option value="member">Member</option>
                      </Select>
                    ) : <span className="capitalize">{u.role}</span>}
                  </Td>
                  <Td>{data.tasks.filter((t) => t.assigneeId === u.id && t.status !== "done").length}</Td>
                  <Td className="text-[13px] text-muted">{data.projects.filter((p) => p.memberIds.includes(u.id)).map((p) => p.name).join(", ") || "—"}</Td>
                  {canManage ? <Td><Button variant="danger" size="sm" disabled={u.id === me.id || (u.role === "owner" && owners <= 1)} aria-label={`Remove ${u.name}`} onClick={() => remove(u.id)}>Remove</Button></Td> : null}
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}
      <Modal open={adding} onClose={() => setAdding(false)} title="Add member" footer={<><Button variant="secondary" onClick={() => setAdding(false)}>Cancel</Button><Button type="submit" form="member-form">Add member</Button></>}>
        {adding ? (
          <form id="member-form" onSubmit={submit} noValidate className="flex flex-col gap-3">
            <Field label="Name" error={errors.name}>{(p) => <Input {...p} autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}</Field>
            <Field label="Email" error={errors.email}>{(p) => <Input {...p} type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />}</Field>
            <Field label="Role">{(p) => <Select {...p} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })}><option value="member">Member</option><option value="admin">Admin</option><option value="owner">Owner</option></Select>}</Field>
          </form>
        ) : null}
      </Modal>
    </>
  );
}
