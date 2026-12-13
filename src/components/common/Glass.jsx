import { cn } from "@/lib/utils";

export function GlassCard({ className, children, as: Tag = "div", ...rest }) {
  return (
    <Tag className={cn("glass-panel rounded-3xl p-5", className)} {...rest}>
      {children}
    </Tag>
  );
}

export function Panel({ className, children, ...rest }) {
  return (
    <div className={cn("surface p-5", className)} {...rest}>
      {children}
    </div>
  );
}

export function SectionHead({ title, action, hint, className }) {
  return (
    <div className={cn("mb-4 flex items-start justify-between gap-3", className)}>
      <div>
        <h2 className="text-[17px] font-medium text-foreground">{title}</h2>
        {hint ? <p className="mt-0.5 text-[12.5px] text-muted-foreground">{hint}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Pill({ children, tone = "sky", className }) {
  const tones = {
    sky: "bg-[hsl(var(--sky))] text-[hsl(var(--accent-foreground))]",
    sage: "bg-[hsl(var(--sage))] text-foreground/80",
    outline: "border border-border text-muted-foreground",
    muted: "bg-muted text-muted-foreground",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium leading-none",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatTile({ label, value, sub, icon: Icon, tone = "sky" }) {
  const tones = {
    sky: "bg-[hsl(var(--sky))]",
    sage: "bg-[hsl(var(--sage))]",
    plain: "bg-muted",
  };
  return (
    <div className="surface flex flex-col gap-3 rounded-3xl p-4">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-medium uppercase tracking-[0.08em] text-muted-foreground">{label}</span>
        {Icon ? (
          <span className={cn("flex h-8 w-8 items-center justify-center rounded-full", tones[tone])}>
            <Icon className="h-4 w-4 text-foreground/70" strokeWidth={1.7} />
          </span>
        ) : null}
      </div>
      <div>
        <div className="font-heading text-[26px] leading-none text-foreground">{value}</div>
        {sub ? <p className="mt-1.5 text-[12px] text-muted-foreground">{sub}</p> : null}
      </div>
    </div>
  );
}

export function Ring({ value = 0, size = 64, stroke = 6, label }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="hsl(var(--muted))" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="hsl(var(--sky-muted))"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (pct / 100) * circumference}
          style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.22,1,0.36,1)" }}
        />
      </svg>
      <span className="absolute font-heading text-[13px] text-foreground">{label ?? `${Math.round(pct)}%`}</span>
    </div>
  );
}