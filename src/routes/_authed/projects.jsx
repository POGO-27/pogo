const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { FolderKanban, CalendarDays, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/common/PageHeader";
import AddButton from "@/components/common/AddButton";
import RecordDialog from "@/components/common/RecordDialog";
import EmptyState from "@/components/common/EmptyState";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import useCollection from "@/hooks/useCollection";
import { fmtDate, daysUntil } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Check, Plus, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authed/projects")({
  head: () => ({ meta: [{ title: "Projects · Pogo" }] }),
  component: ProjectsPage,
});

const FIELDS = [
  { name: "name", label: "Project name", type: "text", required: true, span: 2, placeholder: "Kitchen refresh" },
  { name: "description", label: "Description", type: "textarea" },
  { name: "deadline", label: "Deadline", type: "date" },
  { name: "category", label: "Category", type: "text", placeholder: "Home, work, creative…" },
  {
    name: "color",
    label: "Colour",
    type: "select",
    options: [
      { value: "sky", label: "Powder blue" },
      { value: "sage", label: "Sage" },
      { value: "sand", label: "Sand" },
      { value: "lilac", label: "Lilac" },
    ],
  },
  { name: "status", label: "Status", type: "select", options: [
    { value: "active", label: "Active" },
    { value: "completed", label: "Completed" },
    { value: "archived", label: "Archived" },
  ] },
  { name: "pinned", label: "Pin to top", type: "checkbox" },
];

const COLUMNS = [
  { key: "active", label: "Active" },
  { key: "completed", label: "Completed" },
  { key: "archived", label: "Archived" },
];

