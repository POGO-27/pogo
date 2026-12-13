import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Plus, Target, Trash2, PartyPopper } from "lucide-react";
import confetti from "canvas-confetti";
import { toast } from "sonner";
import PageHeader from "@/components/common/PageHeader";
import AddButton from "@/components/common/AddButton";
import RecordDialog from "@/components/common/RecordDialog";
import EmptyState from "@/components/common/EmptyState";
import useCollection from "@/hooks/useCollection";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { fmtDate, daysUntil } from "@/lib/dates";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/goals")({
  head: () => ({ meta: [{ title: "Goals · Pogo" }] }),
  component: GoalsPage,
});

const FIELDS = [
  { name: "title", label: "Goal", type: "text", required: true, span: 2, placeholder: "Run a half marathon" },
  { name: "description", label: "Description", type: "textarea" },
  { name: "horizon", label: "Horizon", type: "select", options: [
    { value: "short", label: "Short term" },
    { value: "long", label: "Long term" },
  ] },
  { name: "category", label: "Category", type: "text", placeholder: "Health, career, creative…" },
  { name: "target_date", label: "Target date", type: "date" },
  { name: "progress", label: "Progress %", type: "number" },
];

function GoalsPage() {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [drafts, setDrafts] = useState({});
  const { items: goals, loading, create, update, remove } = useCollection("Goal", { status: { $ne: "archived" } }, { sort: "target_date", limit: 100 });

  const submit = async (values) => {
    if (editing?.id) await update(editing.id, values);
    else await create({ ...values, status: "active", milestones: [] });
    toast.success(editing ? "Goal updated" : "Goal added");
  };

  const recalc = (goal, milestones) => {
    const done = milestones.filter((m) => m.done).length;
    const progress = milestones.length ? Math.round((done / milestones.length) * 100) : goal.progress || 0;
    return { milestones, progress };
  };

  const addMilestone = async (goal) => {
    const text = (drafts[goal.id] || "").trim();
    if (!text) return;
    const next = [...(goal.milestones || []), { id: crypto.randomUUID(), title: text, done: false }];
    setDrafts((d) => ({ ...d, [goal.id]: "" }));
    await update(goal.id, recalc(goal, next));
  };

  const celebrate = async (goal) => {
    confetti({ particleCount: 90, spread: 70, origin: { y: 0.7 }, colors: ["#C7E2F2", "#8FB9D5", "#F8F5ED", "#DCE9E0"] });
    await update(goal.id, { status: "achieved", progress: 100 });
    toast.success("Goal achieved. Pogo is jumping for you.");
  };

  return (
    <div className="mx-auto w-full max-w-5xl">
      <PageHeader
        eyebrow="Personal life"
        title="Goals"
        description="The bigger picture, broken into milestones you can actually tick off."
        action={<AddButton onClick={() => { setEditing(null); setOpen(true); }} label="New goal" />}
      />

      {loading ? (
        <div className="h-40 animate-pulse rounded-3xl bg-muted" />
      ) : goals.length === 0 ? (
        <div className="surface rounded-3xl">
          <EmptyState
            title="No goals yet"
            description="Pogo is excited about what you could reach. Add one goal to begin."
            action={<AddButton onClick={() => setOpen(true)} label="Set a goal" />}
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {goals.map((goal) => {
            const milestones = goal.milestones || [];
            const achieved = goal.status === "achieved";
            const left = daysUntil(goal.target_date);
            return (
              <div key={goal.id} className={cn("surface rounded-3xl p-5", achieved && "opacity-80")}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-[15px] font-medium">{goal.title}</h2>
                    <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                      {goal.horizon === "long" ? "Long term" : "Short term"}
                      {goal.category ? ` · ${goal.category}` : ""}
                      {goal.target_date ? ` · ${fmtDate(goal.target_date)}` : ""}
                      {left !== null && left >= 0 ? ` · ${left}d left` : ""}
                    </p>
                  </div>
                  <button onClick={() => { setEditing(goal); setOpen(true); }} className="rounded-full px-2 py-1 text-[11.5px] text-muted-foreground hover:text-foreground">
                    Edit
                  </button>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-[hsl(var(--sky-muted))] transition-all" style={{ width: `${goal.progress || 0}%` }} />
                  </div>
                  <span className="text-[11.5px] text-muted-foreground">{goal.progress || 0}%</span>
                </div>

                <ul className="mt-3 space-y-1.5">
                  {milestones.map((m) => (
                    <li key={m.id} className="flex items-center gap-2">
                      <button
                        onClick={async () => {
                          const next = milestones.map((x) => (x.id === m.id ? { ...x, done: !x.done } : x));
                          const patch = recalc(goal, next);
                          await update(goal.id, patch);
                          if (patch.progress === 100) celebrate({ ...goal, ...patch });
                        }}
                        className={cn(
                          "flex h-4 w-4 items-center justify-center rounded-full border",
                          m.done ? "border-[hsl(var(--sky-muted))] bg-[hsl(var(--sky-muted))] text-white" : "border-border",
                        )}
                        aria-label="Toggle milestone"
                      >
                        {m.done ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
                      </button>
                      <span className={cn("flex-1 text-[12.5px]", m.done && "strike-through text-muted-foreground")}>{m.title}</span>
                      <button
                        onClick={() => update(goal.id, recalc(goal, milestones.filter((x) => x.id !== m.id)))}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="Remove milestone"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>

                <div className="mt-2 flex gap-2">
                  <Input
                    value={drafts[goal.id] || ""}
                    onChange={(e) => setDrafts((d) => ({ ...d, [goal.id]: e.target.value }))}
                    onKeyDown={(e) => e.key === "Enter" && addMilestone(goal)}
                    placeholder="Add a milestone"
                    className="h-8 rounded-full text-[12px]"
                  />
                  <Button size="icon" className="h-8 w-8 shrink-0 rounded-full" onClick={() => addMilestone(goal)} aria-label="Add milestone">
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-border/60 pt-3">
                  <Textarea
                    defaultValue={goal.review_notes || ""}
                    onBlur={(e) => e.target.value !== (goal.review_notes || "") && update(goal.id, { review_notes: e.target.value })}
                    placeholder="Review notes: what is working?"
                    rows={2}
                    className="rounded-2xl text-[12px]"
                  />
                </div>

                <div className="mt-3 flex gap-2">
                  {!achieved ? (
                    <Button size="sm" variant="outline" className="rounded-full" onClick={() => celebrate(goal)}>
                      <PartyPopper className="mr-1.5 h-3.5 w-3.5" /> Mark achieved
                    </Button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[hsl(var(--sage))] px-3 py-1 text-[11.5px]">
                      <Target className="h-3.5 w-3.5" /> Achieved
                    </span>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="rounded-full text-destructive hover:text-destructive"
                    onClick={async () => { await remove(goal.id); toast.success("Goal deleted"); }}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <RecordDialog
        open={open}
        onOpenChange={(o) => { setOpen(o); if (!o) setEditing(null); }}
        title={editing ? "Edit goal" : "New goal"}
        fields={FIELDS}
        record={editing}
        onSubmit={submit}
      />
    </div>
  );
}