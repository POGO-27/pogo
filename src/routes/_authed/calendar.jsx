import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Clock, MapPin, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/common/PageHeader";
import AddButton from "@/components/common/AddButton";
import RecordDialog from "@/components/common/RecordDialog";
import useCollection from "@/hooks/useCollection";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { addDays, dayKey, endOfDay, fmtTime, isSameDay, startOfDay, weekDays } from "@/lib/dates";

export const Route = createFileRoute("/_authed/calendar")({
  head: () => ({ meta: [{ title: "Calendar · Pogo" }] }),
  component: CalendarPage,
});

const FIELDS = [
  { name: "title", label: "Title", type: "text", required: true, span: 2, placeholder: "Dinner with Maya" },
  { name: "description", label: "Description", type: "textarea" },
  { name: "type", label: "Type", type: "select", options: [
    { value: "event", label: "Event" },
    { value: "meeting", label: "Meeting" },
    { value: "appointment", label: "Appointment" },
  ] },
  { name: "location", label: "Location", type: "text", placeholder: "Where?" },
  { name: "start", label: "Starts", type: "datetime", required: true },
  { name: "end", label: "Ends", type: "datetime" },
  { name: "all_day", label: "All day", type: "checkbox" },
  { name: "recurrence", label: "Repeat", type: "select", options: [
    { value: "none", label: "Does not repeat" },
    { value: "daily", label: "Daily" },
    { value: "weekly", label: "Weekly" },
    { value: "monthly", label: "Monthly" },
    { value: "yearly", label: "Yearly" },
  ] },
  { name: "reminder_at", label: "Reminder", type: "datetime" },
  { name: "attendees", label: "Attendees (comma separated)", type: "tags" },
];

const VIEWS = ["day", "week", "month", "year"];

