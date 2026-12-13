import { db } from "@/lib/db";

import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Download, Trash2, Mail, ShieldCheck, Sparkles, User, Bell, Palette, Timer, FileText, Info, RefreshCw, Link2 } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/common/PageHeader";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { useProfile } from "@/components/app/ProfileProvider";
import ModulePicker from "@/components/onboarding/ModulePicker";
import { ALL_MODULE_LABELS } from "@/components/onboarding/onboardingData";
import { useAuth } from "@/lib/AuthContext";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { getEmailUsage, sendAppEmail, exportMyData } from "@/lib/server-fns";
import { getSupabase } from "@/lib/supabase";
import { LEGAL_DOCS } from "@/lib/legal";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/settings")({
  head: () => ({ meta: [{ title: "Settings · Pogo" }] }),
  component: SettingsPage,
});

const TABS = [
  { key: "profile", label: "Profile", icon: User },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "appearance", label: "Appearance", icon: Palette },
  { key: "productivity", label: "Productivity", icon: Timer },
  { key: "data", label: "Data & privacy", icon: ShieldCheck },
  { key: "integrations", label: "Integrations", icon: Link2 },
  { key: "legal", label: "Legal", icon: FileText },
  { key: "about", label: "About", icon: Info },
];

const TIMEZONES = [
  "UTC", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles",
  "America/Sao_Paulo", "Europe/London", "Europe/Lisbon", "Europe/Berlin", "Europe/Madrid",
  "Europe/Paris", "Europe/Stockholm", "Africa/Johannesburg", "Asia/Dubai", "Asia/Kolkata",
  "Asia/Singapore", "Asia/Tokyo", "Australia/Sydney", "Pacific/Auckland",
];

function Section({ title, hint, children }) {
  return (
    <section className="surface rounded-3xl p-5">
      <h2 className="text-[15px] font-medium">{title}</h2>
      {hint ? <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{hint}</p> : null}
      <div className="mt-4 space-y-3.5">{children}</div>
    </section>
  );
}

