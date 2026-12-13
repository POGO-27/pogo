const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import PageHeader from "@/components/common/PageHeader";
import { addDays, dayKey, startOfDay } from "@/lib/dates";

export const Route = createFileRoute("/_authed/reports")({
  head: () => ({ meta: [{ title: "Reports · Pogo" }] }),
  component: ReportsPage,
});

const COLORS = ["#8FB9D5", "#C7E2F2", "#DCE9E0", "#EAE7DF"];

export default function ReportsPage() {
  const [tasks, setTasks] = useState([]);
  const [logs, setLogs] = useState([]);
  const [habits, setHabits] = useState([]);
  const [focus, setFocus] = useState([]);
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const from = addDays(startOfDay(new Date()), -60).toISOString();
        const [t, l, h, f, g] = await Promise.all([
          db.entities.Task.list({ sort: "-created_date", limit: 500 }),
          db.entities.HabitLog.filter({ date: { $gte: dayKey(addDays(new Date(), -60)) } }, { limit: 2000 }),
          db.entities.Habit.filter({ archived: false }, { limit: 100 }),
          db.entities.FocusSession.filter({ started_at: { $gte: from } }, { limit: 500 }),
          db.entities.Goal.list({ sort: "-created_date", limit: 100 }),
        ]);
        setTasks(t?.items ?? t ?? []);
        setLogs(l?.items ?? l ?? []);
        setHabits(h?.items ?? h ?? []);
        setFocus(f?.items ?? f ?? []);
        setGoals(g?.items ?? g ?? []);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const daily = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const day = addDays(startOfDay(new Date()), -(6 - i));
      const key = dayKey(day);
      const done = tasks.filter((t) => t.completed_date && dayKey(t.completed_date) === key).length;
      const focusMin = focus
        .filter((s) => s.started_at && dayKey(s.started_at) === key)
        .reduce((sum, s) => sum + (s.actual_minutes || 0), 0);
      return { day: day.toLocaleDateString("en-US", { weekday: "short" }), done, focusMin };
    });
  }, [tasks, focus]);

  const weekly = useMemo(() => {
    return Array.from({ length: 4 }, (_, i) => {
      const end = addDays(startOfDay(new Date()), -i * 7);
      const start = addDays(end, -6);
      const done = tasks.filter((t) => {
        if (!t.completed_date) return false;
        const d = new Date(t.completed_date);
        return d >= start && d <= addDays(end, 1);
      }).length;
      return { week: i === 0 ? "This week" : `${i}w ago`, done };
    }).reverse();
  }, [tasks]);

  const totals = useMemo(() => {
    const done = tasks.filter((t) => t.status === "done").length;
    const open = tasks.filter((t) => t.status === "todo").length;
    const overdue = tasks.filter((t) => t.status !== "done" && t.due_date && new Date(t.due_date) < startOfDay(new Date())).length;
    const focusMin = focus.reduce((s, x) => s + (x.actual_minutes || 0), 0);
    return { done, open, overdue, focusMin };
  }, [tasks, focus]);

  const habitStats = useMemo(
    () =>
      habits.map((h) => {
        const done = logs.filter((l) => l.habit_id === h.id && l.done).length;
        return { name: h.name, done, target: 30, pct: Math.min(100, Math.round((done / 30) * 100)) };
      }),
    [habits, logs],
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="h-24 animate-pulse rounded-3xl bg-muted" />
        <div className="h-64 animate-pulse rounded-3xl bg-muted" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <PageHeader
        eyebrow="Insights"
        title="Reports"
        description="Everything here is calculated from your own saved records, not estimates."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Completed", value: totals.done },
          { label: "Open tasks", value: totals.open },
          { label: "Overdue", value: totals.overdue },
          { label: "Focus minutes", value: totals.focusMin },
        ].map((s) => (
          <div key={s.label} className="surface rounded-2xl p-4">
            <p className="text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">{s.label}</p>
            <p className="mt-1 font-heading text-[22px]">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="surface rounded-3xl p-5 lg:col-span-2">
          <h2 className="mb-3 text-[15px] font-medium">Last 7 days</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily}>
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={11} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} width={24} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))", fontSize: 12 }} />
                <Bar dataKey="done" name="Tasks done" fill="#8FB9D5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface rounded-3xl p-5">
          <h2 className="mb-3 text-[15px] font-medium">Completed vs open</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { name: "Completed", value: totals.done },
                    { name: "Open", value: totals.open },
                  ]}
                  dataKey="value"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={3}
                >
                  {[0, 1].map((i) => (
                    <Cell key={i} fill={COLORS[i]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface rounded-3xl p-5 lg:col-span-2">
          <h2 className="mb-3 text-[15px] font-medium">Weekly completion</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weekly}>
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="week" tickLine={false} axisLine={false} fontSize={11} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} width={24} />
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Line type="monotone" dataKey="done" stroke="#8FB9D5" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface rounded-3xl p-5">
          <h2 className="mb-3 text-[15px] font-medium">Habit consistency</h2>
          <ul className="space-y-2.5">
            {habitStats.length === 0 ? (
              <li className="text-[12px] text-muted-foreground">No habits tracked yet.</li>
            ) : (
              habitStats.map((h) => (
                <li key={h.name}>
                  <div className="mb-1 flex justify-between text-[11.5px]">
                    <span className="truncate">{h.name}</span>
                    <span className="text-muted-foreground">{h.done} days</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-[hsl(var(--sky-muted))]" style={{ width: `${h.pct}%` }} />
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="surface rounded-3xl p-5">
          <h2 className="mb-3 text-[15px] font-medium">Focus time (minutes)</h2>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily}>
                <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={11} />
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="focusMin" fill="#DCE9E0" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="surface rounded-3xl p-5">
          <h2 className="mb-3 text-[15px] font-medium">Goal progress</h2>
          <ul className="space-y-2.5">
            {goals.length === 0 ? (
              <li className="text-[12px] text-muted-foreground">No goals yet.</li>
            ) : (
              goals.slice(0, 6).map((g) => (
                <li key={g.id}>
                  <div className="mb-1 flex justify-between text-[11.5px]">
                    <span className="truncate">{g.title}</span>
                    <span className="text-muted-foreground">{g.progress || 0}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-[hsl(var(--sky-muted))]" style={{ width: `${g.progress || 0}%` }} />
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}