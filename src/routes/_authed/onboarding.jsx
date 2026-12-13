import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { toast } from "sonner";
import PogoRig from "@/components/pogo/PogoRig";
import { useProfile } from "@/components/app/ProfileProvider";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import OnboardingProgress from "@/components/onboarding/OnboardingProgress";
import WelcomeStep from "@/components/onboarding/steps/WelcomeStep";
import NameStep from "@/components/onboarding/steps/NameStep";
import PersonalizeStep from "@/components/onboarding/steps/PersonalizeStep";
import FeaturesStep from "@/components/onboarding/steps/FeaturesStep";
import RoutineStep from "@/components/onboarding/steps/RoutineStep";
import NotificationsStep from "@/components/onboarding/steps/NotificationsStep";
import ReadyStep from "@/components/onboarding/steps/ReadyStep";
import { ALL_MODULE_LABELS, ONBOARDING_STEPS } from "@/components/onboarding/onboardingData";

export const Route = createFileRoute("/_authed/onboarding")({
  head: () => ({ meta: [{ title: "Welcome to Pogo" }] }),
  component: OnboardingPage,
});

const TOTAL = ONBOARDING_STEPS.length;

const EMPTY_FORM = {
  full_name: "",
  country: "",
  timezone: "UTC",
  week_start: "monday",
  time_format: "12h",
  date_format: "mdy",
  calendar_view: "month",
  modules: [],
  productivity_time: "morning",
  planning_time: "08:00",
  reminder_style: "balanced",
  weekly_planning: "sunday",
  notify_inapp: true,
  notify_email: true,
  notify_push: false,
  daily_summary: false,
  weekly_summary: false,
};

const SPEECH = [
  "Shall we get you set up?",
  "I'm listening.",
  "I'll keep your dates lined up.",
  "Pick whatever sounds useful.",
  "This shapes the blocks I suggest.",
  "You stay in charge of these.",
  "Look at you. All set.",
];

