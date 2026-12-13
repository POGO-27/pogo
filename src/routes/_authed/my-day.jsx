const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Plus, Trash2, Sunrise, Sun, Moon, ArrowRight, Timer } from "lucide-react";

import { toast } from "sonner";
import PageHeader from "@/components/common/PageHeader";
import TaskRow from "@/components/tasks/TaskRow";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Ring } from "@/components/common/Glass";
import { dayKey, isSameDay, startOfDay } from "@/lib/dates";
import { toggleTaskComplete } from "@/lib/tasks";
import { cn } from "@/lib/utils";
import Pogo from "@/components/pogo/Pogo";

export const Route = createFileRoute("/_authed/my-day")({
  head: () => ({ meta: [{ title: "My Day · Pogo" }] }),
  component: MyDayPage,
});

const PERIODS = [
  { key: "morning", label: "Morning", icon: Sunrise },
  { key: "afternoon", label: "Afternoon", icon: Sun },
  { key: "evening", label: "Evening", icon: Moon },
];

function MyDayPage() {
  const today = dayKey();
  const [plan, setPlan] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [planRes, taskRes] = await Promise.all([
        db.entities.DayPlan.filter({ date: today }, { limit: 1 }),
        db.entities.Task.filter({ status: { $ne: "archived" } }, { sort: "due_date", limit: 300 }),
      ]);
      const rows = planRes?.items ?? planRes ?? [];
      if (rows.length) setPlan(rows[0]);
      else {
        const created = await db.entities.DayPlan.create({ date: today, priorities: [], blocks: [], checklist: [] });
        setPlan(created);
      }
      setTasks(taskRes?.items ?? []);
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (patch) => {
    if (!plan) return;
    setSaving(true);
    try {
      const next = { ...plan, ...patch };
      setPlan(next);
      await db.entities.DayPlan.update(plan.id, patch);
    } finally {
      setSaving(false);
    }
  };

  const todayTasks = useMemo(
    () => tasks.filter((t) => t.my_day || (t.due_date && isSameDay(t.due_date, new Date()))),
    [tasks],
  );
  const yesterdayOpen = useMemo(
    () => tasks.filter((t) => t.status !== "done" && t.due_date && new Date(t.due_date) < startOfDay(new Date())),
    [tasks],
  );

  const doneCount = todayTasks.filter((t) => t.status === "done").length;
  const pct = todayTasks.length ? Math.round((doneCount / todayTasks.length) * 100) : 0;

  const addPriority = async () => {
    if ((plan.priorities || []).length >= 3) {
      toast.message("Three priorities is the sweet spot. Clear one first.");
      return;
    }
    await save({ priorities: [...(plan.priorities || []), { id: crypto.randomUUID(), text: "", done: false }] });
  };

  const setPriority = (id, patch) =>
    save({ priorities: (plan.priorities || []).map((p) => (p.id === id ? { ...p, ...patch } : p)) });

  const addBlock = (period) =>
    save({ blocks: [...(plan.blocks || []), { id: crypto.randomUUID(), period, start: "09:00", end: "10:00", title: "" }] });

  const toggleTask = async (task) => {
    await toggleTaskComplete(task);
    load();
  };

  if (loading || !plan) {
    return (
      <div className="mx-auto max-w-5xl space-y-3">
        <div className="h-24 animate-pulse rounded-3xl bg-muted" />
        <div className="h-64 animate-pulse rounded-3xl bg-muted" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <PageHeader
        eyebrow={new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
        title="My Day"
        description="Shape today around what matters most, then close it out with a short reflection."
        action={
          <div className="flex items-center gap-2">
            <Ring value={pct} size={46} />
            <span className="text-[11.5px] text-muted-foreground">{saving ? "Saving…" : "Saved"}</span>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <section className="surface rounded-3xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[15px] font-medium">Today's three priorities</h2>
              <Button variant="ghost" size="sm" className="rounded-full" onClick={addPriority}>
                <Plus className="mr-1 h-3.5 w-3.5" /> Add
              </Button>
            </div>
            {(plan.priorities || []).length === 0 ? (
              <p className="py-4 text-center text-[12.5px] text-muted-foreground">
                Pick up to three things that would make today feel complete.
              </p>
            ) : (
              <ul className="space-y-2">
                {plan.priorities.map((p, i) => (
                  <li key={p.id} className="flex items-center gap-2">
                    <button
                      onClick={() => setPriority(p.id, { done: !p.done })}
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                        p.done ? "border-[hsl(var(--sky-muted))] bg-[hsl(var(--sky-muted))] text-white" : "border-border",
                      )}
                      aria-label="Toggle priority"
                    >
                      {p.done ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                    </button>
                    <Input
                      value={p.text}
                      onChange={(e) => setPriority(p.id, { text: e.target.value })}
                      placeholder={`Priority ${i + 1}`}
                      className={cn("h-9 rounded-full border-transparent bg-muted/60", p.done && "line-through opacity-60")}
                    />
                    <button
                      onClick={() => save({ priorities: plan.priorities.filter((x) => x.id !== p.id) })}
                      className="text-muted-foreground hover:text-destructive"
                      aria-label="Remove priority"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="surface rounded-3xl p-5">
            <h2 className="mb-3 text-[15px] font-medium">Time blocks</h2>
            <div className="space-y-4">
              {PERIODS.map((period) => {
                const blocks = (plan.blocks || []).filter((b) => b.period === period.key);
                return (
                  <div key={period.key}>
                    <div className="mb-2 flex items-center gap-2">
                      <period.icon className="h-4 w-4 text-[hsl(var(--sky-muted))]" />
                      <p className="text-[12.5px] font-medium text-foreground">{period.label}</p>
                      <button onClick={() => addBlock(period.key)} className="ml-auto text-[11.5px] text-muted-foreground hover:text-foreground">
                        + block
                      </button>
                    </div>
                    {blocks.length === 0 ? (
                      <p className="rounded-2xl border border-dashed border-border/70 px-3 py-2 text-[11.5px] text-muted-foreground">
                        Open
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {blocks.map((b) => (
                          <li key={b.id} className="flex items-center gap-1.5">
                            <input
                              type="time"
                              value={b.start}
                              onChange={(e) =>
                                save({ blocks: plan.blocks.map((x) => (x.id === b.id ? { ...x, start: e.target.value } : x)) })
                              }
                              className="w-[86px] rounded-full border border-border bg-background px-2 py-1 text-[11.5px]"
                            />
                            <span className="text-[11px] text-muted-foreground">to</span>
                            <input
                              type="time"
                              value={b.end}
                              onChange={(e) =>
                                save({ blocks: plan.blocks.map((x) => (x.id === b.id ? { ...x, end: e.target.value } : x)) })
                              }
                              className="w-[86px] rounded-full border border-border bg-background px-2 py-1 text-[11.5px]"
                            />
                            <Input
                              value={b.title}
                              onChange={(e) =>
                                save({ blocks: plan.blocks.map((x) => (x.id === b.id ? { ...x, title: e.target.value } : x)) })
                              }
                              placeholder="What happens here?"
                              className="h-8 rounded-full text-[12px]"
                            />
                            <button
                              onClick={() => save({ blocks: plan.blocks.filter((x) => x.id !== b.id) })}
                              className="text-muted-foreground hover:text-destructive"
                              aria-label="Remove block"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="surface rounded-3xl p-5">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[15px] font-medium">Daily checklist</h2>
              <Button
                variant="ghost"
                size="sm"
                className="rounded-full"
                onClick={() => save({ checklist: [...(plan.checklist || []), { id: crypto.randomUUID(), text: "", done: false }] })}
              >
                <Plus className="mr-1 h-3.5 w-3.5" /> Add
              </Button>
            </div>
            {(plan.checklist || []).length === 0 ? (
              <p className="py-3 text-[12.5px] text-muted-foreground">Small recurring things: water, meds, inbox zero, stretch.</p>
            ) : (
              <ul className="space-y-1.5">
                {plan.checklist.map((c) => (
                  <li key={c.id} className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        save({ checklist: plan.checklist.map((x) => (x.id === c.id ? { ...x, done: !x.done } : x)) })
                      }
                      className={cn(
                        "flex h-4.5 w-4.5 h-[18px] w-[18px] items-center justify-center rounded-full border",
                        c.done ? "border-[hsl(var(--sky-muted))] bg-[hsl(var(--sky-muted))] text-white" : "border-border",
                      )}
                      aria-label="Toggle item"
                    >
                      {c.done ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
                    </button>
                    <Input
                      value={c.text}
                      onChange={(e) => save({ checklist: plan.checklist.map((x) => (x.id === c.id ? { ...x, text: e.target.value } : x)) })}
                      placeholder="Checklist item"
                      className={cn("h-8 rounded-full border-transparent bg-muted/50 text-[12.5px]", c.done && "line-through opacity-60")}
                    />
                    <button
                      onClick={() => save({ checklist: plan.checklist.filter((x) => x.id !== c.id) })}
                      className="text-muted-foreground hover:text-destructive"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-4">
          <section className="surface rounded-3xl p-5">
            <h2 className="mb-2 text-[15px] font-medium">Today's tasks</h2>
            {todayTasks.length === 0 ? (
              <div className="flex flex-col items-center py-4">
                <Pogo size="sm" mood="sleep" />
                <p className="mt-2 text-center text-[12px] text-muted-foreground">Nothing scheduled. Enjoy the space.</p>
              </div>
            ) : (
              <div className="space-y-0.5">
                {todayTasks.slice(0, 8).map((t) => (
                  <TaskRow key={t.id} task={{ ...t, done: t.status === "done" }} onToggle={toggleTask} compact />
                ))}
              </div>
            )}
          </section>

          {yesterdayOpen.length > 0 ? (
            <section className="surface rounded-3xl p-5">
              <h2 className="mb-1 text-[15px] font-medium">Unfinished</h2>
              <p className="mb-3 text-[11.5px] text-muted-foreground">Move what still matters into today.</p>
              <ul className="space-y-2">
                {yesterdayOpen.slice(0, 5).map((t) => (
                  <li key={t.id} className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-[12.5px]">{t.title}</span>
                    <button
                      onClick={async () => {
                        await db.entities.Task.update(t.id, { due_date: new Date().toISOString(), my_day: true });
                        toast.success("Moved to today");
                        load();
                      }}
                      className="rounded-full bg-[hsl(var(--sky))] p-1.5"
                      aria-label="Move to today"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="surface rounded-3xl p-5">
            <h2 className="mb-2 text-[15px] font-medium">End of day reflection</h2>
            <Textarea
              value={plan.reflection || ""}
              onChange={(e) => setPlan({ ...plan, reflection: e.target.value })}
              onBlur={() => save({ reflection: plan.reflection || "" })}
              rows={4}
              placeholder="What went well? What would you do differently?"
              className="rounded-2xl text-[12.5px]"
            />
            <div className="mt-3 flex flex-wrap gap-1.5">
              {["Calm", "Focused", "Tired", "Proud"].map((m) => (
                <button
                  key={m}
                  onClick={() => save({ mood: m })}
                  className={cn(
                    "rounded-full px-3 py-1 text-[11.5px]",
                    plan.mood === m ? "bg-[hsl(var(--primary))] text-primary-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-3xl bg-[hsl(var(--sky))] p-5">
            <div className="flex items-center gap-2">
              <Timer className="h-4 w-4" />
              <p className="text-[12.5px] font-medium">End-of-day summary</p>
            </div>
            <p className="mt-2 text-[12.5px] leading-relaxed text-foreground/80">
              {doneCount} of {todayTasks.length} tasks done.{" "}
              {(plan.priorities || []).filter((p) => p.done).length} of {(plan.priorities || []).length} priorities completed.
              {pct === 100 ? " A clean sweep. Pogo is proud of you." : " Whatever you finished today counts."}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}