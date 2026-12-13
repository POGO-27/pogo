import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import Pogo from "@/components/pogo/Pogo";
import { LEGAL_DOCS, LEGAL_UPDATED } from "@/lib/legal";

export default function LegalPage({ doc }) {
  return (
    <div className="app-ambient min-h-screen">
      <div className="mx-auto max-w-2xl px-5 py-8">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </Link>
          <div className="flex items-center gap-2">
            <Pogo size="xs" />
            <span className="font-heading text-[16px]">Pogo</span>
          </div>
        </div>

        <article className="glass-panel rounded-3xl p-6 sm:p-8">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Last updated {LEGAL_UPDATED}</p>
          <h1 className="mt-2 font-heading text-[28px] leading-tight">{doc.title}</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{doc.intro}</p>

          <div className="mt-6 space-y-5">
            {doc.sections.map((s) => (
              <section key={s.heading}>
                <h2 className="text-[15px] font-medium">{s.heading}</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{s.body}</p>
              </section>
            ))}
          </div>

          <p className="mt-8 rounded-2xl bg-[hsl(var(--sky))] p-3 text-[11.5px] leading-relaxed text-foreground/80">
            Placeholders in square brackets are intentionally unfinished. They must be completed and the policy reviewed
            before Pogo is offered publicly. This document is not legal advice.
          </p>
        </article>

        <nav className="mt-5 flex flex-wrap gap-x-4 gap-y-2 px-1">
          {LEGAL_DOCS.map((d) => (
            <Link key={d.slug} to={`/legal/${d.slug}`} className="text-[11.5px] text-muted-foreground hover:text-foreground">
              {d.title}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}