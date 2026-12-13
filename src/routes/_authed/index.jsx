const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { SlidersHorizontal } from "lucide-react";
import PogoMoment from "@/components/pogo/PogoMoment";
import { useProfile } from "@/components/app/ProfileProvider";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import useDashboard from "@/hooks/useDashboard";
import {
  DashboardHero,
  DashboardStats,
  TodayPanel,
  UpcomingPanel,
  HabitsPanel,
  GoalsPanel,
  RemindersPanel,
} from "@/components/dashboard/DashboardSections";
import { useAuth } from "@/lib/AuthContext";
import { dayKey } from "@/lib/dates";
import { toggleTaskComplete } from "@/lib/tasks";

export const Route = createFileRoute("/_authed/")({
  head: () => ({
    meta: [
      { title: "Dashboard · Pogo" },
      { name: "description", content: "Your day at a glance: tasks, habits, goals, events and reminders." },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const data = useDashboard();
  const { profile, save } = useProfile();
  const [customize, setCustomize] = useState(false);
  const [moment, setMoment] = useState("");
  const momentTimer = useRef(null);
  const firstName = (data.profile?.full_name || user?.full_name || "friend").split(" ")[0];
  const hidden = profile?.dashboard_hidden || [];
  const show = (key) => !hidden.includes(key);
  const toggleWidget = (key) =>
    save({ dashboard_hidden: hidden.includes(key) ? hidden.filter((k) => k !== key) : [...hidden, key] });

  const WIDGETS = [
    { key: "stats", label: "Today's numbers" },
    { key: "today", label: "Today's tasks" },
    { key: "upcoming", label: "Coming up" },
    { key: "habits", label: "Habits" },
    { key: "goals", label: "Goal progress" },
    { key: "reminders", label: "Dates & bills" },
  ];

  useEffect(() => {
    if (
      !data.loading &&
      data.profile &&
      data.profile.onboarding_completed === false &&
      !data.profile.onboarding_dismissed
    ) {
      navigate({ to: "/onboarding" });
    }
  }, [data.loading, data.profile?.onboarding_completed, data.profile?.onboarding_dismissed]);

  useEffect(() => () => clearTimeout(momentTimer.current), []);

  const cheer = (message) => {
    setMoment(message);
    clearTimeout(momentTimer.current);
    momentTimer.current = setTimeout(() => setMoment(""), 2600);
  };

  const toggleTask = async (task) => {
    const done = await toggleTaskComplete(task);
    if (done) cheer("Done. Pogo is celebrating.");
    data.reload();
  };

  const toggleHabit = async (habit) => {
    const today = dayKey();
    const existing = await db.entities.HabitLog.filter({ habit_id: habit.id, date: today }, { limit: 1 });
    const rows = existing?.items ?? existing ?? [];
    if (rows.length) await db.entities.HabitLog.delete(rows[0].id);
    else {
      await db.entities.HabitLog.create({ habit_id: habit.id, date: today, done: true });
      cheer("Routine kept. Lovely.");
    }
    data.reload();
  };

  if (data.loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="h-44 animate-pulse rounded-[28px] bg-muted" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-3xl bg-muted" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 pb-4">
      <DashboardHero name={firstName} profile={data.profile} stats={data.stats} />
      <div className="flex justify-end">
        <button
          onClick={() => setCustomize(true)}
          className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-[11.5px] text-muted-foreground hover:text-foreground"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" /> Customize dashboard
        </button>
      </div>
      {show("stats") ? <DashboardStats stats={data.stats} /> : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {show("today") ? (
            <TodayPanel
              tasks={data.todayTasks}
              onToggle={toggleTask}
              onOpen={() => navigate({ to: "/tasks" })}
              onAdd={() => navigate({ to: "/tasks", search: { new: "1" } })}
            />
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            {show("upcoming") ? <UpcomingPanel events={data.upcoming} /> : null}
            {show("habits") ? <HabitsPanel habits={data.habits} onToggle={toggleHabit} /> : null}
          </div>
        </div>
        <div className="space-y-4">
          {show("goals") ? <GoalsPanel goals={data.goals} /> : null}
          {show("reminders") ? <RemindersPanel occasions={data.occasions} bills={data.bills} /> : null}
          <button
            onClick={() => navigate({ to: "/my-day" })}
            className="block w-full rounded-3xl bg-[hsl(var(--sky))] p-5 text-left transition hover:brightness-[0.98]"
          >
            <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Plan your day</p>
            <p className="mt-1.5 font-heading text-[17px] text-foreground">Open My Day</p>
            <p className="mt-1 text-[12px] text-muted-foreground">Time blocks, priorities and an end-of-day reflection.</p>
          </button>
        </div>
      </div>

      <PogoMoment message={moment} />

      <Sheet open={customize} onOpenChange={setCustomize}>
        <SheetContent className="w-full sm:max-w-sm">
          <SheetTitle className="font-heading text-[19px] font-medium">Customize dashboard</SheetTitle>
          <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
            Hide anything you do not use. Your choice is saved to your account.
          </p>
          <div className="mt-4 space-y-1">
            {WIDGETS.map((w) => (
              <div key={w.key} className="flex items-center justify-between rounded-2xl px-3 py-2.5">
                <span className="text-[13px]">{w.label}</span>
                <Switch checked={show(w.key)} onCheckedChange={() => toggleWidget(w.key)} />
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}