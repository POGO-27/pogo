import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Cake, Gift, Plus, Trash2, Check } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/common/PageHeader";
import AddButton from "@/components/common/AddButton";
import RecordDialog from "@/components/common/RecordDialog";
import EmptyState from "@/components/common/EmptyState";
import useCollection from "@/hooks/useCollection";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { daysUntil, nextAnnual, fmtDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/dates")({
  head: () => ({ meta: [{ title: "Important dates · Pogo" }] }),
  component: DatesPage,
});

const FIELDS = [
  { name: "name", label: "Occasion", type: "text", required: true, span: 2, placeholder: "Maya's birthday" },
  { name: "person", label: "Who it is for", type: "text" },
  { name: "type", label: "Type", type: "select", options: [
    { value: "birthday", label: "Birthday" },
    { value: "anniversary", label: "Anniversary" },
    { value: "occasion", label: "Other occasion" },
  ] },
  { name: "date", label: "Date", type: "date", required: true },
  { name: "reminder_days", label: "Remind me (days before)", type: "number" },
  { name: "recurring", label: "Repeats every year", type: "checkbox" },
  { name: "notes", label: "Notes", type: "textarea" },
];

function DatesPage() {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [drafts, setDrafts] = useState({});
  const { items: occasions, loading, create, update, remove } = useCollection("Occasion", {}, { sort: "date", limit: 200 });

  const sorted = [...occasions]
    .map((o) => ({ ...o, next: o.recurring ? nextAnnual(o.date) : new Date(o.date) }))
    .sort((a, b) => a.next - b.next);

  const submit = async (values) => {
    if (editing?.id) await update(editing.id, values);
    else await create({ ...values, gift_ideas: [], recurring: values.recurring ?? true });
    toast.success(editing ? "Updated" : "Date saved");
  };

  const addGift = async (occasion) => {
    const text = (drafts[occasion.id] || "").trim();
    if (!text) return;
    await update(occasion.id, { gift_ideas: [...(occasion.gift_ideas || []), { id: crypto.randomUUID(), text, done: false }] });
    setDrafts((d) => ({ ...d, [occasion.id]: "" }));
  };

  return (
    <div className="mx-auto w-full max-w-4xl">
      <PageHeader
        eyebrow="Personal life"
        title="Important dates"
        description="Birthdays, anniversaries and the occasions you never want to miss."
        action={<AddButton onClick={() => { setEditing(null); setOpen(true); }} label="Add date" />}
      />

      {loading ? (
        <div className="h-40 animate-pulse rounded-3xl bg-muted" />
      ) : sorted.length === 0 ? (
        <div className="surface rounded-3xl">
          <EmptyState
            title="No dates saved"
            description="Add a birthday and Pogo will keep an eye on the countdown with you."
            action={<AddButton onClick={() => setOpen(true)} label="Add a date" />}
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {sorted.map((o) => {
            const left = daysUntil(o.next);
            return (
              <div key={o.id} className="surface rounded-3xl p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-[15px] font-medium">{o.name}</h2>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                      {o.type === "birthday" ? <Cake className="h-3 w-3" /> : <Gift className="h-3 w-3" />}
                      {fmtDate(o.next, { month: "long", day: "numeric" })}
                      {o.person ? ` · ${o.person}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[hsl(var(--sky))] px-2.5 py-1 text-[11px]">
                    {left === 0 ? "Today" : `in ${left}d`}
                  </span>
                </div>

                <p className="mt-2 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Gift ideas</p>
                <ul className="mt-1 space-y-1">
                  {(o.gift_ideas || []).map((g) => (
                    <li key={g.id} className="flex items-center gap-2">
                      <button
                        onClick={() => update(o.id, { gift_ideas: (o.gift_ideas || []).map((x) => (x.id === g.id ? { ...x, done: !x.done } : x)) })}
                        className={cn(
                          "flex h-4 w-4 items-center justify-center rounded-full border",
                          g.done ? "border-[hsl(var(--sky-muted))] bg-[hsl(var(--sky-muted))] text-white" : "border-border",
                        )}
                        aria-label="Toggle gift"
                      >
                        {g.done ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
                      </button>
                      <span className={cn("flex-1 text-[12px]", g.done && "strike-through text-muted-foreground")}>{g.text}</span>
                      <button
                        onClick={() => update(o.id, { gift_ideas: (o.gift_ideas || []).filter((x) => x.id !== g.id) })}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="Remove gift"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                  {(o.gift_ideas || []).length === 0 ? <li className="text-[11.5px] text-muted-foreground">Nothing noted yet.</li> : null}
                </ul>
                <div className="mt-2 flex gap-1.5">
                  <Input
                    value={drafts[o.id] || ""}
                    onChange={(e) => setDrafts((d) => ({ ...d, [o.id]: e.target.value }))}
                    onKeyDown={(e) => e.key === "Enter" && addGift(o)}
                    placeholder="Gift idea"
                    className="h-8 rounded-full text-[12px]"
                  />
                  <Button size="icon" className="h-8 w-8 shrink-0 rounded-full" onClick={() => addGift(o)} aria-label="Add gift idea">
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="mt-3 flex gap-3 border-t border-border/60 pt-3 text-[11.5px] text-muted-foreground">
                  <button onClick={() => { setEditing(o); setOpen(true); }} className="hover:text-foreground">Edit</button>
                  <button onClick={() => remove(o.id)} className="hover:text-destructive">Delete</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <RecordDialog
        open={open}
        onOpenChange={(o) => { setOpen(o); if (!o) setEditing(null); }}
        title={editing ? "Edit date" : "New important date"}
        fields={FIELDS}
        record={editing}
        onSubmit={submit}
      />
    </div>
  );
}