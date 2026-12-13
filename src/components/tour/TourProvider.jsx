import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useProfile } from "@/components/app/ProfileProvider";
import { TOUR_STEPS } from "./tourData";

const TourContext = createContext(null);

export function TourProvider({ children }) {
  const { profile, save, loading } = useProfile();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  const goTo = useCallback(
    (index) => {
      const safe = Math.max(0, Math.min(index, TOUR_STEPS.length - 1));
      setStep(safe);
      setOpen(true);
      save({ tour_step: safe }).catch(() => {});
      navigate({ to: TOUR_STEPS[safe].route });
    },
    [navigate, save],
  );

  const close = useCallback(async () => {
    setOpen(false);
    try {
      await save({ tutorial_completed: true, tour_step: 0 });
    } catch {
      /* the tour closes either way */
    }
  }, [save]);

  const next = useCallback(() => {
    if (step >= TOUR_STEPS.length - 1) close();
    else goTo(step + 1);
  }, [step, goTo, close]);

  const back = useCallback(() => {
    if (step > 0) goTo(step - 1);
  }, [step, goTo]);

  // Starts once the planner is set up, and again whenever the tour is restarted.
  useEffect(() => {
    if (loading || !profile) return;
    if (profile.onboarding_completed && profile.tutorial_completed === false) {
      goTo(Math.min(profile.tour_step || 0, TOUR_STEPS.length - 1));
    }
  }, [loading, profile?.id, profile?.onboarding_completed, profile?.tutorial_completed]);

  return (
    <TourContext.Provider value={{ open, step, start: goTo, next, back, close }}>
      {children}
    </TourContext.Provider>
  );
}

export function useTour() {
  const context = useContext(TourContext);
  if (!context) throw new Error("useTour must be used inside TourProvider");
  return context;
}