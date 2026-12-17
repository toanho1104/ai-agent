"use client";
import { useState } from "react";
import { Avatar, Badge, Button, ConfirmDialog, EmptyState, Field, Input, Modal, PageHeader, Select, Table, Td, Th, useToast } from "@/components/ui";
import { addMember, removeMember, setRole } from "@/lib/admin";
import { useAppData, useUpdate } from "@/lib/store";
import { validateMemberInput } from "@/lib/validate";
import type { Role, User } from "@/lib/types";

const ROLES: Role[] = ["owner", "admin", "member"];
const tone = { owner: "primary", admin: "info", member: "neutral" } as const;

function AddMemberModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const data = useAppData()!;
  const update = useUpdate();
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRoleState] = useState<Role>("member");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const { errors } = validateMemberInput(data, { name, email, role });
    setErrors(errors);
    if (Object.keys(errors).length) return;
    update((d) => addMember(d, { name, email, role }).data);
    toast({ message: `${name.trim()} added`, tone: "success" });
    setName(""); setEmail(""); setRoleState("member");
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title="Add member" footer={<>
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button type="submit" form="add-member-form">Add member</Button>
    </>}>
      <form id="add-member-form" onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label="Name" error={errors.name}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <Field label="Email" error={errors.email}>{(p) => <Input {...p} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
        <Field label="Role" error={errors.role}>{(p) => (
          <Select {...p} value={role} onChange={(e) => setRoleState(e.target.value as Role)}>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</Select>
        )}</Field>
      </form>
    </Modal>
  );
}

export function TeamView() {
  const data = useAppData()!;
  const update = useUpdate();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<User | null>(null);
  const me = data.users.find((u) => u.id === data.settings.currentUserId) ?? data.users[0]!;
  const canManage = me.role !== "member";
  const ownerCount = data.users.filter((u) => u.role === "owner").length;

  return (
    <>
      <PageHeader
        title="Team"
        description={canManage ? "There is always at least one owner." : "Only owners and admins can manage the team."}
        actions={canManage ? <Button onClick={() => setAdding(true)}>Add member</Button> : undefined}
      />
      {data.users.length === 0 ? <EmptyState title="No members" /> : (
        <Table>
          <thead><tr><Th>Member</Th><Th>Email</Th><Th>Role</Th><Th>Open tasks</Th><Th>Projects</Th>{canManage && <Th>Actions</Th>}</tr></thead>
          <tbody>{data.users.map((u) => {
            const open = data.tasks.filter((t) => t.assigneeId === u.id && t.status !== "done").length;
            const projects = data.projects.filter((p) => p.memberIds.includes(u.id)).map((p) => p.name);
            const lastOwner = u.role === "owner" && ownerCount < 2;
            const isMe = u.id === me.id;
            return (
              <tr key={u.id}>
                <Td><span className="inline-flex items-center gap-2"><Avatar name={u.name} color={u.color} size={28} />{u.name}{isMe ? <span className="text-xs text-muted">(you)</span> : null}</span></Td>
                <Td>{u.email}</Td>
                <Td>
                  {canManage ? (
                    <Select aria-label={`Role for ${u.name}`} className="w-28" value={u.role} disabled={lastOwner}
                      onChange={(e) => update((d) => setRole(d, u.id, e.target.value as Role))}>
                      {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </Select>
                  ) : <Badge tone={tone[u.role]}>{u.role}</Badge>}
                  {canManage && lastOwner ? <p className="mt-1 text-xs text-muted">Last owner</p> : null}
                </Td>
                <Td>{open}</Td>
                <Td>{projects.length ? projects.join(", ") : <span className="text-muted">None</span>}</Td>
                {canManage && (
                  <Td>
                    {isMe ? <span className="text-xs text-muted">You cannot remove yourself</span>
                      : lastOwner ? <span className="text-xs text-muted">The last owner cannot be removed</span>
                      : <Button variant="danger" onClick={() => setRemoving(u)}>Remove</Button>}
                  </Td>
                )}
              </tr>
            );
          })}</tbody>
        </Table>
      )}
      <AddMemberModal open={adding} onClose={() => setAdding(false)} />
      <ConfirmDialog
        open={!!removing}
        danger
        title="Remove member"
        message={`Remove ${removing?.name} from the team? Their tasks will be unassigned.`}
        confirmLabel="Remove"
        onCancel={() => setRemoving(null)}
        onConfirm={() => { if (removing) { update((d) => removeMember(d, removing.id)); toast({ message: `${removing.name} removed`, tone: "success" }); } setRemoving(null); }}
      />
    </>
  );
}
