import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";

export function StepHeading({ eyebrow, title, description, className }) {
  return (
    <div className={cn("min-w-0", className)}>
      {eyebrow ? (
        <p className="text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">{eyebrow}</p>
      ) : null}
      <h2 className="mt-1.5 font-heading text-[22px] leading-[1.15] text-foreground sm:text-[26px]">{title}</h2>
      {description ? (
        <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
    </div>
  );
}

export function FieldLabel({ children, hint }) {
  return (
    <span className="mb-1.5 flex items-baseline justify-between gap-2">
      <span className="text-[11.5px] font-medium text-muted-foreground">{children}</span>
      {hint ? <span className="text-[10.5px] text-muted-foreground/80">{hint}</span> : null}
    </span>
  );
}

export function ChoiceCard({ icon: Icon, label, hint, selected, onClick, className }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "flex min-w-0 flex-1 flex-col items-start gap-1 rounded-2xl border p-3 text-left transition-all duration-200 active:scale-[0.985]",
        selected
          ? "border-[hsl(var(--sky-muted))]/70 bg-[hsl(var(--sky))] shadow-[0_10px_22px_-18px_rgba(52,58,64,0.55)]"
          : "border-border/70 bg-card/60 hover:border-[hsl(var(--sky-muted))]/50 hover:bg-card",
        className,
      )}
    >
      {Icon ? (
        <span
          className={cn(
            "grid h-7 w-7 place-items-center rounded-lg transition-colors",
            selected ? "bg-card text-[hsl(var(--accent-foreground))]" : "bg-muted text-muted-foreground",
          )}
        >
          <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
        </span>
      ) : null}
      <span className="text-[12.5px] font-medium leading-tight text-foreground">{label}</span>
      {hint ? <span className="text-[10.5px] leading-tight text-muted-foreground">{hint}</span> : null}
    </button>
  );
}

export function ToggleRow({ label, hint, checked, onCheckedChange, action, disabled }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-2xl border border-border/70 bg-card/60 px-3.5 py-3">
      <div className="min-w-0">
        <p className="text-[12.5px] font-medium text-foreground">{label}</p>
        {hint ? <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{hint}</p> : null}
        {action ? <div className="mt-2">{action}</div> : null}
      </div>
      <Switch checked={!!checked} onCheckedChange={onCheckedChange} disabled={disabled} className="mt-0.5 shrink-0" />
    </div>
  );
}