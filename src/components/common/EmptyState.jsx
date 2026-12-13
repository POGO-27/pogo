import Pogo from "@/components/pogo/Pogo";
import { cn } from "@/lib/utils";

export default function EmptyState({ title, description, action, mood = "idle", className, size = "sm", pogoProp }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-10 text-center", className)}>
      <Pogo mood={mood} size={size} prop={pogoProp} />
      <h3 className="mt-3 text-[15px] font-medium text-foreground">{title}</h3>
      {description ? <p className="mt-1 max-w-xs text-[13px] leading-relaxed text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}