import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { MODULES, isModuleOn, toggleModule } from "./onboardingData";

/** The 14 planner modules as animated selection cards. Shared by onboarding and Settings. */
export default function ModulePicker({ value = [], onChange, className }) {
  return (
    <div className={cn("grid grid-cols-2 gap-2 sm:grid-cols-3", className)}>
      {MODULES.map((module) => {
        const on = isModuleOn(module, value);
        const Icon = module.icon;
        return (
          <button
            key={module.key}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(toggleModule(module, value))}
            className={cn(
              "group relative flex min-h-[74px] items-start gap-2.5 rounded-2xl border p-2.5 text-left transition-all duration-200 active:scale-[0.985]",
              on
                ? "border-[hsl(var(--sky-muted))]/70 bg-[hsl(var(--sky))] shadow-[0_10px_22px_-18px_rgba(52,58,64,0.55)]"
                : "border-border/70 bg-card/60 hover:border-[hsl(var(--sky-muted))]/50 hover:bg-card",
            )}
          >
            <span
              className={cn(
                "grid h-8 w-8 shrink-0 place-items-center rounded-xl transition-colors",
                on ? "bg-card text-[hsl(var(--accent-foreground))]" : "bg-muted text-muted-foreground",
              )}
            >
              <Icon className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <span className="min-w-0 pr-4">
              <span className="block text-[12.5px] font-medium leading-tight text-foreground">{module.label}</span>
              <span className="mt-1 block text-[10.5px] leading-tight text-muted-foreground">{module.blurb}</span>
            </span>
            <span
              className={cn(
                "absolute right-2 top-2 grid h-4 w-4 place-items-center rounded-full border transition-all duration-200",
                on
                  ? "border-transparent bg-[hsl(var(--sky-muted))] text-primary-foreground"
                  : "border-border bg-card",
              )}
              aria-hidden="true"
            >
              {on ? <Check className="h-2.5 w-2.5" strokeWidth={3.2} /> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}