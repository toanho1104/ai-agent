"use client";
import { useState } from "react";
import { Avatar, Badge, Button, Field, Input, Modal, PageHeader, Select, Table, Td, Th, useToast } from "@/components/ui";
import * as M from "@/lib/mutations";
import type { Role } from "@/lib/types";
import { useDB, useUI } from "@/components/app/context";

export default function TeamPage() {
  const { data, me, run } = useDB();
  const ui = useUI();
  const toast = useToast();
  const canManage = me.role === "owner" || me.role === "admin";
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", email: "", role: "member" as Role });
  const [errs, setErrs] = useState<{ name?: string; email?: string }>({});

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const er = M.validateMember(data, f);
    setErrs(er);
    if (Object.keys(er).length) return;
    run((d, c) => M.addMember(d, f, c));
    toast({ message: `${f.name.trim()} added`, tone: "success" });
    setF({ name: "", email: "", role: "member" }); setOpen(false);
  };
  const remove = async (id: string) => {
    const u = data.users.find((x) => x.id === id)!;
    const n = M.assignedCount(data, id);
    if (await ui.confirm({ title: "Remove member", message: `Remove ${u.name}? ${n} assigned task${n === 1 ? "" : "s"} will be unassigned.`, confirmLabel: "Remove", danger: true })) {
      let ok = true;
      run((d, c) => { const r = M.removeMember(d, id, c); ok = r !== null; return r ?? d; });
      toast(ok ? { message: `${u.name} removed`, tone: "success" } : { message: "That member can't be removed", tone: "danger" });
    }
  };
  const role = (id: string, r: Role) => {
    let ok = true;
    run((d, c) => { const x = M.changeRole(d, id, r, c); ok = x !== null; return x ?? d; });
    if (!ok) toast({ message: "There must always be at least one owner", tone: "danger" });
  };

  return (
    <>
      <PageHeader title="Team" description={`${data.users.length} members`} actions={canManage ? <Button onClick={() => setOpen(true)}>Add member</Button> : undefined} />
      {!canManage ? <p className="mb-3 text-[13px] text-muted">Only owners and admins can manage members.</p> : null}
      <Table aria-label="Team members">
        <thead><tr><Th>Member</Th><Th>Role</Th><Th>Open tasks</Th><Th>Projects</Th>{canManage ? <Th><span className="sr-only">Actions</span></Th> : null}</tr></thead>
        <tbody>
          {data.users.map((u) => {
            const projects = data.projects.filter((p) => p.memberIds.includes(u.id));
            return (
              <tr key={u.id}>
                <Td><div className="flex items-center gap-2"><Avatar name={u.name} color={u.color} /><div><div className="font-medium">{u.name}{u.id === me.id ? <Badge className="ml-2" tone="primary">You</Badge> : null}</div><div className="text-xs text-muted">{u.email}</div></div></div></Td>
                <Td>{canManage ? <Select aria-label={`Role of ${u.name}`} value={u.role} onChange={(e) => role(u.id, e.target.value as Role)} className="w-28"><option value="owner">Owner</option><option value="admin">Admin</option><option value="member">Member</option></Select> : <Badge className="capitalize">{u.role}</Badge>}</Td>
                <Td>{data.tasks.filter((t) => t.assigneeId === u.id && t.status !== "done").length}</Td>
                <Td><div className="flex flex-wrap gap-1">{projects.length ? projects.map((p) => <Badge key={p.id}>{p.key}</Badge>) : <span className="text-muted">None</span>}</div></Td>
                {canManage ? <Td><Button size="sm" variant="ghost" disabled={u.id === me.id} title={u.id === me.id ? "You can't remove yourself" : undefined} aria-label={`Remove ${u.name}`} onClick={() => remove(u.id)}>Remove</Button></Td> : null}
              </tr>
            );
          })}
        </tbody>
      </Table>
      <Modal open={open} onClose={() => setOpen(false)} title="Add member" footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" form="member-form">Add member</Button></>}>
        <form id="member-form" onSubmit={add} noValidate className="grid gap-4">
          <Field label="Name" error={errs.name}>{(p) => <Input {...p} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}</Field>
          <Field label="Email" error={errs.email}>{(p) => <Input {...p} type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />}</Field>
          <Field label="Role">{(p) => <Select {...p} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })}><option value="member">Member</option><option value="admin">Admin</option><option value="owner">Owner</option></Select>}</Field>
        </form>
      </Modal>
    </>
  );
}
