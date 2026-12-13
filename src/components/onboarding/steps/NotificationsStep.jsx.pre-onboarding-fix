import { useState } from "react";
import { BellRing, Mail, MessageCircle } from "lucide-react";
import { ToggleRow, StepHeading } from "../StepBits";

export default function NotificationsStep({ form, onChange }) {
  const [pushNote, setPushNote] = useState("");

  const askForPush = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setPushNote("This browser does not support notifications. Everything still arrives in-app.");
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission === "granted") {
        onChange({ notify_push: true });
        setPushNote("Permission granted. Browser notifications are saved as your preference.");
      } else if (permission === "denied") {
        setPushNote("Your browser blocked notifications. You can allow them again in its site settings.");
      } else {
        setPushNote("No change. You can decide later.");
      }
    } catch {
      setPushNote("The browser could not ask for permission right now.");
    }
  };

  return (
    <div>
      <StepHeading
        eyebrow="Notifications"
        title="How should Pogo reach you?"
        description="In-app notifications always work. Email is deliberately quiet, and you stay in control."
      />

      <div className="mt-5 space-y-2.5">
        <ToggleRow
          label="In-app notifications"
          hint="The bell inside Pogo. Always the most reliable channel."
          checked={form.notify_inapp !== false}
          onCheckedChange={(value) => onChange({ notify_inapp: value })}
        />

        <ToggleRow
          label="Browser notifications"
          hint="A gentle alert on this device. Nothing is sent until you allow it, and delivery depends on your browser."
          checked={!!form.notify_push}
          onCheckedChange={(value) => onChange({ notify_push: value })}
          action={
            <div>
              <button
                type="button"
                onClick={askForPush}
                className="inline-flex items-center gap-1.5 rounded-full bg-[hsl(var(--sky))] px-3 py-1.5 text-[11.5px] font-medium text-[hsl(var(--accent-foreground))] transition hover:brightness-95"
              >
                <BellRing className="h-3.5 w-3.5" /> Allow browser notifications
              </button>
              {pushNote ? <p className="mt-1.5 text-[10.5px] text-muted-foreground">{pushNote}</p> : null}
            </div>
          }
        />

        <ToggleRow
          label="Email notifications"
          hint="Up to two emails per day, per account. When the allowance is used, everything continues in-app."
          checked={form.notify_email !== false}
          onCheckedChange={(value) => onChange({ notify_email: value })}
          action={
            <div className="flex flex-wrap gap-2">
              <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <input
                  type="checkbox"
                  checked={!!form.daily_summary}
                  onChange={(event) => onChange({ daily_summary: event.target.checked })}
                  className="h-3.5 w-3.5 rounded border-border accent-[hsl(var(--sky-muted))]"
                />
                Daily summary
              </label>
              <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <input
                  type="checkbox"
                  checked={!!form.weekly_summary}
                  onChange={(event) => onChange({ weekly_summary: event.target.checked })}
                  className="h-3.5 w-3.5 rounded border-border accent-[hsl(var(--sky-muted))]"
                />
                Weekly review
              </label>
            </div>
          }
        />
      </div>

      <div className="mt-4 grid gap-2 rounded-2xl bg-[hsl(var(--sky))]/60 p-3.5 sm:grid-cols-2">
        <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
          <MessageCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> In-app messages carry everything that matters.
        </p>
        <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
          <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Email is capped at two successful sends per calendar day.
        </p>
      </div>
    </div>
  );
}