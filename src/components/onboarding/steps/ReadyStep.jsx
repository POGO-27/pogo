import { useEffect, useMemo } from "react";
import confetti from "canvas-confetti";
import { CalendarDays, CheckSquare, Flame, Timer } from "lucide-react";
import { MODULES, isModuleOn } from "../onboardingData";

export default function ReadyStep({ name, modules = [] }) {
  const firstName = (name || "friend").split(" ")[0];
  const chosen = useMemo(() => MODULES.filter((module) => isModuleOn(module, modules)), [modules]);
  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  useEffect(() => {
    const reduce =
      typeof window === "undefined" ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.reduceMotion === "true";
    if (reduce) return undefined;

    const timer = setTimeout(() => {
      confetti({
        particleCount: 55,
        spread: 60,
        startVelocity: 32,
        origin: { y: 0.6 },
        scalar: 0.8,
        colors: ["#CFE4F7", "#B6D4F0", "#FBF2E2", "#FFFBF3"],
        disableForReducedMotion: true,
      });
    }, 280);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div>
      <p className="text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">All set</p>
      <h2 className="mt-1.5 font-heading text-[26px] leading-[1.1] text-foreground sm:text-[30px]">
        Your planner is ready, {firstName}!
      </h2>
      <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">
        Let&apos;s make every day a little easier. Here is the shape of your new home screen.
      </p>

      <div className="mt-4 overflow-hidden rounded-3xl border border-border/70 bg-card/85 shadow-[var(--shadow-soft)]">
        <div className="flex items-center justify-between gap-3 border-b border-border/60 bg-[hsl(var(--sky))]/60 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate font-heading text-[16px] text-foreground">Good morning, {firstName}.</p>
            <p className="mt-0.5 text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">{today}</p>
          </div>
          <CalendarDays className="h-4 w-4 shrink-0 text-[hsl(var(--sky-muted))]" />
        </div>

        <div className="grid grid-cols-3 gap-2 p-3">
          {[
            { icon: CheckSquare, label: "Today", value: "0/0" },
            { icon: Flame, label: "Streak", value: "0d" },
            { icon: Timer, label: "Focus", value: "0m" },
          ].map((tile) => (
            <div key={tile.label} className="rounded-2xl bg-[hsl(var(--sky))]/45 px-2.5 py-2">
              <tile.icon className="h-3.5 w-3.5 text-[hsl(var(--sky-muted))]" />
              <p className="mt-1 font-heading text-[16px] leading-none text-foreground">{tile.value}</p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">{tile.label}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5 border-t border-border/60 px-3 py-3">
          {chosen.slice(0, 6).map((module) => (
            <span
              key={module.key}
              className="rounded-full bg-[hsl(var(--sky))] px-2.5 py-1 text-[10.5px] font-medium text-[hsl(var(--accent-foreground))]"
            >
              {module.label}
            </span>
          ))}
          {chosen.length > 6 ? (
            <span className="rounded-full bg-muted px-2.5 py-1 text-[10.5px] text-muted-foreground">
              +{chosen.length - 6} more
            </span>
          ) : null}
          {chosen.length === 0 ? (
            <span className="text-[11px] text-muted-foreground">You can add modules any time in Settings.</span>
          ) : null}
        </div>
      </div>
    </div>
  );
}