function Row({ label, hint, children }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="min-w-0">
        <p className="text-[12.5px] font-medium">{label}</p>
        {hint ? <p className="text-[11px] text-muted-foreground">{hint}</p> : null}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function SettingsPage() {
  const { profile, save, loading } = useProfile();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("profile");
  const [usage, setUsage] = useState(null);
  const [sending, setSending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (tab !== "notifications") return;
    getEmailUsage()
      .then(setUsage)
      .catch(() => setUsage(null));
  }, [tab]);

  const set = async (patch) => {
    await save(patch);
    toast.success("Saved");
  };

  const sendTest = async () => {
    setSending(true);
    try {
      const res = await sendAppEmail({
        data: {
          kind: "test",
          subject: "Pogo test email",
          body: "This is a test of your Pogo email settings. You can receive at most two emails per day.",
        },
      });
      if (res.blocked) toast.message(res.reason);
      else if (res.sent) toast.success("Test email sent");
      else toast.error(res.reason || "Could not send the email");
      const fresh = await getEmailUsage();
      setUsage(fresh);
    } catch (e) {
      toast.error("The email service is not available right now.");
    } finally {
      setSending(false);
    }
  };

  const exportData = async () => {
    setBusy(true);
    try {
      const data = await exportMyData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pogo-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Your data has been downloaded");
    } finally {
      setBusy(false);
    }
  };

  const clearTourData = async () => {
    setBusy(true);
    try {
      const res = await db.entities.Task.filter({ tags: { $in: ["Tour example"] } });
      const rows = res?.items ?? res ?? [];
      if (rows.length) {
        await db.entities.Task.deleteMany({ id: { $in: rows.map((row) => row.id) } });
      }
      window.dispatchEvent(new Event("pogo:refresh"));
      toast.success(
        rows.length
          ? `${rows.length} tour example${rows.length === 1 ? "" : "s"} removed`
          : "No tour examples to remove",
      );
    } catch {
      toast.error("Could not remove the tour examples right now.");
    } finally {
      setBusy(false);
    }
  };

  if (loading || !profile) {
    return <div className="mx-auto h-64 max-w-4xl animate-pulse rounded-3xl bg-muted" />;
  }

  return (
    <div className="mx-auto w-full max-w-4xl">
      <PageHeader eyebrow="Settings" title="Your account" description="Everything about how Pogo looks, sounds and stores your life." />

      <div className="no-scrollbar mb-4 flex gap-1.5 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] transition",
              tab === t.key ? "bg-[hsl(var(--primary))] text-primary-foreground" : "bg-card text-muted-foreground",
            )}
          >
            <t.icon className="h-3.5 w-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {tab === "profile" ? (
        <div className="space-y-4">
          <Section title="Profile" hint="Used for greetings and reminders. Your email address is managed by your login.">
            <div>
              <Label className="mb-1.5 block text-[12px] text-muted-foreground">Name</Label>
              <Input defaultValue={profile.full_name} onBlur={(e) => e.target.value !== profile.full_name && set({ full_name: e.target.value })} className="rounded-2xl" />
            </div>
            <div>
              <Label className="mb-1.5 block text-[12px] text-muted-foreground">Email</Label>
              <Input value={user?.email || ""} readOnly className="rounded-2xl bg-muted/50" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="mb-1.5 block text-[12px] text-muted-foreground">Country</Label>
                <Input defaultValue={profile.country || ""} onBlur={(e) => set({ country: e.target.value })} placeholder="United States" className="rounded-2xl" />
              </div>
              <div>
                <Label className="mb-1.5 block text-[12px] text-muted-foreground">Currency</Label>
                <Input defaultValue={profile.currency || "USD"} onBlur={(e) => set({ currency: e.target.value.toUpperCase() })} className="rounded-2xl" />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="mb-1.5 block text-[12px] text-muted-foreground">Timezone</Label>
                <Select value={profile.timezone || "UTC"} onValueChange={(v) => set({ timezone: v })}>
                  <SelectTrigger className="rounded-2xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TIMEZONES.map((tz) => <SelectItem key={tz} value={tz}>{tz}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="mb-1.5 block text-[12px] text-muted-foreground">Week starts on</Label>
                <Select value={profile.week_start || "monday"} onValueChange={(v) => set({ week_start: v })}>
                  <SelectTrigger className="rounded-2xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monday">Monday</SelectItem>
                    <SelectItem value="sunday">Sunday</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Row label="Time format" hint="Used across the calendar and reminders">
              <Select value={profile.time_format || "12h"} onValueChange={(v) => set({ time_format: v })}>
                <SelectTrigger className="w-[120px] rounded-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="12h">12 hour</SelectItem>
                  <SelectItem value="24h">24 hour</SelectItem>
                </SelectContent>
              </Select>
            </Row>
          </Section>
        </div>
      ) : null}

      {tab === "notifications" ? (
        <div className="space-y-4">
          <Section title="Channels">
            <Row label="In-app notifications" hint="Always the most reliable channel">
              <Switch checked={profile.notify_inapp !== false} onCheckedChange={(v) => set({ notify_inapp: v })} />
            </Row>
            <Row label="Email notifications" hint="Capped at two emails per day, per user">
              <Switch checked={profile.notify_email !== false} onCheckedChange={(v) => set({ notify_email: v })} />
            </Row>
            <Row label="Browser push" hint="Not configured yet. Push delivery will be enabled when Pogo's push service is ready.">
              <Switch checked={false} disabled />
            </Row>
            <Row label="Daily summary" hint="One email with the day ahead, if allowance remains">
              <Switch checked={!!profile.daily_summary} onCheckedChange={(v) => set({ daily_summary: v })} />
            </Row>
            <Row label="Weekly summary" hint="One email each week reviewing progress">
              <Switch checked={!!profile.weekly_summary} onCheckedChange={(v) => set({ weekly_summary: v })} />
            </Row>
          </Section>

          <Section title="Daily email allowance" hint="A hard limit of two successfully sent emails per calendar day, counted in your timezone. When it is used up, everything continues in-app.">
            <div className="flex items-center justify-between rounded-2xl bg-[hsl(var(--sky))] px-4 py-3">
              <div>
                <p className="text-[13px] font-medium">
                  {usage ? `${usage.used} of ${usage.limit} emails used today` : "Checking…"}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {usage ? `Resets at midnight in ${usage.timezone}` : "Uses your profile timezone"}
                </p>
              </div>
              <Mail className="h-5 w-5 text-[hsl(var(--sky-muted))]" />
            </div>
            <Button variant="outline" className="rounded-full" onClick={sendTest} disabled={sending}>
              {sending ? "Sending…" : "Send a test email"}
            </Button>
          </Section>
        </div>
      ) : null}

      {tab === "appearance" ? (
        <Section title="Look and feel">
          <div>
            <Label className="mb-1.5 block text-[12px] text-muted-foreground">Theme</Label>
            <div className="flex gap-1.5">
              {["light", "dark", "system"].map((t) => (
                <button
                  key={t}
                  onClick={() => set({ theme: t })}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-[12px] capitalize",
                    (profile.theme || "light") === t ? "bg-[hsl(var(--primary))] text-primary-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <Row label="Reduce motion" hint="Turns off floating, breathing and transition animations">
            <Switch checked={!!profile.reduce_motion} onCheckedChange={(v) => set({ reduce_motion: v })} />
          </Row>
          <Row label="Pogo animations" hint="Idle movement, walking, tail wags and celebrations">
            <Switch
              checked={profile.pogo_animations !== false}
              onCheckedChange={(v) => set({ pogo_animations: v })}
            />
          </Row>
          <Row label="Hide Pogo" hint="Keeps the mascot out of every screen">
            <Switch checked={!!profile.hide_pogo} onCheckedChange={(v) => set({ hide_pogo: v })} />
          </Row>
          <Row label="Contextual tips" hint="Short, page-specific tips from Pogo, shown once each">
            <Switch
              checked={profile.contextual_tips !== false}
              onCheckedChange={(v) => set({ contextual_tips: v })}
            />
          </Row>
        </Section>
      ) : null}

      {tab === "productivity" ? (
        <div className="space-y-4">
          <Section title="Focus sessions" hint="Used by the Pomodoro timer and its breaks.">
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { key: "focus_minutes", label: "Focus" },
                { key: "break_minutes", label: "Short break" },
                { key: "long_break_minutes", label: "Long break" },
              ].map((f) => (
                <div key={f.key}>
                  <Label className="mb-1.5 block text-[12px] text-muted-foreground">{f.label} (minutes)</Label>
                  <Input
                    type="number"
                    defaultValue={profile[f.key] || ""}
                    onBlur={(e) => set({ [f.key]: Number(e.target.value) || null })}
                    className="rounded-2xl"
                  />
                </div>
              ))}
            </div>
          </Section>
          <Section title="Your routine" hint="Helps My Day suggest sensible blocks.">
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { key: "wake_time", label: "Wake up" },
                { key: "sleep_time", label: "Wind down" },
                { key: "work_start", label: "Work starts" },
                { key: "work_end", label: "Work ends" },
              ].map((f) => (
                <div key={f.key}>
                  <Label className="mb-1.5 block text-[12px] text-muted-foreground">{f.label}</Label>
                  <Input defaultValue={profile[f.key] || ""} onBlur={(e) => set({ [f.key]: e.target.value })} className="rounded-2xl" />
                </div>
              ))}
            </div>
          </Section>
          <Section
            title="Planner features"
            hint="Choose what appears in your navigation. Every page stays reachable by its own link."
          >
            <ModulePicker
              value={Array.isArray(profile.modules) ? profile.modules : ALL_MODULE_LABELS}
              onChange={(modules) => save({ modules })}
            />
          </Section>
        </div>
      ) : null}

      {tab === "data" ? (
        <div className="space-y-4">
          <Section title="Export your data" hint="Downloads a JSON file of every record saved in your account.">
            <Button variant="outline" className="rounded-full" onClick={exportData} disabled={busy}>
              <Download className="mr-1.5 h-4 w-4" /> {busy ? "Preparing…" : "Download my data"}
            </Button>
          </Section>

          <Section title="Onboarding" hint="Walk through the setup again, or replay the guided tour.">
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="rounded-full"
                onClick={async () => {
                  await set({ onboarding_completed: false, onboarding_step: 0, onboarding_dismissed: false });
                  navigate({ to: "/onboarding" });
                }}
              >
                <Sparkles className="mr-1.5 h-4 w-4" /> Restart onboarding
              </Button>
              <Button
                variant="outline"
                className="rounded-full"
                onClick={async () => {
                  await set({ tutorial_completed: false, tour_step: 0 });
                  navigate({ to: "/" });
                }}
              >
                <RefreshCw className="mr-1.5 h-4 w-4" /> Restart guided tour
              </Button>
            </div>
          </Section>

          <Section
            title="Tour example data"
            hint="The guided tour can create an example task. Remove those records here without touching anything you made yourself."
          >
            <Button variant="outline" className="rounded-full" onClick={clearTourData} disabled={busy}>
              <Trash2 className="mr-1.5 h-4 w-4" /> {busy ? "Working…" : "Remove tour examples"}
            </Button>
          </Section>

          <Section title="Delete your Pogo account" hint="Permanently deletes your Pogo account, all your planner records, and all uploaded files. This cannot be undone. If you use an authenticator app, you will need to verify your identity before deletion.">
            <Button variant="destructive" className="rounded-full" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="mr-1.5 h-4 w-4" /> Delete my account
            </Button>
          </Section>
        </div>
      ) : null}

      {tab === "integrations" ? (
        <div className="space-y-4">
          <Section title="Connected services" hint="Pogo deliberately keeps its surface small. Here is exactly what is connected today.">
            <ul className="divide-y divide-border/60">
              {[
                { name: "App email delivery", status: "Not configured", note: "Transactional email provider and backend sending service are not configured yet." },
                { name: "Private file storage", status: "Active", note: "Files are stored in a private Supabase bucket. Access is restricted to the owning user, with signed download links." },
                { name: "Browser push notifications", status: "Not configured", note: "Needs an installed app and push credentials before it can be enabled." },
                { name: "Calendar sync", status: "Not connected", note: "Events live inside Pogo only." },
                { name: "Payments", status: "Not connected", note: "Pogo never processes payments." },
              ].map((row) => (
                <li key={row.name} className="flex items-start justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium">{row.name}</p>
                    <p className="text-[11px] leading-relaxed text-muted-foreground">{row.note}</p>
                  </div>
                  <span
                    className={
                      row.status === "Active"
                        ? "shrink-0 rounded-full bg-[hsl(var(--sage))] px-2.5 py-1 text-[10.5px]"
                        : "shrink-0 rounded-full bg-muted px-2.5 py-1 text-[10.5px] text-muted-foreground"
                    }
                  >
                    {row.status}
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      ) : null}

      {tab === "legal" ? (
        <Section title="Policies" hint="Plain-language policies. They must be reviewed before you rely on them publicly.">
          <ul className="divide-y divide-border/60">
            {LEGAL_DOCS.map((doc) => (
              <li key={doc.slug} className="py-2.5">
                <Link to={`/legal/${doc.slug}`} className="flex items-center justify-between text-[12.5px] hover:text-[hsl(var(--sky-muted))]">
                  {doc.title}
                  <span className="text-[11px] text-muted-foreground">Read</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {tab === "about" ? (
        <Section title="About Pogo" hint="A happier way to organize life.">
          <p className="text-[12.5px] leading-relaxed text-muted-foreground">
            Pogo is a personal planner for tasks, projects, calendar, habits, goals, shopping, notes, bills, travel,
            important dates, documents, wishlists and focus sessions. It is built as a single-user workspace: your
            records are only ever visible to you.
          </p>
          <p className="text-[11.5px] text-muted-foreground">
            Pogo does not process payments, does not read your bank, and does not send marketing email. Email is limited to
            two transactional messages per day, and in-app notifications carry everything else.
          </p>
          <p className="text-[11px] text-muted-foreground">Version 1.0 · Signed in as {user?.email}</p>
        </Section>
      ) : null}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Permanently delete your Pogo account?"
        description="Your Pogo account, all planner records, and all uploaded files will be permanently deleted. You will be signed out. This action cannot be undone."
        confirmLabel="Delete my account"
        onConfirm={async () => {
          try {
            const supabase = getSupabase();
            const { data: sessionData, error: sessionError } =
              await supabase.auth.getSession();

            if (sessionError) throw sessionError;

            const session = sessionData.session;
            if (!session?.access_token) {
              throw new Error("Your session has expired. Please sign in again.");
            }

            const { data, error } = await supabase.functions.invoke(
              "delete-account",
              {
                body: {},
                headers: {
                  Authorization: `Bearer ${session.access_token}`,
                },
              },
            );

            if (error) {
              let responseBody = null;

              try {
                if (error.context?.clone) {
                  responseBody = await error.context.clone().json();
                }
              } catch {
                // The response may not contain JSON.
              }

              if (responseBody?.code === "MFA_REQUIRED") {
                setConfirmDelete(false);
                window.location.replace(
                  `/mfa/verify?returnTo=${encodeURIComponent("/settings")}`,
                );
                return;
              }

              throw new Error(
                responseBody?.error ||
                  error.message ||
                  "Account deletion failed.",
              );
            }

            if (data?.success !== true) {
              throw new Error(
                data?.error || "The server did not confirm account deletion.",
              );
            }

            toast.success("Your Pogo account has been deleted.");
            window.location.replace("/login");
          } catch (error) {
            console.error("Account deletion failed:", error);
            toast.error(
              error?.message || "Account deletion failed. Please try again.",
            );
            return false;
          }
        }}
      />
    </div>
  );
}