const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Flame, Plus, Trash2, Archive } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/common/PageHeader";
import AddButton from "@/components/common/AddButton";
import RecordDialog from "@/components/common/RecordDialog";
import EmptyState from "@/components/common/EmptyState";
import useCollection from "@/hooks/useCollection";
import { addDays, dayKey, weekDays } from "@/lib/dates";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/habits")({
  head: () => ({ meta: [{ title: "Habits · Pogo" }] }),
  component: HabitsPage,
});

const FIELDS = [
  { name: "name", label: "Habit", type: "text", required: true, span: 2, placeholder: "Read 10 pages" },
  { name: "description", label: "Why it matters", type: "textarea" },
  { name: "frequency", label: "Frequency", type: "select", options: [
    { value: "daily", label: "Every day" },
    { value: "weekly", label: "A few times a week" },
    { value: "custom", label: "Custom days" },
  ] },
  { name: "target_per_week", label: "Target days per week", type: "number" },
  { name: "reminder_time", label: "Reminder time", type: "text", placeholder: "07:30" },
];

function streakOf(logs, habitId) {
  const set = new Set(logs.filter((l) => l.habit_id === habitId && l.done).map((l) => l.date));
  let cursor = new Date();
  if (!set.has(dayKey(cursor))) cursor = addDays(cursor, -1);
  let n = 0;
  while (set.has(dayKey(cursor))) {
    n += 1;
    cursor = addDays(cursor, -1);
  }
  return n;
}

function HabitsPage() {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const { items: habits, loading, create, update, remove, reload } = useCollection("Habit", { archived: false }, { sort: "created_date", limit: 100 });
  const { items: logs, reload: reloadLogs } = useCollection("HabitLog", { date: { $gte: dayKey(addDays(new Date(), -60)) } }, { limit: 1000 });

  const days = useMemo(() => weekDays(new Date(), "monday"), []);

  const submit = async (values) => {
    if (editing?.id) await update(editing.id, values);
    else await create({ ...values, archived: false });
    toast.success(editing ? "Habit updated" : "Habit added");
  };

  const toggle = async (habit, day) => {
    const key = dayKey(day);
    const existing = logs.find((l) => l.habit_id === habit.id && l.date === key);
    if (existing) {
      await import("@/api/base44Client").then(({ base44 }) => db.entities.HabitLog.delete(existing.id));
    } else {
      await import("@/api/base44Client").then(({ base44 }) =>
        db.entities.HabitLog.create({ habit_id: habit.id, date: key, done: true }),
      );
      toast.success("Logged. Pogo wags his tail.");
    }
    reloadLogs();
  };

  const weekDone = (habitId) =>
    days.filter((d) => logs.some((l) => l.habit_id === habitId && l.date === dayKey(d) && l.done)).length;

  return (
    <div className="mx-auto w-full max-w-5xl">
      <PageHeader
        eyebrow="Personal life"
        title="Habits"
        description="Small repeats, visible progress. Tap a day to mark it done."
        action={<AddButton onClick={() => { setEditing(null); setOpen(true); }} label="New habit" />}
      />

      {loading ? (
        <div className="h-40 animate-pulse rounded-3xl bg-muted" />
      ) : habits.length === 0 ? (
        <div className="surface rounded-3xl">
          <EmptyState
            title="No habits yet"
            description="Start with one tiny routine. Pogo will keep you company while it becomes automatic."
            action={<AddButton onClick={() => setOpen(true)} label="Start a routine" />}
          />
        </div>
      ) : (
        <div className="space-y-3">
          {habits.map((habit) => {
            const streak = streakOf(logs, habit.id);
            const done = weekDone(habit.id);
            const target = habit.target_per_week || 7;
            return (
              <div key={habit.id} className="surface rounded-3xl p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-[15px] font-medium">{habit.name}</h2>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                      <Flame className="h-3 w-3" /> {streak} day streak · {done}/{target} this week
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => { setEditing(habit); setOpen(true); }} className="rounded-full px-2 py-1 text-[11.5px] text-muted-foreground hover:text-foreground">
                      Edit
                    </button>
                    <button
                      onClick={async () => { await update(habit.id, { archived: true }); toast.success("Habit archived"); }}
                      className="rounded-full p-1.5 text-muted-foreground hover:text-foreground"
                      aria-label="Archive habit"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={async () => { await remove(habit.id); toast.success("Habit deleted"); reload(); }}
                      className="rounded-full p-1.5 text-muted-foreground hover:text-destructive"
                      aria-label="Delete habit"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-7 gap-1.5">
                  {days.map((day) => {
                    const isDone = logs.some((l) => l.habit_id === habit.id && l.date === dayKey(day) && l.done);
                    const isFuture = day > new Date();
                    return (
                      <button
                        key={day.toISOString()}
                        disabled={isFuture}
                        onClick={() => toggle(habit, day)}
                        className={cn(
                          "flex flex-col items-center gap-1 rounded-2xl py-2 text-[10px] transition",
                          isDone ? "bg-[hsl(var(--sky-muted))] text-white" : "bg-muted/60 text-muted-foreground hover:bg-[hsl(var(--sky))]",
                          isFuture && "opacity-40",
                        )}
                      >
                        <span>{day.toLocaleDateString("en-US", { weekday: "narrow" })}</span>
                        <span className={cn("flex h-5 w-5 items-center justify-center rounded-full text-[10px]", isDone && "bg-white/30")}>
                          {day.getDate()}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-[hsl(var(--sky-muted))] transition-all"
                    style={{ width: `${Math.min(100, Math.round((done / target) * 100))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <RecordDialog
        open={open}
        onOpenChange={(o) => { setOpen(o); if (!o) setEditing(null); }}
        title={editing ? "Edit habit" : "New habit"}
        fields={FIELDS}
        record={editing}
        onSubmit={submit}
      />
    </div>
  );
}