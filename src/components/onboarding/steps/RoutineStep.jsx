import { Input } from "@/components/ui/input";
import { ChoiceCard, FieldLabel, StepHeading } from "../StepBits";
import { DAY_PARTS, REMINDER_STYLES, WEEKLY_PLANNING } from "../onboardingData";

export default function RoutineStep({ form, onChange }) {
  const set = (patch) => onChange(patch);

  return (
    <div>
      <StepHeading
        eyebrow="Your rhythm"
        title="When do you do your best thinking?"
        description="This shapes the blocks I suggest in My Day. Nothing is locked in."
      />

      <div className="mt-5 space-y-4">
        <div>
          <FieldLabel>Most productive part of the day</FieldLabel>
          <div className="flex gap-2">
            {DAY_PARTS.map((option) => (
              <ChoiceCard
                key={option.value}
                icon={option.icon}
                label={option.label}
                hint={option.hint}
                selected={form.productivity_time === option.value}
                onClick={() => set({ productivity_time: option.value })}
              />
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <FieldLabel hint="My Day">Daily planning time</FieldLabel>
            <Input
              type="time"
              value={form.planning_time}
              onChange={(event) => set({ planning_time: event.target.value })}
              className="rounded-2xl"
            />
          </label>
          <div>
            <FieldLabel hint="Weekly review">Plan the week on</FieldLabel>
            <div className="flex gap-2">
              {WEEKLY_PLANNING.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => set({ weekly_planning: option.value })}
                  aria-pressed={form.weekly_planning === option.value}
                  className={
                    "flex-1 rounded-2xl border px-2 py-2 text-center transition " +
                    (form.weekly_planning === option.value
                      ? "border-[hsl(var(--sky-muted))]/70 bg-[hsl(var(--sky))]"
                      : "border-border/70 bg-card/60 hover:bg-card")
                  }
                >
                  <span className="block text-[11.5px] font-medium text-foreground">{option.label}</span>
                  <span className="mt-0.5 block text-[10px] leading-tight text-muted-foreground">{option.hint}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <FieldLabel>How much should I nudge you?</FieldLabel>
          <div className="flex gap-2">
            {REMINDER_STYLES.map((option) => (
              <ChoiceCard
                key={option.value}
                label={option.label}
                hint={option.hint}
                selected={form.reminder_style === option.value}
                onClick={() => set({ reminder_style: option.value })}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}