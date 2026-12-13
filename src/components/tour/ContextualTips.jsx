import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { Lightbulb, X } from "lucide-react";
import Pogo from "@/components/pogo/Pogo";
import { useProfile } from "@/components/app/ProfileProvider";
import { useAuth } from "@/lib/AuthContext";
import { useTour } from "./TourProvider";
import { PAGE_TIPS } from "./tourData";

/** One short, page-specific tip, shown once per browser profile and dismissible. */
export default function ContextualTips() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { profile } = useProfile();
  const { user } = useAuth();
  const { open: tourOpen } = useTour();
  const [tip, setTip] = useState(null);

  useEffect(() => {
    setTip(null);
    if (tourOpen || !profile || !user?.id) return undefined;
    if (profile.contextual_tips === false) return undefined;
    if (pathname === "/onboarding") return undefined;

    const entry = PAGE_TIPS[pathname];
    if (!entry) return undefined;

    const key = `pogo.tip.${user.id}.${pathname}`;
    try {
      if (localStorage.getItem(key)) return undefined;
    } catch {
      return undefined;
    }

    const timer = setTimeout(() => {
      setTip(entry);
      try {
        localStorage.setItem(key, "1");
      } catch {
        /* the tip simply shows again next time */
      }
    }, 1800);

    return () => clearTimeout(timer);
  }, [pathname, tourOpen, profile?.contextual_tips, user?.id]);

  useEffect(() => {
    if (!tip) return undefined;
    const timer = setTimeout(() => setTip(null), 14000);
    return () => clearTimeout(timer);
  }, [tip]);

  return (
    <AnimatePresence>
      {tip ? (
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.98 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-3 bottom-24 z-40 sm:right-auto sm:w-[326px] lg:bottom-6 lg:left-[272px]"
          role="status"
        >
          <div className="glass flex items-start gap-2.5 rounded-[22px] p-3 shadow-[var(--shadow-float)]">
            <Pogo size="xs" mood={tip.mood} prop={tip.prop} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 text-[11px] font-medium text-foreground">
                <Lightbulb className="h-3 w-3 text-[hsl(var(--sky-muted))]" /> {tip.title}
              </p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">{tip.body}</p>
            </div>
            <button
              type="button"
              onClick={() => setTip(null)}
              aria-label="Dismiss this tip"
              className="-mr-1 -mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted/70 hover:text-foreground"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}