import { Fragment } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { ONBOARDING_STEPS } from "./onboardingData";

/** Dotted-connector progress: numbers fill as steps complete, checks when done. */
export default function OnboardingProgress({ step, onJump }) {
  return (
    <div className="flex items-center" role="list" aria-label={`Step ${step + 1} of ${ONBOARDING_STEPS.length}`}>
      {ONBOARDING_STEPS.map((label, i) => {
        const done = i < step;
        const active = i === step;
        return (
          <Fragment key={label}>
            {i > 0 ? (
              <span className="relative mx-1 h-4 min-w-[6px] flex-1 sm:mx-1.5" aria-hidden="true">
                <span className="absolute inset-x-0 top-1/2 border-t-2 border-dotted border-border" />
                <span
                  className={cn(
                    "absolute left-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-[hsl(var(--sky-muted))] transition-[width] duration-500 ease-out",
                    i <= step ? "w-full" : "w-0",
                  )}
                />
              </span>
            ) : null}
            <button
              type="button"
              role="listitem"
              onClick={() => onJump?.(i)}
              disabled={i > step}
              aria-current={active ? "step" : undefined}
              aria-label={`Step ${i + 1}: ${label}`}
              className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-default"
            >
              <span
                className={cn(
                  "grid h-[30px] w-[30px] place-items-center rounded-full text-[12px] font-medium transition-all duration-300 sm:h-8 sm:w-8",
                  active && "scale-105 bg-[hsl(var(--sky-strong))] text-foreground ring-4 ring-[hsl(var(--sky))]",
                  done && "bg-[hsl(var(--sky-strong))] text-foreground",
                  !active && !done && "bg-[hsl(var(--sky))]/70 text-muted-foreground",
                )}
              >
                {done ? <Check className="h-4 w-4" strokeWidth={2.8} /> : i + 1}
              </span>
            </button>
          </Fragment>
        );
      })}
    </div>
  );
}