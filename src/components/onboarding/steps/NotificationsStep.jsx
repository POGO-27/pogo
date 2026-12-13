import { BellRing, Mail, MessageCircle } from "lucide-react";
import { ToggleRow, StepHeading } from "../StepBits";

export default function NotificationsStep({ form, onChange }) {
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
          hint="Browser push delivery is not configured yet. This option will become available when Pogo's push service is ready."
          checked={false}
          onCheckedChange={() => {}}
          disabled
          action={
            <p className="flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
              <BellRing className="h-3.5 w-3.5" />
              Coming later — no browser permission is needed now.
            </p>
          }
        />

        <ToggleRow
          label="Email notifications"
          hint="Up to two successfully sent emails per user per local calendar day. When the allowance is used, everything continues in-app."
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
          <MessageCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          In-app messages carry everything that matters.
        </p>
        <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
          <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Email is subject to the two-successful-sends-per-day limit.
        </p>
      </div>
    </div>
  );
}
