import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { ChoiceCard, FieldLabel, StepHeading } from "../StepBits";
import { CALENDAR_VIEWS, DATE_FORMATS, TIMEZONES } from "../onboardingData";

export default function PersonalizeStep({ form, onChange, suggestedTimezone }) {
  const set = (patch) => onChange(patch);

  return (
    <div>
      <StepHeading
        eyebrow="Your region"
        title="Where in the world are you?"
        description="I'll keep your dates, weeks and reminders lined up with your day."
      />

      <div className="mt-5 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <FieldLabel>Country</FieldLabel>
            <Input
              value={form.country}
              onChange={(event) => set({ country: event.target.value })}
              placeholder="United States"
              className="rounded-2xl"
            />
          </label>

          <div>
            <FieldLabel hint={suggestedTimezone && form.timezone !== suggestedTimezone ? "detected" : undefined}>
              Time zone
            </FieldLabel>
            <Select value={form.timezone} onValueChange={(value) => set({ timezone: value })}>
              <SelectTrigger className="rounded-2xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[...new Set([form.timezone, suggestedTimezone, ...TIMEZONES].filter(Boolean))].map((zone) => (
                  <SelectItem key={zone} value={zone}>
                    {zone}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {suggestedTimezone && form.timezone !== suggestedTimezone ? (
              <button
                type="button"
                onClick={() => set({ timezone: suggestedTimezone })}
                className="mt-1.5 text-[11px] text-[hsl(var(--sky-muted))] underline-offset-2 hover:underline"
              >
                Use {suggestedTimezone}
              </button>
            ) : null}
          </div>
        </div>

        <div>
          <FieldLabel hint="Calendar and weekly reviews">Week starts on</FieldLabel>
          <div className="flex gap-2">
            {[
              { value: "monday", label: "Monday" },
              { value: "sunday", label: "Sunday" },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => set({ week_start: option.value })}
                aria-pressed={form.week_start === option.value}
                className={cn(
                  "flex-1 rounded-full border px-3 py-2 text-[12.5px] transition",
                  form.week_start === option.value
                    ? "border-[hsl(var(--sky-muted))]/70 bg-[hsl(var(--sky))] font-medium text-foreground"
                    : "border-border/70 bg-card/60 text-muted-foreground hover:bg-card",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <FieldLabel>Date format</FieldLabel>
          <div className="grid grid-cols-3 gap-2">
            {DATE_FORMATS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => set({ date_format: option.value })}
                aria-pressed={form.date_format === option.value}
                className={cn(
                  "rounded-2xl border px-2 py-2 text-center transition",
                  form.date_format === option.value
                    ? "border-[hsl(var(--sky-muted))]/70 bg-[hsl(var(--sky))]"
                    : "border-border/70 bg-card/60 hover:bg-card",
                )}
              >
                <span className="block text-[11px] text-muted-foreground">{option.label}</span>
                <span className="mt-0.5 block text-[11.5px] font-medium text-foreground">{option.sample}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <FieldLabel>Calendar opens on</FieldLabel>
          <div className="flex gap-2">
            {CALENDAR_VIEWS.map((option) => (
              <ChoiceCard
                key={option.value}
                label={option.label}
                hint={option.hint}
                selected={form.calendar_view === option.value}
                onClick={() => set({ calendar_view: option.value })}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}