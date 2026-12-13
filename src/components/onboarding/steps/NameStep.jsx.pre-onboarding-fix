import { Input } from "@/components/ui/input";
import { StepHeading } from "../StepBits";

export default function NameStep({ name, onChange, error }) {
  return (
    <div>
      <StepHeading
        eyebrow="About you"
        title="First, what should I call you?"
        description="Pogo uses it for greetings and the odd bit of encouragement. Nothing else."
      />

      <div className="mt-5 max-w-sm">
        <Input
          value={name}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Alex"
          autoComplete="given-name"
          aria-label="Your name"
          aria-invalid={!!error}
          className="h-12 rounded-2xl bg-card/80 text-[15px]"
        />
        {error ? (
          <p className="mt-2 text-[11.5px] text-destructive" role="alert">
            {error}
          </p>
        ) : (
          <p className="mt-2 text-[11px] text-muted-foreground">A first name is plenty.</p>
        )}
      </div>

      <div className="mt-5 flex items-center gap-2 rounded-2xl bg-[hsl(var(--sky))]/70 px-3.5 py-2.5">
        <span className="text-[16px] leading-none">🐾</span>
        <p className="text-[11.5px] leading-relaxed text-muted-foreground">
          This name stays on this device account. You can change it any time in Settings.
        </p>
      </div>
    </div>
  );
}