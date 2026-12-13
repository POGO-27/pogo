import { Link } from "@tanstack/react-router";
import { ArrowRight, CalendarClock, Cake, Flame, ReceiptText, Target } from "lucide-react";
import Pogo from "@/components/pogo/Pogo";
import { Ring, SectionHead } from "@/components/common/Glass";
import TaskRow from "@/components/tasks/TaskRow";
import EmptyState from "@/components/common/EmptyState";
import { cn } from "@/lib/utils";

export function DashboardHero({ name, profile, stats, onQuickAdd }) {
  const hour = new Date().getHours();
  const part = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  const pct = stats.todayTotal ? Math.round((stats.todayDone / stats.todayTotal) * 100) : 0;
  const dateLabel = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <section className="glass-panel relative overflow-hidden rounded-[28px] p-5 sm:p-7">
      <div
        className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[hsl(var(--sky-strong))]/50 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11.5px] uppercase tracking-[0.18em] text-muted-foreground">{dateLabel}</p>
          <h1 className="mt-2 font-heading text-[26px] leading-tight text-foreground sm:text-[32px]">
            Good {part}, {name}.
          </h1>
          <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
            {pct === 100
              ? "Everything on today's list is done. Pogo is proud of you."
              : `${stats.todayDone} of ${stats.todayTotal} tasks done today. A little progress still counts.`}
          </p>
          <div className="mt-4 flex items-center gap-3">
            <Ring value={pct} size={56} />
            <div className="text-[12px] leading-relaxed text-muted-foreground">
              <p className="font-medium text-foreground">Today's progress</p>
              <p>{stats.overdue} overdue · {stats.weekDone} done this week</p>
            </div>
          </div>
        </div>
        <Pogo
          mood={pct === 100 ? "celebrate" : hour < 11 ? "wag" : hour >= 22 ? "sleep" : "idle"}
          size="lg"
          hidden={profile?.hide_pogo}
          className="shrink-0 scale-90 sm:scale-100"
        />
      </div>
    </section>
  );
}

export function DashboardStats({ stats }) {
  const items = [
    { label: "Today", value: `${stats.todayDone}/${stats.todayTotal}`, sub: "tasks completed" },
    { label: "Overdue", value: stats.overdue, sub: "need attention" },
    { label: "Streak", value: `${stats.habitStreak}d`, sub: "habit streak", icon: Flame },
    { label: "Focus", value: `${stats.focusMinutes}m`, sub: "focused today" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="surface rounded-2xl p-4">
          <p className="text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">{item.label}</p>
          <p className="mt-1.5 font-heading text-[22px] leading-none text-foreground">{item.value}</p>
          <p className="mt-1 text-[11.5px] text-muted-foreground">{item.sub}</p>
        </div>
      ))}
    </div>
  );
}

export function TodayPanel({ tasks, onToggle, onOpen, onAdd }) {
  return (
    <div className="surface rounded-3xl p-5">
      <SectionHead
        title="Today's tasks"
        hint={tasks.length ? "Tap a circle to complete" : undefined}
        action={
          <button onClick={onAdd} className="rounded-full bg-[hsl(var(--sky))] px-3 py-1.5 text-[11.5px] font-medium text-[hsl(var(--accent-foreground))] transition hover:brightness-95">
            Add task
          </button>
        }
      />
      {tasks.length === 0 ? (
        <EmptyState
          title="Your day is looking clear!"
          description="Nothing scheduled for today. Add a task or let Pogo relax with you."
          action={
            <button onClick={onAdd} className="rounded-full bg-[hsl(var(--sky))] px-4 py-2 text-[12.5px] font-medium">
              Add your first task
            </button>
          }
        />
      ) : (
        <div className="space-y-0.5">
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} onToggle={onToggle} onOpen={onOpen} />
          ))}
        </div>
      )}
      <Link to="/tasks" className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-[hsl(var(--sky-muted))] hover:underline">
        All tasks <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

