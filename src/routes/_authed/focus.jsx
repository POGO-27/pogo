import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Timer, Play, Pause, RotateCcw, Coffee, Brain,
  CheckCircle2, Clock, Settings2, History,
} from "lucide-react";
import { toast } from "sonner";

import { db } from "@/lib/db";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/focus")({
  head: () => ({ meta: [{ title: "Focus Mode · Pogo" }] }),
  component: FocusPage,
});

const MODES = [
  { id: "focus", label: "Focus", icon: Brain, color: "text-[hsl(var(--sky-muted))]" },
  { id: "break", label: "Short break", icon: Coffee, color: "text-emerald-600" },
  { id: "long", label: "Long break", icon: Coffee, color: "text-violet-500" },
];

const DEFAULTS = { focus: 25, break: 5, long: 15 };

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function FocusPage() {
  const [mode, setMode] = useState("focus");
  const [durations, setDurations] = useState(DEFAULTS);
  const [remaining, setRemaining] = useState(DEFAULTS.focus * 60);
  const [running, setRunning] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [completion, setCompletion] = useState(null);

  const startedAtRef = useRef(null);
  const savedCompletionRef = useRef(null);

  const duration = durations[mode] * 60;
  const progress = duration > 0 ? ((duration - remaining) / duration) * 100 : 0;
  const activeMode = MODES.find((item) => item.id === mode);

  const loadHistory = useCallback(async () => {
    try {
      const result = await db.entities.FocusSession.filter(
        {},
        { sort: "-started_at", limit: 8 },
      );
      setSessions(result?.items ?? result ?? []);
    } catch (error) {
      console.error("Could not load focus history:", error);
    }
  }, []);

  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        const result = await db.entities.Profile.filter({}, { limit: 1 });
        const profiles = result?.items ?? result ?? [];
        const profile = profiles[0] || {};

        if (!alive) return;

        const next = {
          focus: Math.min(120, Math.max(1, Number(profile.focus_minutes) || 25)),
          break: Math.min(60, Math.max(1, Number(profile.break_minutes) || 5)),
          long: Math.min(90, Math.max(1, Number(profile.long_break_minutes) || 15)),
        };

        setDurations(next);
        setRemaining(next.focus * 60);
        await loadHistory();
      } catch (error) {
        console.error("Could not load focus settings:", error);
        if (alive) toast.error("Could not load your focus settings.");
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => { alive = false; };
  }, [loadHistory]);

  useEffect(() => {
    if (!running) return undefined;

    const interval = setInterval(() => {
      setRemaining((current) => {
        if (current <= 1) {
          setRunning(false);
          setCompletion({
            id: `${Date.now()}-${mode}`,
            mode,
            startedAt: startedAtRef.current,
            plannedMinutes: durations[mode],
          });
          return 0;
        }

        return current - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [running, mode, durations]);

  useEffect(() => {
    if (!completion || savedCompletionRef.current === completion.id) return;

    savedCompletionRef.current = completion.id;

    async function finishSession() {
      if (completion.mode === "focus") {
        setSaving(true);

        try {
          await db.entities.FocusSession.create({
            started_at: new Date(completion.startedAt || Date.now()).toISOString(),
            ended_at: new Date().toISOString(),
            actual_minutes: completion.plannedMinutes,
            planned_minutes: completion.plannedMinutes,
            session_type: "focus",
            completed: true,
          });

          toast.success("Focus session completed! Great work.");
          await loadHistory();
        } catch (error) {
          console.error("Could not save focus session:", error);
          toast.error("Session finished, but could not save its history.");
        } finally {
          setSaving(false);
        }
      } else {
        toast.success("Break completed. Ready for another session?");
      }
    }

    finishSession();
  }, [completion, loadHistory]);

  const selectMode = (nextMode) => {
    if (running) return;

    setMode(nextMode);
    setRemaining(durations[nextMode] * 60);
    setCompletion(null);
    startedAtRef.current = null;
  };

  const start = () => {
    if (remaining <= 0) {
      setRemaining(duration);
      setCompletion(null);
      startedAtRef.current = Date.now();
    } else if (!startedAtRef.current) {
      startedAtRef.current = Date.now();
    }

    setRunning(true);
  };

  const reset = () => {
    setRunning(false);
    setRemaining(duration);
    setCompletion(null);
    startedAtRef.current = null;
  };

  const changeDuration = async (key, value) => {
    const minutes = Math.min(120, Math.max(1, Number(value) || DEFAULTS[key]));

    setDurations((current) => ({ ...current, [key]: minutes }));

    if (!running && mode === key) {
      setRemaining(minutes * 60);
    }

    try {
      const result = await db.entities.Profile.filter({}, { limit: 1 });
      const profiles = result?.items ?? result ?? [];

      if (profiles[0]) {
        await db.entities.Profile.update(profiles[0].id, {
          [`${key === "focus" ? "focus" : key === "break" ? "break" : "long_break"}_minutes`]: minutes,
        });
      }
    } catch (error) {
      console.error("Could not save focus duration:", error);
      toast.error("Could not save this duration.");
    }
  };

  const todayCount = useMemo(() => {
    const today = new Date().toDateString();
    return sessions.filter((session) => {
      return session.session_type === "focus" &&
        session.started_at &&
        new Date(session.started_at).toDateString() === today;
    }).length;
  }, [sessions]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="h-20 animate-pulse rounded-3xl bg-muted" />
        <div className="h-96 animate-pulse rounded-3xl bg-muted" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5">
      <PageHeader
        eyebrow="MAKE SPACE FOR WHAT MATTERS"
        title="Focus Mode"
        description="One thing at a time. Take a breath, settle in, and make progress."
      />

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <section className="surface rounded-3xl p-5 sm:p-8">
          <div className="mb-7 flex flex-wrap justify-center gap-2">
            {MODES.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => selectMode(item.id)}
                  disabled={running}
                  className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-[12px] font-medium transition ${
                    mode === item.id
                      ? "bg-foreground text-background shadow-sm"
                      : "bg-muted/70 text-muted-foreground hover:bg-muted"
                  } disabled:cursor-not-allowed`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="mx-auto flex max-w-[310px] flex-col items-center">
            <div className="relative aspect-square w-full">
              <svg viewBox="0 0 240 240" className="h-full w-full -rotate-90">
                <circle
                  cx="120" cy="120" r="104"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-muted/60"
                />
                <circle
                  cx="120" cy="120" r="104"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 104}
                  strokeDashoffset={2 * Math.PI * 104 * (1 - progress / 100)}
                  className={activeMode.color}
                  style={{ transition: "stroke-dashoffset 0.8s linear" }}
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  {running ? "IN SESSION" : remaining === 0 ? "COMPLETED" : activeMode.label}
                </p>
                <div className="font-mono text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl">
                  {formatTime(remaining)}
                </div>
                <p className="mt-3 text-[12px] text-muted-foreground">
                  {running ? "Stay with it. You've got this." :
                    remaining === 0 ? "Well done!" : "Ready when you are"}
                </p>
              </div>
            </div>

            <div className="mt-7 flex w-full items-center justify-center gap-3">
              <Button
                onClick={running ? () => setRunning(false) : start}
                className="h-12 min-w-36 rounded-full px-7"
              >
                {running ? (
                  <><Pause className="mr-2 h-4 w-4" /> Pause</>
                ) : (
                  <><Play className="mr-2 h-4 w-4" /> {remaining === 0 ? "Start again" : "Start"}</>
                )}
              </Button>

              <Button
                variant="outline"
                onClick={reset}
                className="h-12 w-12 rounded-full p-0"
                aria-label="Reset timer"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>

            {completion ? (
              <div className="mt-5 flex items-center gap-2 text-sm text-emerald-600">
                <CheckCircle2 className="h-4 w-4" />
                {saving ? "Saving your session…" : "Session completed"}
              </div>
            ) : null}
          </div>

          <div className="mt-8 border-t border-border/70 pt-5 text-center">
            <p className="text-[12px] text-muted-foreground">
              {mode === "focus"
                ? "Put distractions aside and give one task your full attention."
                : "Step away from your work. Stretch, hydrate, and recharge."}
            </p>
          </div>
        </section>

        <div className="space-y-5">
          <section className="surface rounded-3xl p-5">
            <div className="mb-4 flex items-center gap-2">
              <Settings2 className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-[14px] font-semibold">Timer settings</h2>
            </div>

            <p className="mb-4 text-[11.5px] text-muted-foreground">
              Customize your session lengths. Changes are saved to your account.
            </p>

            <div className="space-y-4">
              {[
                { key: "focus", label: "Focus session" },
                { key: "break", label: "Short break" },
                { key: "long", label: "Long break" },
              ].map((item) => (
                <label key={item.key} className="flex items-center justify-between gap-3">
                  <span className="text-[12.5px]">{item.label}</span>
                  <span className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      max="120"
                      value={durations[item.key]}
                      disabled={running}
                      onChange={(event) => {
                        const value = Number(event.target.value);
                        if (value >= 1 && value <= 120) {
                          setDurations((current) => ({ ...current, [item.key]: value }));
                          if (mode === item.key) setRemaining(value * 60);
                        }
                      }}
                      onBlur={(event) => changeDuration(item.key, event.target.value)}
                      className="h-9 w-16 rounded-xl border border-border bg-background px-2 text-center text-sm tabular-nums"
                    />
                    <span className="text-[11px] text-muted-foreground">min</span>
                  </span>
                </label>
              ))}
            </div>
          </section>

          <section className="surface rounded-3xl p-5">
            <div className="mb-4 flex items-center gap-2">
              <History className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-[14px] font-semibold">Your focus activity</h2>
            </div>

            <div className="mb-4 rounded-2xl bg-muted/60 p-4">
              <p className="text-[11px] text-muted-foreground">Completed focus sessions today</p>
              <p className="mt-1 text-3xl font-semibold tabular-nums">{todayCount}</p>
            </div>

            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Recent sessions
            </h3>

            {sessions.length === 0 ? (
              <div className="py-5 text-center">
                <Clock className="mx-auto mb-2 h-6 w-6 text-muted-foreground/60" />
                <p className="text-[12px] text-muted-foreground">Your completed sessions will appear here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {sessions.slice(0, 6).map((session) => (
                  <div key={session.id} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[12px] font-medium">Focus session</p>
                      <p className="text-[10.5px] text-muted-foreground">
                        {session.started_at
                          ? new Date(session.started_at).toLocaleDateString([], {
                              month: "short", day: "numeric",
                            })
                          : "Completed"}
                      </p>
                    </div>
                    <span className="shrink-0 text-[12px] font-medium tabular-nums">
                      {session.actual_minutes || session.planned_minutes || 0} min
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
