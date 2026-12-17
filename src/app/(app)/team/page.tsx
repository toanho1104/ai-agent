"use client";
import { useState } from "react";
import { Avatar, Badge, Button, Field, Input, Modal, PageHeader, Select, Table, Td, Th, useToast } from "@/components/ui";
import { useUi } from "@/components/app/UiProvider";
import { addMember, changeRole, countAssigned, removeMember } from "@/lib/actions";
import { canManageTeam } from "@/lib/selectors";
import { act, useDB, useMe } from "@/lib/store";
import type { Role } from "@/lib/types";
import { removeMemberError, roleChangeError, validateMemberInput, type Errors } from "@/lib/validation";

const ROLES: Role[] = ["owner", "admin", "member"];

function AddMemberForm({ onDone }: { onDone: () => void }) {
  const d = useDB();
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("member");
  const [errors, setErrors] = useState<Errors>({});
  const me = useMe();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateMemberInput({ name, email }, d.users);
    if (role === "owner" && me.role !== "owner") errs.role = "Only an owner can add owners.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    act((x, actor) => addMember(x, { name, email, role }, actor));
    toast({ message: `${name.trim()} added to the team`, tone: "success" });
    onDone();
  };
  return (
    <form id="member-form" onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field label="Name" error={errors.name}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} data-autofocus />}</Field>
      <Field label="Email" error={errors.email}>{(p) => <Input {...p} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
      <Field label="Role" error={errors.role}>{(p) => <Select {...p} value={role} onChange={(e) => setRole(e.target.value as Role)}>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</Select>}</Field>
    </form>
  );
}

export default function TeamPage() {
  const d = useDB();
  const me = useMe();
  const ui = useUi();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const manage = canManageTeam(me);

  const remove = async (id: string, name: string) => {
    const n = countAssigned(d, id);
    const ok = await ui.confirm({ title: "Remove member", message: `Remove ${name} from the team? ${n} assigned task${n === 1 ? "" : "s"} will be unassigned.`, confirmLabel: "Remove" });
    if (!ok) return;
    act((x, actor) => removeMember(x, id, actor));
    toast({ message: `${name} removed`, tone: "success" });
  };
  const setRole = (id: string, role: Role) => {
    const err = roleChangeError(d, me.id, id, role);
    if (err) { toast({ message: err, tone: "danger" }); return; }
    act((x, actor) => changeRole(x, id, role, actor));
  };

  return (
    <>
      <PageHeader title="Team" description={`${d.users.length} members`} actions={manage ? <Button onClick={() => setAdding(true)}>Add member</Button> : undefined} />
      <Table>
        <thead><tr><Th>Member</Th><Th>Role</Th><Th>Open tasks</Th><Th>Projects</Th>{manage ? <Th><span className="sr-only">Actions</span></Th> : null}</tr></thead>
        <tbody>
          {d.users.map((u) => {
            const open = d.tasks.filter((t) => t.assigneeId === u.id && t.status !== "done").length;
            const projects = d.projects.filter((p) => p.memberIds.includes(u.id));
            const removeErr = removeMemberError(d, me.id, u.id);
            return (
              <tr key={u.id}>
                <Td>
                  <div className="flex items-center gap-3">
                    <Avatar name={u.name} color={u.color} size={32} />
                    <div><p className="font-medium">{u.name}{u.id === me.id ? <Badge tone="primary" className="ml-2">You</Badge> : null}</p><p className="text-[13px] text-muted">{u.email}</p></div>
                  </div>
                </Td>
                <Td>
                  {manage ? (
                    <Select aria-label={`Role for ${u.name}`} className="w-28!" value={u.role} onChange={(e) => setRole(u.id, e.target.value as Role)}>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</Select>
                  ) : <Badge>{u.role}</Badge>}
                </Td>
                <Td>{open}</Td>
                <Td><div className="flex flex-wrap gap-1">{projects.length ? projects.map((p) => <Badge key={p.id}>{p.key}</Badge>) : <span className="text-muted">None</span>}</div></Td>
                {manage ? <Td className="text-right"><Button size="sm" variant="ghost" disabled={!!removeErr} title={removeErr ?? undefined} aria-label={`Remove ${u.name}`} onClick={() => remove(u.id, u.name)}>Remove</Button></Td> : null}
              </tr>
            );
          })}
        </tbody>
      </Table>
      {!manage ? <p className="mt-3 text-[13px] text-muted">Only owners and admins can manage members.</p> : null}
      <Modal open={adding} onClose={() => setAdding(false)} title="Add member" footer={<><Button variant="secondary" onClick={() => setAdding(false)}>Cancel</Button><Button type="submit" form="member-form">Add member</Button></>}>
        {adding ? <AddMemberForm onDone={() => setAdding(false)} /> : null}
      </Modal>
    </>
  );
}