export function UpcomingPanel({ events }) {
  return (
    <div className="surface rounded-3xl p-5">
      <SectionHead title="Coming up" action={<CalendarClock className="h-4 w-4 text-muted-foreground" />} />
      {events.length === 0 ? (
        <p className="py-6 text-center text-[12.5px] text-muted-foreground">No events scheduled yet.</p>
      ) : (
        <ul className="space-y-3">
          {events.map((event) => {
            const d = new Date(event.start);
            return (
              <li key={event.id} className="flex gap-3">
                <div className="flex w-11 shrink-0 flex-col items-center rounded-xl bg-[hsl(var(--sky))] py-1.5">
                  <span className="text-[10px] uppercase text-muted-foreground">
                    {d.toLocaleDateString("en-US", { month: "short" })}
                  </span>
                  <span className="font-heading text-[15px] leading-tight">{d.getDate()}</span>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] text-foreground">{event.title}</p>
                  <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                    {d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                    {event.location ? ` · ${event.location}` : ""}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function HabitsPanel({ habits, onToggle }) {
  return (
    <div className="surface rounded-3xl p-5">
      <SectionHead title="Habits" action={<Flame className="h-4 w-4 text-muted-foreground" />} />
      {habits.length === 0 ? (
        <p className="py-6 text-center text-[12.5px] text-muted-foreground">Start a routine and Pogo will cheer you on.</p>
      ) : (
        <ul className="space-y-2">
          {habits.map((habit) => (
            <li key={habit.id}>
              <button
                onClick={() => onToggle?.(habit)}
                className={cn(
                  "flex w-full items-center justify-between rounded-2xl border px-3 py-2.5 text-left transition",
                  habit.done
                    ? "border-[hsl(var(--sky-strong))] bg-[hsl(var(--sky))]/70"
                    : "border-border/70 hover:bg-[hsl(var(--sky))]/35",
                )}
              >
                <span className="truncate text-[13px] text-foreground">{habit.name}</span>
                <span className="ml-2 shrink-0 text-[11.5px] text-muted-foreground">{habit.streak}d</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function GoalsPanel({ goals }) {
  return (
    <div className="surface rounded-3xl p-5">
      <SectionHead title="Goal progress" action={<Target className="h-4 w-4 text-muted-foreground" />} />
      {goals.length === 0 ? (
        <p className="py-6 text-center text-[12.5px] text-muted-foreground">No goals yet. What would you love to reach?</p>
      ) : (
        <ul className="space-y-3.5">
          {goals.map((goal) => (
            <li key={goal.id}>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="truncate text-[13px] text-foreground">{goal.title}</span>
                <span className="text-[11.5px] text-muted-foreground">{goal.progress}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-[hsl(var(--sky-muted))]"
                  style={{ width: `${goal.progress}%`, transition: "width 0.7s cubic-bezier(0.22,1,0.36,1)" }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function RemindersPanel({ occasions, bills }) {
  return (
    <div className="surface rounded-3xl p-5">
      <SectionHead title="Dates & bills" />
      <ul className="space-y-2.5">
        {occasions.map((o) => (
          <li key={o.id} className="flex items-center gap-2.5 text-[13px]">
            <Cake className="h-4 w-4 shrink-0 text-[hsl(var(--sky-muted))]" />
            <span className="min-w-0 flex-1 truncate">{o.name}</span>
            <span className="shrink-0 text-[11.5px] text-muted-foreground">in {o.days}d</span>
          </li>
        ))}
        {bills.map((b) => (
          <li key={b.id} className="flex items-center gap-2.5 text-[13px]">
            <ReceiptText className="h-4 w-4 shrink-0 text-[hsl(var(--sky-muted))]" />
            <span className="min-w-0 flex-1 truncate">{b.name}</span>
            <span className="shrink-0 text-[11.5px] text-muted-foreground">${b.amount} · {b.days}d</span>
          </li>
        ))}
        {occasions.length === 0 && bills.length === 0 ? (
          <li className="py-4 text-center text-[12.5px] text-muted-foreground">Nothing due. Lovely.</li>
        ) : null}
      </ul>
    </div>
  );
}