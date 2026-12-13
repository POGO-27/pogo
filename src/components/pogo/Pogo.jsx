import PogoRig from "./PogoRig";
import { cn } from "@/lib/utils";

const SIZES = {
  xs: "h-11 w-11",
  sm: "h-16 w-16",
  md: "h-24 w-24",
  lg: "h-36 w-36",
  xl: "h-52 w-52",
};

/**
 * Pogo, the planner companion.
 * mood: idle | walk | run | wave | jump | spin | celebrate | sleep | sit | look | tilt | point | wag
 * hidden: keeps the mascot out of a screen entirely (profile.hide_pogo).
 */
export default function Pogo({ mood = "idle", size = "md", className, speech, hidden = false, prop }) {
  if (hidden) return null;

  return (
    <div className={cn("pogo", className)}>
      {speech ? (
        <div className="glass mb-2 max-w-[16rem] rounded-2xl rounded-bl-md px-3.5 py-2 text-[12.5px] leading-snug text-foreground/90 animate-rise-in">
          {speech}
        </div>
      ) : null}
      <div className={cn("relative shrink-0", SIZES[size])}>
        <PogoRig mood={mood} prop={prop} />
      </div>
    </div>
  );
}