function ProjectsPage() {
  const [view, setView] = useState("board");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [activeProject, setActiveProject] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [newTask, setNewTask] = useState("");

  const { items: projects, loading, create, update, remove, reload } = useCollection("Project", {}, { sort: "-created_date", limit: 200 });
  const { items: tasks, reload: reloadTasks } = useCollection("Task", { status: { $ne: "archived" } }, { limit: 500 });

  const withStats = useMemo(
    () =>
      projects.map((p) => {
        const own = tasks.filter((t) => t.project_id === p.id);
        const done = own.filter((t) => t.status === "done").length;
        return { ...p, total: own.length, done, progress: own.length ? Math.round((done / own.length) * 100) : 0 };
      }),
    [projects, tasks],
  );

  const submit = async (values) => {
    if (editing) {
      await update(editing.id, values);
      toast.success("Project updated");
    } else {
      await create(values);
      toast.success("Project created");
    }
  };

  const projectTasks = activeProject ? tasks.filter((t) => t.project_id === activeProject.id) : [];

  const addTask = async () => {
    if (!newTask.trim() || !activeProject) return;
    await import("@/api/base44Client").then(({ base44 }) =>
      db.entities.Task.create({ title: newTask.trim(), project_id: activeProject.id, status: "todo" }),
    );
    setNewTask("");
    reloadTasks();
  };

  return (
    <div className="mx-auto w-full max-w-6xl">
      <PageHeader
        eyebrow="Plan"
        title="Projects"
        description="Bigger pieces of life, grouped so nothing slips through the cracks."
        action={<AddButton onClick={() => { setEditing(null); setOpen(true); }} label="New project" />}
      />

      <div className="mb-4 flex gap-1.5">
        {[
          { key: "board", label: "Board" },
          { key: "list", label: "List" },
          { key: "table", label: "Table" },
        ].map((v) => (
          <button
            key={v.key}
            onClick={() => setView(v.key)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-[12.5px] transition",
              view === v.key ? "bg-[hsl(var(--primary))] text-primary-foreground" : "bg-card text-muted-foreground",
            )}
          >
            {v.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-3xl bg-muted" />
      ) : withStats.length === 0 ? (
        <div className="surface rounded-3xl">
          <EmptyState
            title="No projects yet"
            description="Group related tasks into a project, like a trip, a move or a work launch."
            action={<AddButton onClick={() => setOpen(true)} label="Create a project" />}
          />
        </div>
      ) : view === "board" ? (
        <div className="grid gap-4 md:grid-cols-3">
          {COLUMNS.map((col) => (
            <div key={col.key} className="rounded-3xl bg-card/60 p-3">
              <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {col.label} · {withStats.filter((p) => (p.status || "active") === col.key).length}
              </p>
              <div className="space-y-2">
                {withStats
                  .filter((p) => (p.status || "active") === col.key)
                  .map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setActiveProject(p)}
                      className="lift w-full rounded-2xl border border-border/70 bg-card p-3.5 text-left hover:shadow-md"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[13.5px] font-medium leading-snug">{p.name}</p>
                        <FolderKanban className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--sky-muted))]" />
                      </div>
                      {p.deadline ? (
                        <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          <CalendarDays className="h-3 w-3" /> {fmtDate(p.deadline)}
                        </p>
                      ) : null}
                      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-[hsl(var(--sky-muted))]" style={{ width: `${p.progress}%` }} />
                      </div>
                      <p className="mt-1.5 text-[11px] text-muted-foreground">
                        {p.done}/{p.total} tasks · {p.progress}%
                      </p>
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </div>
      ) : view === "list" ? (
        <div className="surface divide-y divide-border/60 rounded-3xl">
          {withStats.map((p) => (
            <button key={p.id} onClick={() => setActiveProject(p)} className="flex w-full items-center gap-3 p-4 text-left hover:bg-muted/40">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-medium">{p.name}</p>
                <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                  {p.category || "No category"} {p.deadline ? `· due ${fmtDate(p.deadline)}` : ""}
                </p>
              </div>
              <span className="text-[11.5px] text-muted-foreground">{p.progress}%</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="surface overflow-x-auto rounded-3xl">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="border-b border-border/70 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                <th className="p-3 font-medium">Project</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium">Tasks</th>
                <th className="p-3 font-medium">Deadline</th>
                <th className="p-3 font-medium">Progress</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {withStats.map((p) => (
                <tr key={p.id} className="border-b border-border/50 text-[12.5px]">
                  <td className="p-3 font-medium">{p.name}</td>
                  <td className="p-3 capitalize text-muted-foreground">{p.status || "active"}</td>
                  <td className="p-3 text-muted-foreground">{p.done}/{p.total}</td>
                  <td className="p-3 text-muted-foreground">
                    {p.deadline ? `${fmtDate(p.deadline)}${daysUntil(p.deadline) < 0 ? " · past" : ""}` : "—"}
                  </td>
                  <td className="p-3">{p.progress}%</td>
                  <td className="p-3 text-right">
                    <button
                      onClick={() => { setEditing(p); setOpen(true); }}
                      className="text-muted-foreground hover:text-foreground"
                      aria-label={`Edit ${p.name}`}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <RecordDialog
        open={open}
        onOpenChange={(o) => { setOpen(o); if (!o) setEditing(null); }}
        title={editing ? "Edit project" : "New project"}
        fields={FIELDS}
        record={editing}
        onSubmit={submit}
        submitLabel={editing ? "Save changes" : "Create project"}
      />

      <Sheet open={!!activeProject} onOpenChange={(o) => !o && setActiveProject(null)}>
        <SheetContent className="w-full overflow-y-auto p-0 sm:max-w-md">
          <SheetTitle className="sr-only">Project</SheetTitle>
          {activeProject ? (
            <div className="p-5">
              <h2 className="font-heading text-[20px]">{activeProject.name}</h2>
              {activeProject.description ? (
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">{activeProject.description}</p>
              ) : null}
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-[hsl(var(--sky-muted))]" style={{ width: `${activeProject.progress}%` }} />
              </div>
              <p className="mt-1.5 text-[11.5px] text-muted-foreground">
                {activeProject.done}/{activeProject.total} tasks · {activeProject.progress}% complete
              </p>

              <div className="mt-5">
                <p className="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Project tasks</p>
                <ul className="space-y-1.5">
                  {projectTasks.map((t) => (
                    <li key={t.id} className="flex items-center gap-2">
                      <button
                        onClick={async () => {
                          const { base44 } = await import("@/api/base44Client");
                          await db.entities.Task.update(t.id, { status: t.status === "done" ? "todo" : "done" });
                          reloadTasks();
                        }}
                        className={cn(
                          "flex h-4 w-4 items-center justify-center rounded-full border",
                          t.status === "done" ? "border-[hsl(var(--sky-muted))] bg-[hsl(var(--sky-muted))] text-white" : "border-border",
                        )}
                        aria-label="Toggle task"
                      >
                        {t.status === "done" ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
                      </button>
                      <span className={cn("flex-1 text-[12.5px]", t.status === "done" && "strike-through text-muted-foreground")}>{t.title}</span>
                      <button
                        onClick={async () => {
                          const { base44 } = await import("@/api/base44Client");
                          await db.entities.Task.delete(t.id);
                          reloadTasks();
                        }}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="Delete task"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex gap-2">
                  <Input
                    value={newTask}
                    onChange={(e) => setNewTask(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addTask()}
                    placeholder="Add a task to this project"
                    className="rounded-full text-[12.5px]"
                  />
                  <Button size="icon" className="shrink-0 rounded-full" onClick={addTask} aria-label="Add task">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-2 border-t border-border/70 pt-4">
                <Button variant="outline" size="sm" className="rounded-full" onClick={() => { setEditing(activeProject); setOpen(true); }}>
                  Edit project
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={async () => {
                    await update(activeProject.id, { status: "completed" });
                    toast.success("Project completed");
                    setActiveProject(null);
                  }}
                >
                  Mark complete
                </Button>
                <Button variant="ghost" size="sm" className="rounded-full text-destructive" onClick={() => setConfirm(activeProject)}>
                  Delete
                </Button>
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Delete this project?"
        description="The project is removed. Its tasks stay in your task list."
        onConfirm={async () => {
          await remove(confirm.id);
          setActiveProject(null);
          setConfirm(null);
          reload();
          toast.success("Project deleted");
        }}
      />
    </div>
  );
}