function OnboardingPage() {
  const { profile, save, loading } = useProfile();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [typing, setTyping] = useState(false);
  const [reacted, setReacted] = useState(false);
  const [entered, setEntered] = useState(false);
  const [suggestedTz, setSuggestedTz] = useState("");

  const hydrated = useRef(false);
  const typingTimer = useRef(null);
  const reactTimer = useRef(null);

  useEffect(() => {
    try {
      setSuggestedTz(Intl.DateTimeFormat().resolvedOptions().timeZone || "");
    } catch {
      setSuggestedTz("");
    }
  }, []);

  useEffect(() => {
    if (!profile || hydrated.current) return;
    hydrated.current = true;
    setForm((current) => ({
      ...current,
      ...Object.fromEntries(
        Object.keys(EMPTY_FORM)
          .filter((key) => key !== "modules")
          .map((key) => [key, profile[key] ?? current[key]]),
      ),
      full_name: profile.full_name || user?.full_name || "",
      notify_push: false,
      modules: Array.isArray(profile.modules) ? profile.modules : ALL_MODULE_LABELS,
    }));
    setStep(Math.min(Math.max(profile.onboarding_step || 0, 0), TOTAL - 1));
  }, [profile, user?.full_name]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    if (step !== 0) return undefined;
    setEntered(false);
    const timer = setTimeout(() => setEntered(true), 1000);
    return () => clearTimeout(timer);
  }, [step]);

  useEffect(
    () => () => {
      clearTimeout(typingTimer.current);
      clearTimeout(reactTimer.current);
    },
    [],
  );

  const set = useCallback((patch) => setForm((current) => ({ ...current, ...patch })), []);

  const onNameChange = (value) => {
    set({ full_name: value });
    if (value.trim()) setError("");
    setTyping(true);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => setTyping(false), 900);
  };

  const onModulesChange = (modules) => {
    set({ modules });
    setReacted(true);
    clearTimeout(reactTimer.current);
    reactTimer.current = setTimeout(() => setReacted(false), 900);
  };

  const mood = useMemo(() => {
    if (step === 0) return entered ? "wave" : "walk";
    if (step === 1) return typing || form.full_name.trim() ? "wag" : "look";
    if (step === 2) return "point";
    if (step === 3) return reacted ? "wag" : "sit";
    if (step === 4) return "sit";
    if (step === 5) return "tilt";
    return "celebrate";
  }, [step, entered, typing, form.full_name, reacted]);

  const persist = async (patch) => {
    const payload = { ...patch, notify_push: false };
    if (!String(payload.full_name || "").trim()) delete payload.full_name;

    try {
      if (!profile?.id) throw new Error("Profile is not ready");
      await save(payload);
      return true;
    } catch {
      toast.error("Pogo could not save your changes. Please try again.");
      return false;
    }
  };

  const goNext = async () => {
    if (step === 1 && !form.full_name.trim()) {
      setError("A name helps me greet you properly.");
      return;
    }

    setError("");
    const nextStep = Math.min(step + 1, TOTAL - 1);
    setSaving(true);
    try {
      const saved = await persist({
        ...form,
        onboarding_step: nextStep,
        onboarding_dismissed: false,
      });
      if (saved) {
        setDirection(1);
        setStep(nextStep);
      }
    } finally {
      setSaving(false);
    }
  };

  const goBack = async () => {
    if (step === 0 || saving) return;

    const previousStep = Math.max(step - 1, 0);
    setSaving(true);
    try {
      const saved = await persist({ ...form, onboarding_step: previousStep });
      if (saved) {
        setDirection(-1);
        setStep(previousStep);
      }
    } finally {
      setSaving(false);
    }
  };

  const jumpTo = async (index) => {
    if (index >= step || index < 0 || saving) return;

    setSaving(true);
    try {
      const saved = await persist({ ...form, onboarding_step: index });
      if (saved) {
        setDirection(-1);
        setStep(index);
      }
    } finally {
      setSaving(false);
    }
  };

  const finish = async () => {
    if (saving) return;

    setSaving(true);
    try {
      const saved = await persist({
        ...form,
        onboarding_completed: true,
        onboarding_step: TOTAL,
        onboarding_dismissed: false,
        tutorial_completed: false,
        tour_step: 0,
      });

      if (!saved) return;

      toast.success("You're all set. Pogo is ready when you are.");
      navigate({ to: "/" });
    } finally {
      setSaving(false);
    }
  };

  const exit = async () => {
    if (saving) return;

    setSaving(true);
    try {
      const saved = await persist({
        ...form,
        onboarding_step: step,
        onboarding_dismissed: true,
      });
      if (saved) navigate({ to: "/" });
    } finally {
      setSaving(false);
    }
  };

  const primary = () => (step === TOTAL - 1 ? finish() : goNext());

  if (loading || !profile) {
    return (
      <div className="fixed inset-0 z-[60] grid place-items-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-24 w-24">
            <PogoRig mood="walk" />
          </div>
          <p className="text-[12px] text-muted-foreground">Getting your planner ready…</p>
        </div>
      </div>
    );
  }

  const steps = [
    <WelcomeStep key="welcome" />,
    <NameStep key="name" name={form.full_name} onChange={onNameChange} error={error} />,
    <PersonalizeStep key="region" form={form} onChange={set} suggestedTimezone={suggestedTz} />,
    <FeaturesStep key="features" modules={form.modules} onChange={onModulesChange} />,
    <RoutineStep key="rhythm" form={form} onChange={set} />,
    <NotificationsStep key="notify" form={form} onChange={set} />,
    <ReadyStep key="ready" name={form.full_name} modules={form.modules} />,
  ];

  const primaryLabel = step === 0 ? "Let's Get Started" : step === TOTAL - 1 ? "Enter My Planner" : "Continue";

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-background">
      <div className="pointer-events-none absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-[hsl(var(--sky))] blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[hsl(var(--sage))] blur-3xl" aria-hidden="true" />

      <div className="relative mx-auto flex min-h-full w-full max-w-[1040px] items-center justify-center p-2.5 sm:p-6">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="glass-panel relative w-full overflow-hidden rounded-[28px] shadow-[var(--shadow-float)] sm:rounded-[34px]"
          role="dialog"
          aria-modal="true"
          aria-label="Pogo onboarding"
        >
          <button
            type="button"
            onClick={exit}
            aria-label="Save progress and close onboarding"
            className="absolute right-2.5 top-2.5 z-10 grid h-9 w-9 place-items-center rounded-full bg-card/80 text-muted-foreground backdrop-blur transition hover:text-foreground sm:right-3.5 sm:top-3.5"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="grid lg:grid-cols-[320px_minmax(0,1fr)]">
            <aside className="relative flex items-center gap-3 border-b border-border/60 bg-[hsl(var(--sky))]/45 px-4 py-4 sm:gap-5 sm:px-6 lg:flex-col lg:justify-center lg:gap-4 lg:border-b-0 lg:border-r lg:py-9">
              <div className="h-20 w-20 shrink-0 sm:h-28 sm:w-28 lg:h-56 lg:w-56">
                <PogoRig mood={mood} />
              </div>
              <div className="min-w-0 lg:max-w-[220px] lg:text-center">
                <p className="font-heading text-[14px] text-foreground lg:text-[16px]">Pogo</p>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">{SPEECH[step]}</p>
              </div>
            </aside>

            <section className="flex flex-col px-4 pb-4 pt-5 sm:px-7 sm:pb-6 sm:pt-6">
              <OnboardingProgress step={step} onJump={jumpTo} />

              <div className="mt-4 flex-1 sm:min-h-[380px]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={step}
                    initial={{ opacity: 0, x: direction * 26 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: direction * -20 }}
                    transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {steps[step]}
                  </motion.div>
                </AnimatePresence>
              </div>

              <footer className="mt-5 flex items-center gap-2 border-t border-border/50 pt-4">
                {step > 0 ? (
                  <Button variant="ghost" className="rounded-full" onClick={goBack}>
                    <ArrowLeft className="mr-1 h-4 w-4" /> Back
                  </Button>
                ) : (
                  <button
                    type="button"
                    onClick={exit}
                    className="px-1 text-[12px] text-muted-foreground transition hover:text-foreground"
                  >
                    Maybe later
                  </button>
                )}

                <div className="ml-auto flex items-center gap-2">
                  {step > 0 && step < TOTAL - 1 ? (
                    <button
                      type="button"
                      onClick={exit}
                      className="px-1 text-[12px] text-muted-foreground transition hover:text-foreground"
                    >
                      Skip
                    </button>
                  ) : null}
                  <Button className="rounded-full px-5" onClick={primary} disabled={saving}>
                    {saving ? "Saving…" : primaryLabel}
                    <ArrowRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </footer>
            </section>
          </div>
        </motion.div>
      </div>
    </div>
  );
}