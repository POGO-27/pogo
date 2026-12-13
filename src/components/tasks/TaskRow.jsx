import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const PRIORITY = {
  low: { label: "Low", dot: "bg-[hsl(var(--sky-strong))]" },
  medium: { label: "Medium", dot: "bg-[hsl(var(--sky-muted))]" },
  high: { label: "High", dot: "bg-[hsl(28_70%_62%)]" },
  urgent: { label: "Urgent", dot: "bg-[hsl(0_62%_60%)]" },
};

export default function TaskRow({ task, onToggle, onOpen, compact = false }) {
  const done = !!task.done;
  const priority = PRIORITY[task.priority] || PRIORITY.medium;
  const due = task.due_date ? new Date(task.due_date) : null;
  const overdue = !done && due && due.getTime() < Date.now() - 86400000;

  return (
    <div className="group flex items-start gap-3 rounded-2xl px-1.5 py-2 transition-colors hover:bg-[hsl(var(--sky))]/45">
      <button
        type="button"
        onClick={() => onToggle?.(task)}
        aria-label={done ? `Mark ${task.title} as not done` : `Complete ${task.title}`}
        className={cn(
          "mt-0.5 flex h-[21px] w-[21px] shrink-0 items-center justify-center rounded-full border transition-all duration-300",
          done
            ? "border-[hsl(var(--sky-muted))] bg-[hsl(var(--sky-muted))] text-white"
            : "border-border bg-card hover:border-[hsl(var(--sky-muted))]",
        )}
      >
        <Check
          className={cn(
            "h-3 w-3 transition-all duration-300",
            done ? "scale-100 opacity-100" : "scale-50 opacity-0",
          )}
          strokeWidth={3}
        />
      </button>

      <button type="button" onClick={() => onOpen?.(task)} className="min-w-0 flex-1 text-left">
        <p className={cn("truncate text-[13.5px] leading-5", done ? "strike-through text-muted-foreground" : "text-foreground")}>
          {task.title}
        </p>
        {!compact ? (
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-muted-foreground">
            {task.project_name ? <span className="truncate">{task.project_name}</span> : null}
            {due ? (
              <span className={overdue ? "text-[hsl(0_60%_50%)]" : ""}>
                {due.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <span className={cn("h-1.5 w-1.5 rounded-full", priority.dot)} /> {priority.label}
            </span>
          </div>
        ) : null}
      </button>
    </div>
  );
}