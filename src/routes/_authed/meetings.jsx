import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Users, MapPin, Clock } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/common/PageHeader";
import AddButton from "@/components/common/AddButton";
import RecordDialog from "@/components/common/RecordDialog";
import EmptyState from "@/components/common/EmptyState";
import useCollection from "@/hooks/useCollection";
import { fmtDate, fmtTime, daysUntil, startOfDay } from "@/lib/dates";

export const Route = createFileRoute("/_authed/meetings")({
  head: () => ({ meta: [{ title: "Meetings · Pogo" }] }),
  component: MeetingsPage,
});

const FIELDS = [
  { name: "title", label: "Meeting", type: "text", required: true, span: 2 },
  { name: "description", label: "Agenda / notes", type: "textarea" },
  { name: "start", label: "Starts", type: "datetime", required: true },
  { name: "end", label: "Ends", type: "datetime" },
  { name: "location", label: "Location or link", type: "text" },
  { name: "attendees", label: "Attendees (comma separated)", type: "tags" },
  { name: "reminder_at", label: "Reminder", type: "datetime" },
  { name: "recurrence", label: "Repeat", type: "select", options: [
    { value: "none", label: "Does not repeat" },
    { value: "weekly", label: "Weekly" },
    { value: "monthly", label: "Monthly" },
  ] },
];

function MeetingsPage() {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const { items: events, loading, create, update, remove } = useCollection("CalendarEvent", { type: "meeting" }, { sort: "start", limit: 200 });

  const upcoming = useMemo(
    () => events.filter((e) => new Date(e.start) >= startOfDay(new Date())),
    [events],
  );
  const past = useMemo(
    () => events.filter((e) => new Date(e.start) < startOfDay(new Date())).reverse(),
    [events],
  );

  const submit = async (values) => {
    const payload = { ...values, type: "meeting" };
    if (editing?.id) {
      await update(editing.id, payload);
      toast.success("Meeting updated");
    } else {
      await create(payload);
      toast.success("Meeting added");
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl">
      <PageHeader
        eyebrow="Plan"
        title="Meetings"
        description="Everything with another human in it, with agendas and reminders attached."
        action={<AddButton onClick={() => { setEditing(null); setOpen(true); }} label="New meeting" />}
      />

      {loading ? (
        <div className="h-40 animate-pulse rounded-3xl bg-muted" />
      ) : events.length === 0 ? (
        <div className="surface rounded-3xl">
          <EmptyState
            title="No meetings on the books"
            description="Add a meeting and it will also appear on your calendar."
            action={<AddButton onClick={() => setOpen(true)} label="Schedule a meeting" />}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <section className="surface rounded-3xl p-5">
            <h2 className="mb-3 text-[15px] font-medium">Upcoming</h2>
            {upcoming.length === 0 ? (
              <p className="py-4 text-center text-[12.5px] text-muted-foreground">Nothing ahead. A clear calendar is a gift.</p>
            ) : (
              <ul className="space-y-2">
                {upcoming.map((m) => {
                  const d = daysUntil(m.start);
                  return (
                    <li key={m.id}>
                      <button
                        onClick={() => { setEditing(m); setOpen(true); }}
                        className="flex w-full items-start gap-3 rounded-2xl border border-border/60 p-3 text-left hover:bg-muted/40"
                      >
                        <div className="flex w-12 shrink-0 flex-col items-center rounded-xl bg-[hsl(var(--sky))] py-1.5">
                          <span className="text-[10px] uppercase text-muted-foreground">{fmtDate(m.start, { month: "short" })}</span>
                          <span className="font-heading text-[15px] leading-tight">{new Date(m.start).getDate()}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13.5px] font-medium">{m.title}</p>
                          <div className="mt-0.5 flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{fmtTime(m.start)}</span>
                            {m.location ? <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{m.location}</span> : null}
                            {(m.attendees || []).length ? (
                              <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" />{m.attendees.length}</span>
                            ) : null}
                          </div>
                        </div>
                        <span className="shrink-0 text-[11px] text-muted-foreground">{d === 0 ? "Today" : `in ${d}d`}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {past.length > 0 ? (
            <section className="surface rounded-3xl p-5">
              <h2 className="mb-3 text-[15px] font-medium">Past</h2>
              <ul className="space-y-1.5">
                {past.slice(0, 10).map((m) => (
                  <li key={m.id} className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
                    <span className="flex-1 truncate">{m.title}</span>
                    <span>{fmtDate(m.start)}</span>
                    <button onClick={() => remove(m.id)} className="hover:text-destructive" aria-label="Delete meeting">
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}

      <RecordDialog
        open={open}
        onOpenChange={(o) => { setOpen(o); if (!o) setEditing(null); }}
        title={editing?.id ? "Edit meeting" : "New meeting"}
        fields={FIELDS}
        record={editing}
        onSubmit={submit}
      />
    </div>
  );
}