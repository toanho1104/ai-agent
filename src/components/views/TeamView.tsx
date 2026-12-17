"use client";
import { useRef, useState, type FormEvent } from "react";
import { Avatar, Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, type Tone } from "@/components/ui";
import { useUI } from "@/components/ui-state";
import { canManageMembers } from "@/lib/mutations";
import type { Role, User } from "@/lib/types";
import { validateMember, type Errors } from "@/lib/validate";
import { useActions } from "@/store/actions";
import { useCurrentUser, useLoaded } from "@/store/hooks";

const ROLE_OPTIONS: Array<{ id: Role; label: string }> = [
  { id: "owner", label: "Owner" },
  { id: "admin", label: "Admin" },
  { id: "member", label: "Member" },
];
const ROLE_TONE: Record<Role, Tone> = { owner: "primary", admin: "info", member: "neutral" };
const roleLabel = (r: Role) => ROLE_OPTIONS.find((o) => o.id === r)!.label;

export function TeamView() {
  const d = useLoaded();
  const me = useCurrentUser();
  const actions = useActions();
  const ui = useUI();
  const [adding, setAdding] = useState(false);
  const manage = canManageMembers(me);
  const ownerCount = d.users.filter((u) => u.role === "owner").length;

  const openCount = (id: string) => d.tasks.filter((t) => t.assigneeId === id && t.status !== "done").length;
  const projectsOf = (id: string) => d.projects.filter((p) => p.memberIds.includes(id));

  const remove = async (u: User) => {
    const n = d.tasks.filter((t) => t.assigneeId === u.id).length;
    const ok = await ui.confirm({
      title: `Remove ${u.name}?`,
      message: `${u.name} will be removed from the team and from all projects. ${n} ${n === 1 ? "task" : "tasks"} (including completed) will be unassigned.`,
      confirmLabel: "Remove member",
      tone: "danger",
    });
    if (ok) actions.removeMember(u.id);
  };

  return (
    <div>
      <PageHeader
        title="Team"
        description={`${d.users.length} ${d.users.length === 1 ? "member" : "members"}`}
        actions={manage ? <Button onClick={() => setAdding(true)}>Add member</Button> : undefined}
      />
      {!manage ? <p className="mb-4 text-[13px] text-muted">Only owners and admins can add, change or remove members.</p> : null}
      {d.users.length === 0 ? (
        <EmptyState title="No team members" description="Add a member to get started." />
      ) : (
        <Card>
          <ul className="divide-y divide-border" aria-label="Team members">
            {d.users.map((u) => {
              const isMe = u.id === me.id;
              const lastOwner = u.role === "owner" && ownerCount <= 1;
              const projects = projectsOf(u.id);
              const n = openCount(u.id);
              return (
                <li key={u.id} className="flex flex-wrap items-center gap-4 px-4 py-3">
                  <Avatar name={u.name} color={u.color} size={36} />
                  <div className="min-w-0 flex-1 basis-48">
                    <div className="truncate text-sm font-medium">{u.name}{isMe ? <span className="ml-2 text-xs text-muted">(you)</span> : null}</div>
                    <div className="truncate text-[13px] text-muted">{u.email}</div>
                  </div>
                  <div className="basis-48 text-[13px] text-muted">
                    {projects.length > 0 ? projects.map((p) => p.name).join(", ") : "No projects"}
                  </div>
                  <div className="w-24 text-[13px]">{n} open {n === 1 ? "task" : "tasks"}</div>
                  {manage ? (
                    <div className="flex flex-col gap-1">
                      <Select
                        aria-label={`Role for ${u.name}`}
                        value={u.role}
                        disabled={lastOwner}
                        onChange={(e) => actions.setMemberRole(u.id, e.target.value as Role)}
                        className="h-8 w-28"
                      >
                        {ROLE_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                      </Select>
                      {lastOwner ? <span className="text-xs text-muted">Always one owner</span> : null}
                    </div>
                  ) : (
                    <Badge tone={ROLE_TONE[u.role]}>{roleLabel(u.role)}</Badge>
                  )}
                  {manage ? (
                    <Button
                      variant="danger"
                      size="sm"
                      aria-label={`Remove ${u.name}`}
                      disabled={isMe || lastOwner}
                      title={isMe ? "You can't remove yourself" : lastOwner ? "There must always be at least one owner" : undefined}
                      onClick={() => remove(u)}
                    >
                      Remove
                    </Button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      <Modal open={adding} onClose={() => setAdding(false)} title="Add member">
        {adding ? <AddMemberForm onClose={() => setAdding(false)} /> : null}
      </Modal>
    </div>
  );
}

function AddMemberForm({ onClose }: { onClose: () => void }) {
  const d = useLoaded();
  const actions = useActions();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("member");
  const [errors, setErrors] = useState<Errors>({});
  const formRef = useRef<HTMLFormElement>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const input = { name: name.trim(), email: email.trim(), role };
    const errs = validateMember(d, input);
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      const first = (["name", "email"] as const).find((k) => errs[k]);
      if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    if (actions.addMember(input)) onClose();
  };

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field label="Name" error={errors.name}>
        {(p) => <Input {...p} name="name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />}
      </Field>
      <Field label="Email" error={errors.email}>
        {(p) => <Input {...p} name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
      </Field>
      <Field label="Role" error={errors.role}>
        {(p) => (
          <Select {...p} name="role" value={role} onChange={(e) => setRole(e.target.value as Role)} className="h-9">
            {ROLE_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </Select>
        )}
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit">Add member</Button>
      </div>
    </form>
  );
}
