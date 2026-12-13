const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ArrowRight, Inbox as InboxIcon } from "lucide-react";

import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import { daysUntil, fmtTime, startOfDay, isSameDay, dayKey } from "@/lib/dates";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/inbox")({
  head: () => ({ meta: [{ title: "Inbox · Pogo" }] }),
  component: InboxPage,
});

export default function InboxPage() {
  const [state, setState] = useState({ loading: true, notifications: [], overdue: [], bills: [], today: [] });

  const load = useCallback(async () => {
    const [n, t, b, e] = await Promise.all([
      db.entities.AppNotification.filter({ read: false }, { sort: "-created_date", limit: 50 }),
      db.entities.Task.filter({ status: "todo" }, { sort: "due_date", limit: 200 }),
      db.entities.Bill.filter({ paid: false }, { sort: "due_date", limit: 50 }),
      db.entities.CalendarEvent.filter({ start: { $gte: startOfDay(new Date()).toISOString() } }, { sort: "start", limit: 20 }),
    ]);
    const tasks = t?.items ?? [];
    setState({
      loading: false,
      notifications: n?.items ?? [],
      overdue: tasks.filter((x) => x.due_date && new Date(x.due_date) < startOfDay(new Date())),
      bills: (b?.items ?? []).filter((x) => daysUntil(x.due_date) <= 7),
      today: (e?.items ?? []).filter((x) => isSameDay(x.start, new Date())),
    });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const total = state.notifications.length + state.overdue.length + state.bills.length + state.today.length;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <PageHeader
        eyebrow="Overview"
        title="Inbox"
        description="One place for everything asking for your attention right now."
      />

      {state.loading ? (
        <div className="h-40 animate-pulse rounded-3xl bg-muted" />
      ) : total === 0 ? (
        <div className="surface rounded-3xl">
          <EmptyState mood="celebrate" title="Nothing waiting on you" description="Your inbox is clear. That is worth enjoying." />
        </div>
      ) : (
        <div className="space-y-4">
          {state.overdue.length > 0 ? (
            <section className="surface rounded-3xl p-5">
              <h2 className="mb-3 text-[15px] font-medium">Overdue tasks · {state.overdue.length}</h2>
              <ul className="space-y-1.5">
                {state.overdue.slice(0, 6).map((t) => (
                  <li key={t.id} className="flex items-center gap-2">
                    <button
                      onClick={async () => {
                        await db.entities.Task.update(t.id, { status: "done", completed_date: new Date().toISOString() });
                        toast.success("Done. Pogo is celebrating.");
                        load();
                      }}
                      className="flex h-4 w-4 items-center justify-center rounded-full border border-border hover:border-[hsl(var(--sky-muted))]"
                      aria-label="Complete task"
                    >
                      <Check className="h-2.5 w-2.5 opacity-0 hover:opacity-100" />
                    </button>
                    <span className="flex-1 truncate text-[12.5px]">{t.title}</span>
                    <Link to="/tasks" className="text-[11px] text-muted-foreground hover:text-foreground">
                      Open
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {state.today.length > 0 ? (
            <section className="surface rounded-3xl p-5">
              <h2 className="mb-3 text-[15px] font-medium">Today's schedule</h2>
              <ul className="space-y-1.5">
                {state.today.map((e) => (
                  <li key={e.id} className="flex items-center gap-2 text-[12.5px]">
                    <span className="w-14 shrink-0 text-[11px] text-muted-foreground">{e.all_day ? "All day" : fmtTime(e.start)}</span>
                    <span className="flex-1 truncate">{e.title}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {state.bills.length > 0 ? (
            <section className="surface rounded-3xl p-5">
              <h2 className="mb-3 text-[15px] font-medium">Bills this week</h2>
              <ul className="space-y-1.5">
                {state.bills.map((b) => (
                  <li key={b.id} className="flex items-center gap-2 text-[12.5px]">
                    <span className="flex-1 truncate">{b.name}</span>
                    <span className="text-[11px] text-muted-foreground">{b.currency || "USD"} {Number(b.amount).toFixed(2)}</span>
                    <Link to="/bills" className="text-[11px] text-muted-foreground hover:text-foreground">Pay</Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="surface rounded-3xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[15px] font-medium">Unread notifications · {state.notifications.length}</h2>
              <Link to="/notifications" className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground hover:text-foreground">
                All <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            {state.notifications.length === 0 ? (
              <p className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground">
                <InboxIcon className="h-3.5 w-3.5" /> Nothing unread.
              </p>
            ) : (
              <ul className="space-y-2">
                {state.notifications.slice(0, 8).map((n) => (
                  <li key={n.id} className="flex items-start gap-2">
                    <button
                      onClick={async () => {
                        await db.entities.AppNotification.update(n.id, { read: true });
                        load();
                      }}
                      className="mt-1 flex h-4 w-4 items-center justify-center rounded-full border border-border"
                      aria-label="Mark read"
                    >
                      <Check className="h-2.5 w-2.5" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px]">{n.title}</p>
                      <p className="truncate text-[11px] text-muted-foreground">{n.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}