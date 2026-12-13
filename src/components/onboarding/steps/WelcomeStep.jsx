import { Check, ShieldCheck, Sparkles } from "lucide-react";

export default function WelcomeStep() {
  return (
    <div>
      <p className="text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">Welcome to Pogo</p>
      <h2 className="mt-1.5 font-heading text-[28px] leading-[1.08] text-foreground sm:text-[34px]">
        Hey there!
        <br />
        I&apos;m Pogo.
      </h2>
      <p className="mt-3 max-w-sm text-[13.5px] leading-relaxed text-muted-foreground">
        Your little companion for a more organized, happier life. Seven small questions and your planner is ready.
      </p>

      <ul className="mt-5 space-y-2 text-[12.5px] text-muted-foreground">
        {[
          { icon: Sparkles, text: "Tasks, calendar, habits and goals in one calm place" },
          { icon: ShieldCheck, text: "Private by default: only you can see your records" },
          { icon: Check, text: "Takes about two minutes, and you can resume later" },
        ].map((row) => (
          <li key={row.text} className="flex items-center gap-2.5">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[hsl(var(--sky))]">
              <row.icon className="h-3 w-3 text-[hsl(var(--accent-foreground))]" strokeWidth={2} />
            </span>
            <span className="min-w-0">{row.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}