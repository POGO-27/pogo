const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, Check, Clock, RefreshCw, Trash2, Settings } from "lucide-react";
import { toast } from "sonner";

import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { dayKey, daysUntil, addDays } from "@/lib/dates";

export const Route = createFileRoute("/_authed/notifications")({
  head: () => ({ meta: [{ title: "Notifications · Pogo" }] }),
  component: NotificationsPage,
});

const ICONS = {
  task: "✓",
  meeting: "👥",
  bill: "🧾",
  birthday: "🎂",
  habit: "🔥",
  goal: "🎯",
  travel: "✈️",
  shopping: "🛒",
  security: "🔒",
  account: "👤",
  system: "•",
};

function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await db.entities.AppNotification.list({ sort: "-created_date", limit: 200 });
      setItems(res?.items ?? res ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const scanReminders = async () => {
    setScanning(true);
    try {
      const today = dayKey();
      const [tasks, bills, occasions, existing] = await Promise.all([
        db.entities.Task.filter({ status: "todo" }, { limit: 400 }),
        db.entities.Bill.filter({ paid: false }, { limit: 100 }),
        db.entities.Occasion.list({ limit: 100 }),
        db.entities.AppNotification.list({ limit: 400 }),
      ]);
      const keys = new Set((existing?.items ?? existing ?? []).map((n) => n.dedupe_key).filter(Boolean));
      const toCreate = [];

      (tasks?.items ?? []).forEach((t) => {
        if (!t.due_date) return;
        const left = daysUntil(t.due_date);
        if (left !== null && left <= 0) {
          const key = `task-${t.id}-${today}`;
          if (!keys.has(key))
            toCreate.push({
              title: left < 0 ? `Overdue: ${t.title}` : `Due today: ${t.title}`,
              body: left < 0 ? "This slipped past its due date. Move it or finish it." : "On today's list.",
              type: "task",
              link: "/tasks",
              dedupe_key: key,
            });
        }
      });

      (bills?.items ?? []).forEach((b) => {
        const left = daysUntil(b.due_date);
        if (left !== null && left <= (b.reminder_days ?? 3)) {
          const key = `bill-${b.id}-${today}`;
          if (!keys.has(key))
            toCreate.push({
              title: `Bill due: ${b.name}`,
              body: `${b.currency || "USD"} ${Number(b.amount).toFixed(2)} ${left < 0 ? "was due" : `due in ${left} day(s)`}.`,
              type: "bill",
              link: "/bills",
              dedupe_key: key,
            });
        }
      });

      (occasions?.items ?? occasions ?? []).forEach((o) => {
        const next = new Date(o.date);
        next.setFullYear(new Date().getFullYear());
        if (next < new Date()) next.setFullYear(next.getFullYear() + 1);
        const left = daysUntil(next);
        if (left !== null && left <= (o.reminder_days ?? 7)) {
          const key = `occasion-${o.id}-${today}`;
          if (!keys.has(key))
            toCreate.push({
              title: `${o.name} is coming up`,
              body: `In ${left} day(s). Gift ideas are waiting in Important dates.`,
              type: "birthday",
              link: "/dates",
              dedupe_key: key,
            });
        }
      });

      if (toCreate.length) {
        await db.entities.AppNotification.bulkCreate(toCreate);
        toast.success(`${toCreate.length} reminder${toCreate.length === 1 ? "" : "s"} created`);
      } else {
        toast.message("Nothing new to remind you about right now.");
      }
      load();
    } finally {
      setScanning(false);
    }
  };

  const visible = filter === "unread" ? items.filter((n) => !n.read) : items;

  return (
    <div className="mx-auto w-full max-w-3xl">
      <PageHeader
        eyebrow="Insights"
        title="Notifications"
        description="Reminders live here first. Email is limited to two a day, so in-app is the reliable channel."
        action={
          <Button className="rounded-full" onClick={scanReminders} disabled={scanning}>
            <RefreshCw className={cn("mr-1.5 h-4 w-4", scanning && "animate-spin")} />
            {scanning ? "Checking…" : "Check reminders"}
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {[
          { key: "all", label: "All" },
          { key: "unread", label: "Unread" },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-[12.5px]",
              filter === f.key ? "bg-[hsl(var(--primary))] text-primary-foreground" : "bg-card text-muted-foreground",
            )}
          >
            {f.label}
          </button>
        ))}
        <button
          onClick={async () => {
            const unread = items.filter((n) => !n.read);
            if (!unread.length) return;
            await db.entities.AppNotification.bulkUpdate(unread.map((n) => ({ id: n.id, read: true })));
            load();
          }}
          className="ml-auto text-[11.5px] text-muted-foreground hover:text-foreground"
        >
          Mark all read
        </button>
        <Link to="/settings" className="text-muted-foreground hover:text-foreground" aria-label="Notification settings">
          <Settings className="h-4 w-4" />
        </Link>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-2xl bg-muted" />)}
        </div>
      ) : visible.length === 0 ? (
        <div className="surface rounded-3xl">
          <EmptyState
            title="All quiet"
            description="Reminders for tasks, bills and dates will appear here. Use Check reminders to sweep your data."
          />
        </div>
      ) : (
        <ul className="space-y-2">
          {visible.map((n) => (
            <li key={n.id} className={cn("surface flex items-start gap-3 rounded-2xl p-3.5", !n.read && "border-[hsl(var(--sky-strong))]")}>
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--sky))] text-[13px]">
                {ICONS[n.type] || "•"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium">{n.title}</p>
                {n.body ? <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">{n.body}</p> : null}
                <div className="mt-1.5 flex items-center gap-3 text-[11px] text-muted-foreground">
                  <span>{new Date(n.created_date).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
                  {n.link ? (
                    <Link to={n.link} className="text-[hsl(var(--sky-muted))] hover:underline">
                      Open
                    </Link>
                  ) : null}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {!n.read ? (
                  <button onClick={async () => { await db.entities.AppNotification.update(n.id, { read: true }); load(); }} className="rounded-full p-1.5 text-muted-foreground hover:text-foreground" aria-label="Mark read">
                    <Check className="h-3.5 w-3.5" />
                  </button>
                ) : null}
                <button
                  onClick={async () => {
                    await db.entities.AppNotification.update(n.id, { snoozed_until: addDays(new Date(), 1).toISOString(), read: true });
                    toast.success("Snoozed for a day");
                    load();
                  }}
                  className="rounded-full p-1.5 text-muted-foreground hover:text-foreground"
                  aria-label="Snooze"
                >
                  <Clock className="h-3.5 w-3.5" />
                </button>
                <button onClick={async () => { await db.entities.AppNotification.delete(n.id); load(); }} className="rounded-full p-1.5 text-muted-foreground hover:text-destructive" aria-label="Dismiss">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Bell className="h-3 w-3" /> Browser push needs a native or PWA install and is off by default. Email is capped at two per day.
      </p>
    </div>
  );
}