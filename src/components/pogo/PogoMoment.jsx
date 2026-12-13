import { AnimatePresence, motion } from "framer-motion";
import Pogo from "@/components/pogo/Pogo";

/** A small, short-lived celebration in the corner of the screen. */
export default function PogoMoment({ message, mood = "celebrate" }) {
  return (
    <AnimatePresence>
      {message ? (
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.96 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none fixed bottom-24 right-4 z-40 flex items-center gap-2 rounded-full border border-border/60 bg-card/90 py-1.5 pl-1.5 pr-4 shadow-[var(--shadow-float)] backdrop-blur-xl lg:bottom-6"
          role="status"
          aria-live="polite"
        >
          <Pogo size="xs" mood={mood} />
          <p className="max-w-[13rem] text-[12px] font-medium leading-snug text-foreground">{message}</p>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}