import { Link } from "@tanstack/react-router";
import Pogo from "@/components/pogo/Pogo";
import { LEGAL_DOCS } from "@/lib/legal";

// Full-screen card shared by the auth pages, styled to match Pogo.
export function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <div className="app-ambient flex min-h-screen flex-col items-center justify-center px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] text-foreground">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <Pogo size="md" className="mx-auto" />
          <p className="mt-2 font-heading text-[26px] leading-none tracking-tight">Pogo</p>
          <p className="mt-1.5 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Your personal planner</p>
        </div>
        <div className="glass-panel rounded-[28px] p-6 sm:p-8">
          <h1 className="font-heading text-[22px] leading-tight">{title}</h1>
          {subtitle ? <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">{subtitle}</p> : null}
          <div className="mt-5">{children}</div>
        </div>
        {footer ? <p className="mt-4 text-center text-[12.5px] text-muted-foreground">{footer}</p> : null}
        <nav className="mt-5 flex flex-wrap justify-center gap-x-3 gap-y-1.5">
          {LEGAL_DOCS.map((doc) => (
            <Link key={doc.slug} to={`/legal/${doc.slug}`} className="text-[10.5px] text-muted-foreground/80 hover:text-foreground">
              {doc.title}
            </Link>
          ))}
        </nav>
        <p className="mt-2 text-center text-[10px] text-muted-foreground/70">A happier way to organize life.</p>
      </div>
    </div>
  );
}