const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search, LayoutGrid, GripVertical } from "lucide-react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { toast } from "sonner";
import PageHeader from "@/components/common/PageHeader";
import AddButton from "@/components/common/AddButton";
import RecordDialog from "@/components/common/RecordDialog";
import EmptyState from "@/components/common/EmptyState";
import TaskRow from "@/components/tasks/TaskRow";
import TaskDetail from "@/components/tasks/TaskDetail";
import { taskFields } from "@/components/tasks/taskFields";
import useCollection from "@/hooks/useCollection";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { startOfDay, endOfDay, isSameDay } from "@/lib/dates";
import { toggleTaskComplete } from "@/lib/tasks";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/tasks")({
  validateSearch: (search) => ({ new: search.new }),
  head: () => ({ meta: [{ title: "Tasks · Pogo" }] }),
  component: TasksPage,
});

const VIEWS = [
  { key: "all", label: "All" },
  { key: "today", label: "Today" },
  { key: "upcoming", label: "Upcoming" },
  { key: "overdue", label: "Overdue" },
  { key: "completed", label: "Completed" },
  { key: "archived", label: "Archived" },
  { key: "templates", label: "Templates" },
];

function TasksPage() {
  const search = Route.useSearch();
  const [view, setView] = useState("all");
  const [term, setTerm] = useState("");
  const [priority, setPriority] = useState("all");
  const [sort, setSort] = useState("due_date");
  const [dialogOpen, setDialogOpen] = useState(!!search.new);
  const [editing, setEditing] = useState(null);
  const [active, setActive] = useState(null);

  const { items: tasks, loading, reload, create, update, remove } = useCollection("Task", {}, { sort: "-created_date", limit: 500 });
  const { items: projects } = useCollection("Project", { status: { $ne: "archived" } }, { limit: 100 });

  const visible = useMemo(() => {
    const today = startOfDay(new Date());
    const tomorrow = endOfDay(new Date());
    let list = tasks.filter((t) => {
      if (view === "templates") return t.is_template;
      if (t.is_template) return false;
      if (view === "archived") return t.status === "archived";
      if (t.status === "archived") return false;
      if (view === "completed") return t.status === "done";
      if (t.status === "done") return false;
      if (view === "today") return t.my_day || (t.due_date && isSameDay(t.due_date, today));
      if (view === "upcoming") return t.due_date && new Date(t.due_date) > tomorrow;
      if (view === "overdue") return t.due_date && new Date(t.due_date) < today;
      return true;
    });

    if (term.trim()) {
      const q = term.trim().toLowerCase();
      list = list.filter((t) => `${t.title} ${t.notes || ""} ${(t.tags || []).join(" ")}`.toLowerCase().includes(q));
    }
    if (priority !== "all") list = list.filter((t) => t.priority === priority);

    const byProject = (t) => projects.find((p) => p.id === t.project_id)?.name;
    list = list.map((t) => ({ ...t, project_name: byProject(t), done: t.status === "done" }));

    if (sort === "due_date") list.sort((a, b) => (a.due_date || "9999") > (b.due_date || "9999") ? 1 : -1);
    else if (sort === "priority") {
      const order = { urgent: 0, high: 1, medium: 2, low: 3 };
      list.sort((a, b) => (order[a.priority] ?? 9) - (order[b.priority] ?? 9));
    } else if (sort === "title") list.sort((a, b) => a.title.localeCompare(b.title));
    else list.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    return list;
  }, [tasks, projects, view, term, priority, sort]);

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const submit = async (values) => {
    if (editing) {
      await update(editing.id, values);
      toast.success("Task updated");
    } else {
      await create({ ...values, status: "todo" });
      toast.success("Task added");
    }
  };

  const toggle = async (task) => {
    const done = await toggleTaskComplete(task);
    reload();
    if (done) toast.success(task.recurrence && task.recurrence !== "none" ? "Done. The next one is scheduled." : "Nice work. Pogo is celebrating.");
  };

  const onDragEnd = async (result) => {
    if (!result.destination) return;
    const reordered = Array.from(visible);
    const [moved] = reordered.splice(result.source.index, 1);
    reordered.splice(result.destination.index, 0, moved);
    await db.entities.Task.bulkUpdate(reordered.map((t, i) => ({ id: t.id, sort_order: i })));
    reload();
  };

  const dragEnabled = view === "all" && sort === "manual" && !term && priority === "all";

  return (
    <div className="mx-auto w-full max-w-5xl">
      <PageHeader
        eyebrow="Plan"
        title="Tasks"
        description="Everything you need to do, with priorities, repeats, checklists and reminders."
        action={<AddButton onClick={openNew} label="New task" />}
      />

      <div className="no-scrollbar -mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1">
        {VIEWS.map((v) => (
          <button
            key={v.key}
            onClick={() => setView(v.key)}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] transition",
              view === v.key ? "bg-[hsl(var(--primary))] text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="surface rounded-3xl p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search tasks"
              className="rounded-full pl-9"
            />
          </div>
          <Select value={priority} onValueChange={setPriority}>
            <SelectTrigger className="w-[132px] rounded-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All priorities</SelectItem>
              <SelectItem value="urgent">Urgent</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-[150px] rounded-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="due_date">Due date</SelectItem>
              <SelectItem value="priority">Priority</SelectItem>
              <SelectItem value="title">Name</SelectItem>
              <SelectItem value="manual">Manual order</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="space-y-2 py-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-11 animate-pulse rounded-2xl bg-muted" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            mood={view === "completed" ? "celebrate" : "idle"}
            title={view === "overdue" ? "Nothing overdue" : view === "completed" ? "No completed tasks yet" : "Your day is looking clear!"}
            description={
              view === "templates"
                ? "Save a task as a template to reuse it later."
                : "Add a task and it will show up here, sorted the way you like."
            }
            action={<AddButton onClick={openNew} label="Add task" />}
          />
        ) : dragEnabled ? (
          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="tasks">
              {(provided) => (
                <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-0.5">
                  {visible.map((task, index) => (
                    <Draggable key={task.id} draggableId={task.id} index={index}>
                      {(drag) => (
                        <div ref={drag.innerRef} {...drag.draggableProps} className="flex items-center gap-1 rounded-2xl bg-card">
                          <span {...drag.dragHandleProps} className="pl-1 text-muted-foreground/60" aria-label="Reorder">
                            <GripVertical className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <TaskRow task={task} onToggle={toggle} onOpen={setActive} />
                          </div>
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        ) : (
          <div className="space-y-0.5">
            {visible.map((task) => (
              <div key={task.id} className="flex items-center gap-1">
                <div className="min-w-0 flex-1">
                  <TaskRow task={task} onToggle={toggle} onOpen={setActive} />
                </div>
                {view === "templates" ? (
                  <button
                    onClick={async () => {
                      const { id, created_date, updated_date, created_by_id, created_by, ...rest } = task;
                      await create({ ...rest, is_template: false, title: task.title.replace(" (template)", ""), status: "todo" });
                      toast.success("Task created from template");
                    }}
                    className="rounded-full bg-[hsl(var(--sky))] px-3 py-1 text-[11.5px] font-medium"
                  >
                    Use
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setEditing(task);
                      setDialogOpen(true);
                    }}
                    className="rounded-full p-1.5 text-muted-foreground hover:text-foreground"
                    aria-label={`Edit ${task.title}`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <RecordDialog
        open={dialogOpen}
        onOpenChange={(o) => {
          setDialogOpen(o);
          if (!o) setEditing(null);
        }}
        title={editing ? "Edit task" : "New task"}
        fields={taskFields(projects)}
        record={editing}
        onSubmit={submit}
        submitLabel={editing ? "Save changes" : "Add task"}
      />

      <TaskDetail
        task={active}
        open={!!active}
        onOpenChange={(o) => !o && setActive(null)}
        onChanged={reload}
      />
    </div>
  );
}