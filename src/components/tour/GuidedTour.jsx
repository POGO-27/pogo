import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import Pogo from "@/components/pogo/Pogo";
import { Button } from "@/components/ui/button";
import { useTour } from "./TourProvider";
import { TOUR_STEPS } from "./tourData";
import TourActivity from "./TourActivity";

function pickElement(selector) {
  let found = null;
  document.querySelectorAll(selector).forEach((element) => {
    if (found) return;
    const rect = element.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) found = element;
  });
  return found;
}

export default function GuidedTour() {
  const { open, step, next, back, close } = useTour();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [rect, setRect] = useState(null);
  const [activityDone, setActivityDone] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    setActivityDone(false);
  }, [step]);

  useEffect(() => {
    if (!open) {
      setRect(null);
      return undefined;
    }
    const route = TOUR_STEPS[step].route;
    let frame = 0;

    const measure = (allowScroll = false) => {
      const element =
        pickElement(`[data-tour-nav="${route}"]`) || pickElement('[data-tour="page-title"]');
      if (!element) {
        setRect(null);
        return;
      }
      const box = element.getBoundingClientRect();
      if (allowScroll && (box.top < 70 || box.bottom > window.innerHeight - 70)) {
        element.scrollIntoView({ block: "center", behavior: "smooth" });
      }
      const current = element.getBoundingClientRect();
      setRect({ top: current.top, left: current.left, width: current.width, height: current.height });
    };

    measure(true);
    const first = setTimeout(() => measure(true), 240);
    const second = setTimeout(() => measure(true), 640);
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => measure(false));
    };

    const onResize = () => measure(false);

    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      clearTimeout(first);
      clearTimeout(second);
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open, step, pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!open) return null;

  const current = TOUR_STEPS[step];
  const isLast = step === TOUR_STEPS.length - 1;
  const progress = Math.round(((step + 1) / TOUR_STEPS.length) * 100);
  const mood = isLast ? "celebrate" : activityDone ? "wag" : current.mood;

  return (
    <>
      <div className="pointer-events-none fixed inset-0 z-[55]" aria-hidden="true">
        {rect ? (
          <div
            className="absolute rounded-2xl border-2 border-[hsl(var(--sky-strong))] transition-[top,left,width,height] duration-300 ease-out"
            style={{
              top: rect.top - 6,
              left: rect.left - 6,
              width: rect.width + 12,
              height: rect.height + 12,
              boxShadow:
                "0 0 0 9999px hsl(var(--foreground) / 0.24), 0 0 22px hsl(var(--sky-muted) / 0.55)",
            }}
          />
        ) : (
          <div className="absolute inset-0 bg-foreground/25" />
        )}
      </div>

      <div className="fixed inset-x-3 bottom-24 z-[58] lg:inset-x-auto lg:bottom-auto lg:left-[272px] lg:top-1/2 lg:w-[366px] lg:-translate-y-1/2">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -16, y: 8 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 10, y: 4 }}
            transition={{ duration: reduceMotion ? 0 : 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="glass-panel max-h-[68vh] overflow-y-auto rounded-[26px] p-4 shadow-[var(--shadow-float)] lg:max-h-[74vh]"
            role="dialog"
            aria-label={`Guided tour: ${current.title}`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                Guided tour · {step + 1} of {TOUR_STEPS.length}
              </p>
              <button
                type="button"
                onClick={close}
                aria-label="Exit the guided tour"
                className="-mr-1 -mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted/70 hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-2 flex items-start gap-3">
              <div className="shrink-0">
                <Pogo size="sm" mood={mood} prop={current.prop} />
              </div>
              <div className="min-w-0 pt-0.5">
                <h3 className="font-heading text-[17px] leading-tight text-foreground">{current.title}</h3>
                <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{current.body}</p>
              </div>
            </div>

            {current.activity && !activityDone ? <TourActivity onDone={() => setActivityDone(true)} /> : null}

            <div className="mt-3 h-1 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-[hsl(var(--sky-muted))] transition-[width] duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="mt-3 flex items-center gap-1.5">
              <button
                type="button"
                onClick={close}
                className="rounded-full px-2 py-1 text-[11.5px] text-muted-foreground transition hover:text-foreground"
              >
                Skip tour
              </button>
              <div className="ml-auto flex items-center gap-1.5">
                {step > 0 ? (
                  <Button variant="ghost" size="sm" className="rounded-full" onClick={back}>
                    <ArrowLeft className="mr-1 h-3.5 w-3.5" /> Back
                  </Button>
                ) : null}
                <Button size="sm" className="rounded-full px-3.5" onClick={next}>
                  {isLast ? "Finish" : "Next"} <ArrowRight className="ml-1 h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </>
  );
}