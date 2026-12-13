const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useCallback, useEffect, useState } from "react";

import { useProfile } from "@/components/app/ProfileProvider";
import { dayKey, startOfDay, addDays, nextAnnual, daysUntil, isSameDay } from "@/lib/dates";

const EMPTY = {
  loading: true,
  stats: { todayTotal: 0, todayDone: 0, overdue: 0, weekDone: 0, habitStreak: 0, focusMinutes: 0 },
  todayTasks: [],
  upcoming: [],
  habits: [],
  goals: [],
  occasions: [],
  bills: [],
  unread: 0,
};

function streakFor(logs, habitId) {
  const set = new Set(logs.filter((l) => l.habit_id === habitId && l.done).map((l) => l.date));
  let streak = 0;
  let cursor = startOfDay(new Date());
  if (!set.has(dayKey(cursor))) cursor = addDays(cursor, -1);
  while (set.has(dayKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export default function useDashboard() {
  const { profile } = useProfile();
  const [state, setState] = useState(EMPTY);

  const load = useCallback(async () => {
    const today = new Date();
    const weekAgo = addDays(startOfDay(today), -7).toISOString();
    const [tasksRes, eventsRes, habitsRes, logsRes, goalsRes, occasionsRes, billsRes, focusRes, notifRes] =
      await Promise.all([
        db.entities.Task.filter({ status: { $ne: "archived" } }, { sort: "due_date", limit: 400 }),
        db.entities.CalendarEvent.filter({ start: { $gte: startOfDay(today).toISOString() } }, { sort: "start", limit: 50 }),
        db.entities.Habit.filter({ archived: false }, { sort: "created_date", limit: 100 }),
        db.entities.HabitLog.filter({ date: { $gte: dayKey(addDays(today, -60)) } }, { limit: 500 }),
        db.entities.Goal.filter({ status: "active" }, { sort: "target_date", limit: 20 }),
        db.entities.Occasion.list({ sort: "date", limit: 50 }),
        db.entities.Bill.filter({ paid: false }, { sort: "due_date", limit: 20 }),
        db.entities.FocusSession.filter({ completed: true, started_at: { $gte: startOfDay(today).toISOString() } }, { limit: 50 }),
        db.entities.AppNotification.filter({ read: false }, { limit: 50 }),
      ]);

    const tasks = tasksRes?.items ?? [];
    const events = eventsRes?.items ?? [];
    const habits = habitsRes?.items ?? [];
    const logs = logsRes?.items ?? [];
    const goals = goalsRes?.items ?? [];
    const occasions = occasionsRes?.items ?? occasionsRes ?? [];
    const bills = billsRes?.items ?? [];
    const focus = focusRes?.items ?? [];
    const unread = (notifRes?.items ?? []).length;

    const todayList = tasks.filter((t) => {
      if (t.status === "done") return isSameDay(t.completed_date || t.updated_date || today, today);
      if (t.my_day) return true;
      return t.due_date ? isSameDay(t.due_date, today) : false;
    });

    const todayDone = todayList.filter((t) => t.status === "done").length;
    const overdue = tasks.filter((t) => t.status !== "done" && t.due_date && new Date(t.due_date) < startOfDay(today)).length;
    const weekDone = tasks.filter((t) => t.status === "done" && t.completed_date && new Date(t.completed_date) >= new Date(weekAgo)).length;
    const focusMinutes = focus.reduce((sum, s) => sum + (s.actual_minutes || 0), 0);
    const bestStreak = habits.reduce((max, h) => Math.max(max, streakFor(logs, h.id)), 0);

    setState({
      loading: false,
      stats: { todayTotal: todayList.length, todayDone, overdue, weekDone, habitStreak: bestStreak, focusMinutes },
      todayTasks: todayList.slice(0, 8).map((t) => ({ ...t, done: t.status === "done" })),
      upcoming: events.slice(0, 4),
      habits: habits.slice(0, 4).map((h) => ({
        ...h,
        streak: streakFor(logs, h.id),
        done: logs.some((l) => l.habit_id === h.id && l.date === dayKey(today) && l.done),
      })),
      goals,
      occasions: occasions
        .map((o) => ({ ...o, next: nextAnnual(o.date) }))
        .filter((o) => o.next)
        .sort((a, b) => a.next - b.next)
        .slice(0, 2)
        .map((o) => ({ ...o, days: daysUntil(o.next) })),
      bills: bills.slice(0, 2).map((b) => ({ ...b, days: daysUntil(b.due_date) })),
      unread,
    });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, profile, reload: load };
}