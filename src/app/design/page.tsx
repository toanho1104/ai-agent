"use client";
import { useState } from "react";
import { Avatar, Badge, Button, Card, CardHeader, Checkbox, EmptyState, Field, Input, Kbd, Modal, PageHeader, ProgressBar, Select, Switch, Table, Tabs, Td, Textarea, Th, ToastProvider, useToast } from "@/components/ui";

function Gallery() {
  const [open, setOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [tab, setTab] = useState<"a" | "b">("a");
  const [on, setOn] = useState(true);
  const toast = useToast();
  return (
    <main className="mx-auto max-w-4xl space-y-6 p-8">
      <PageHeader title="UI kit" description="Reference for every screen. Reuse these components." actions={<Button onClick={() => setOpen(true)}>Open modal</Button>} />
      <Card>
        <CardHeader title="Buttons" />
        <div className="flex flex-wrap gap-2 p-5">
          <Button>Primary</Button><Button variant="secondary">Secondary</Button><Button variant="ghost">Ghost</Button>
          <Button variant="danger">Delete</Button><Button size="sm">Small</Button><Button loading>Saving</Button>
          <Button variant="secondary" onClick={() => toast({ message: "Task deleted", action: { label: "Undo", onClick: () => {} } })}>Toast</Button>
          <Button variant="secondary" onClick={() => setDrawer(true)}>Drawer</Button>
        </div>
      </Card>
      <Card>
        <CardHeader title="Form" description="Field wires label, hint and error." />
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="Title" hint="Required">{(p) => <Input {...p} placeholder="Task title" />}</Field>
          <Field label="Priority">{(p) => <Select {...p}><option>Medium</option><option>High</option></Select>}</Field>
          <Field label="Key" error="Use 2–5 uppercase letters">{(p) => <Input {...p} defaultValue="web1" />}</Field>
          <Field label="Description">{(p) => <Textarea {...p} />}</Field>
          <Checkbox label="Done" defaultChecked /><Switch checked={on} onChange={setOn} label="Notifications" />
        </div>
      </Card>
      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap gap-2"><Badge>neutral</Badge><Badge tone="primary">primary</Badge><Badge tone="success">done</Badge><Badge tone="warning">due soon</Badge><Badge tone="danger">overdue</Badge><Badge tone="info">review</Badge></div>
        <div className="flex items-center gap-2"><Avatar name="Linh Tran" color="#4f46e5" /><Avatar name="Minh Nguyen" color="#0ea5e9" /><Kbd>⌘K</Kbd></div>
        <ProgressBar value={62} label="Progress" />
        <Tabs label="Example" tabs={[{ id: "a", label: "Board" }, { id: "b", label: "List" }]} value={tab} onChange={setTab} />
      </Card>
      <Table><thead><tr><Th>Task</Th><Th>Status</Th></tr></thead><tbody><tr><Td>WEB-1 Hero section copy</Td><Td><Badge tone="info">Review</Badge></Td></tr></tbody></Table>
      <EmptyState title="No tasks match" description="Try clearing a filter." action={<Button variant="secondary">Clear filters</Button>} />
      <Modal open={open} onClose={() => setOpen(false)} title="New task" footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button>Create</Button></>}>
        <Field label="Title">{(p) => <Input {...p} />}</Field>
      </Modal>
      <Modal side="right" open={drawer} onClose={() => setDrawer(false)} title="WEB-3 Fix navbar overflow"><p className="text-muted">Drawer body</p></Modal>
    </main>
  );
}

export default function DesignPage() {
  return <ToastProvider><Gallery /></ToastProvider>;
}
