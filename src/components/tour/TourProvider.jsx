import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useProfile } from "@/components/app/ProfileProvider";
import { ALL_MODULE_LABELS } from "@/components/onboarding/onboardingData";
import { TOUR_STEPS } from "./tourData";

const TourContext = createContext(null);

const ROUTE_MODULES = {
  "/tasks": ["Tasks"],
  "/my-day": ["My Day"],
  "/projects": ["Projects", "Lists"],
  "/calendar": ["Calendar"],
  "/shopping": ["Shopping"],
  "/habits": ["Habits"],
  "/goals": ["Goals"],
  "/focus": ["Focus"],
  "/notes": ["Notes & Journal"],
  "/bills": ["Bills"],
  "/travel": ["Travel"],
  "/dates": ["Important dates"],
  "/documents": ["Documents"],
  "/wishlist": ["Wishlist"],
};

export function TourProvider({ children }) {
  const { profile, save, loading } = useProfile();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  const steps = useMemo(() => {
    const selected = Array.isArray(profile?.modules)
      ? profile.modules
      : ALL_MODULE_LABELS;

    return TOUR_STEPS.filter((item) => {
      const requiredModules = ROUTE_MODULES[item.route];
      return !requiredModules || requiredModules.some((module) => selected.includes(module));
    });
  }, [profile?.modules]);

  const goTo = useCallback(
    (index) => {
      if (!steps.length) return;

      const safe = Math.max(0, Math.min(index, steps.length - 1));
      setStep(safe);
      setOpen(true);
      save({ tour_step: safe }).catch(() => {});
      navigate({ to: steps[safe].route });
    },
    [navigate, save, steps],
  );

  const close = useCallback(async () => {
    setOpen(false);
    try {
      await save({ tutorial_completed: true, tour_step: 0 });
    } catch {
      /* The tour closes even if progress cannot be saved. */
    }
  }, [save]);

  const next = useCallback(() => {
    if (step >= steps.length - 1) close();
    else goTo(step + 1);
  }, [step, steps.length, goTo, close]);

  const back = useCallback(() => {
    if (step > 0) goTo(step - 1);
  }, [step, goTo]);

  useEffect(() => {
    if (loading || !profile) return;
    if (profile.onboarding_completed && profile.tutorial_completed === false) {
      goTo(Math.min(profile.tour_step || 0, steps.length - 1));
    }
  }, [
    loading,
    profile?.id,
    profile?.onboarding_completed,
    profile?.tutorial_completed,
    goTo,
    steps.length,
  ]);

  return (
    <TourContext.Provider value={{ open, step, steps, start: goTo, next, back, close }}>
      {children}
    </TourContext.Provider>
  );
}

export function useTour() {
  const context = useContext(TourContext);
  if (!context) throw new Error("useTour must be used inside TourProvider");
  return context;
}