function CalendarPage() {
  const [view, setView] = useState("month");
  const [cursor, setCursor] = useState(new Date());
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(new Date());

  const { items: events, loading, create, update, remove, reload } = useCollection("CalendarEvent", {}, { sort: "start", limit: 400 });
  const { items: tasks } = useCollection("Task", { status: { $ne: "archived" } }, { limit: 400 });

  const eventsOn = (date) =>
    events.filter((e) => {
      const s = new Date(e.start);
      if (e.all_day) return isSameDay(s, date);
      return isSameDay(s, date);
    });
  const tasksOn = (date) => tasks.filter((t) => t.due_date && isSameDay(t.due_date, date));

  const monthGrid = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const days = weekDays(first, "monday");
    const grid = [...days];
    for (let i = 0; i < 5; i++) grid.push(...weekDays(addDays(days[6], 1 + i * 7), "monday"));
    return grid.slice(0, 42);
  }, [cursor]);

  const move = (dir) => {
    const d = new Date(cursor);
    if (view === "day") d.setDate(d.getDate() + dir);
    else if (view === "week") d.setDate(d.getDate() + dir * 7);
    else if (view === "month") d.setMonth(d.getMonth() + dir);
    else d.setFullYear(d.getFullYear() + dir);
    setCursor(d);
  };

  const submit = async (values) => {
    if (!values.start) {
      toast.error("An event needs a start time.");
      return;
    }
    const end = values.end || new Date(new Date(values.start).getTime() + 3600000).toISOString();
    const overlaps = events.filter((e) => {
      if (editing && e.id === editing.id) return false;
      const s = new Date(e.start).getTime();
      const t = new Date(e.end || e.start).getTime();
      return new Date(values.start).getTime() < t && new Date(end).getTime() > s;
    });
    if (editing) await update(editing.id, { ...values, end });
    else await create({ ...values, end });
    if (overlaps.length) toast.warning(`Overlaps with "${overlaps[0].title}". Saved anyway.`);
    else toast.success(editing ? "Event updated" : "Event added");
  };

  const label =
    view === "year"
      ? cursor.getFullYear()
      : view === "month"
        ? cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" })
        : view === "week"
          ? `Week of ${weekDays(cursor, "monday")[0].toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
          : cursor.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <div className="mx-auto w-full max-w-6xl">
      <PageHeader
        eyebrow="Plan"
        title="Calendar"
        description="Events, meetings and task deadlines in one place."
        action={<AddButton onClick={() => { setEditing(null); setOpen(true); }} label="New event" />}
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex gap-1.5">
          {VIEWS.map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn(
                "rounded-full px-3 py-1.5 text-[12px] capitalize transition",
                view === v ? "bg-[hsl(var(--primary))] text-primary-foreground" : "bg-card text-muted-foreground",
              )}
            >
              {v}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="icon" className="rounded-full" onClick={() => move(-1)} aria-label="Previous">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-[160px] text-center text-[12.5px] font-medium">{label}</span>
          <Button variant="ghost" size="icon" className="rounded-full" onClick={() => move(1)} aria-label="Next">
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" className="rounded-full" onClick={() => setCursor(new Date())}>
            Today
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="h-72 animate-pulse rounded-3xl bg-muted" />
      ) : view === "month" ? (
        <div className="surface overflow-hidden rounded-3xl">
          <div className="grid grid-cols-7 border-b border-border/60 bg-muted/40">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="px-2 py-2 text-center text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthGrid.map((day, i) => {
              const inMonth = day.getMonth() === cursor.getMonth();
              const dayEvents = eventsOn(day);
              const dayTasks = tasksOn(day);
              return (
                <button
                  key={i}
                  onClick={() => { setSelected(day); setCursor(day); setView("day"); }}
                  className={cn(
                    "min-h-[76px] border-b border-r border-border/40 p-1.5 text-left transition hover:bg-[hsl(var(--sky))]/40 sm:min-h-[92px]",
                    !inMonth && "opacity-40",
                    isSameDay(day, new Date()) && "bg-[hsl(var(--sky))]/60",
                  )}
                >
                  <span className="text-[11.5px] font-medium">{day.getDate()}</span>
                  <div className="mt-1 space-y-0.5">
                    {dayEvents.slice(0, 2).map((e) => (
                      <div key={e.id} className="truncate rounded bg-[hsl(var(--sky-strong))]/70 px-1 py-0.5 text-[9.5px] leading-tight">
                        {e.title}
                      </div>
                    ))}
                    {dayTasks.slice(0, 1).map((t) => (
                      <div key={t.id} className="truncate rounded bg-[hsl(var(--sage))] px-1 py-0.5 text-[9.5px] leading-tight">
                        ✓ {t.title}
                      </div>
                    ))}
                    {dayEvents.length + dayTasks.length > 3 ? (
                      <div className="text-[9px] text-muted-foreground">+{dayEvents.length + dayTasks.length - 3}</div>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : view === "week" ? (
        <div className="grid gap-2 sm:grid-cols-7">
          {weekDays(cursor, "monday").map((day) => (
            <div key={day.toISOString()} className="surface rounded-2xl p-2.5">
              <p className={cn("text-[11px] font-medium", isSameDay(day, new Date()) && "text-[hsl(var(--sky-muted))]")}>
                {day.toLocaleDateString("en-US", { weekday: "short", day: "numeric" })}
              </p>
              <div className="mt-1.5 space-y-1">
                {eventsOn(day).map((e) => (
                  <button
                    key={e.id}
                    onClick={() => { setEditing(e); setOpen(true); }}
                    className="w-full rounded-lg bg-[hsl(var(--sky))] px-1.5 py-1 text-left text-[10.5px] leading-tight"
                  >
                    <span className="block font-medium">{e.title}</span>
                    <span className="text-muted-foreground">{e.all_day ? "All day" : fmtTime(e.start)}</span>
                  </button>
                ))}
                {eventsOn(day).length === 0 ? <p className="text-[10.5px] text-muted-foreground/70">—</p> : null}
              </div>
            </div>
          ))}
        </div>
      ) : view === "day" ? (
        <div className="surface rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-medium">{cursor.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</h2>
            <Button size="sm" variant="outline" className="rounded-full" onClick={() => { setEditing({ start: startOfDay(cursor).toISOString() }); setOpen(true); }}>
              Add on this day
            </Button>
          </div>
          <div className="space-y-2">
            {eventsOn(cursor).length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border px-3 py-6 text-center text-[12.5px] text-muted-foreground">
                Nothing scheduled. A quiet day.
              </p>
            ) : (
              eventsOn(cursor)
                .sort((a, b) => new Date(a.start) - new Date(b.start))
                .map((e) => (
                  <button
                    key={e.id}
                    onClick={() => { setEditing(e); setOpen(true); }}
                    className="flex w-full items-start gap-3 rounded-2xl border border-border/60 p-3 text-left hover:bg-muted/40"
                  >
                    <div className="w-16 shrink-0 text-[11.5px] text-muted-foreground">
                      {e.all_day ? "All day" : fmtTime(e.start)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium">{e.title}</p>
                      <div className="mt-0.5 flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                        {e.location ? <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{e.location}</span> : null}
                        <span className="capitalize">{e.type}</span>
                        {e.recurrence && e.recurrence !== "none" ? <span>· {e.recurrence}</span> : null}
                      </div>
                    </div>
                  </button>
                ))
            )}
          </div>
          {tasksOn(cursor).length ? (
            <div className="mt-4 border-t border-border/60 pt-3">
              <p className="mb-1.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Tasks due</p>
              <ul className="space-y-1">
                {tasksOn(cursor).map((t) => (
                  <li key={t.id} className="flex items-center gap-2 text-[12.5px]">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground" /> {t.title}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 12 }, (_, m) => {
            const first = new Date(cursor.getFullYear(), m, 1);
            const days = weekDays(first, "monday").slice(0, 0);
            const count = events.filter((e) => new Date(e.start).getMonth() === m && new Date(e.start).getFullYear() === cursor.getFullYear()).length;
            return (
              <button
                key={m}
                onClick={() => { setCursor(first); setView("month"); }}
                className="surface rounded-2xl p-3 text-left transition hover:shadow-md"
              >
                <p className="text-[12.5px] font-medium">{first.toLocaleDateString("en-US", { month: "long" })}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{count} event{count === 1 ? "" : "s"}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {Array.from({ length: Math.min(count, 8) }, (_, i) => (
                    <span key={i} className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--sky-muted))]" />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      )}

      <RecordDialog
        open={open}
        onOpenChange={(o) => { setOpen(o); if (!o) setEditing(null); }}
        title={editing?.id ? "Edit event" : "New event"}
        fields={FIELDS}
        record={editing}
        onSubmit={submit}
        submitLabel={editing?.id ? "Save changes" : "Add event"}
      />

      {editing?.id ? (
        <div className="mt-4 flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full text-destructive"
            onClick={async () => {
              await remove(editing.id);
              setEditing(null);
              setOpen(false);
              toast.success("Event deleted");
            }}
          >
            Delete this event
          </Button>
        </div>
      ) : null}

      <p className="mt-4 flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <AlertTriangle className="h-3 w-3" /> Events are saved in your account's timezone ({Intl.DateTimeFormat().resolvedOptions().timeZone}).
      </p>
    </div>
  );
}