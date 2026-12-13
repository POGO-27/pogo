import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Plus, Trash2, Copy, Archive } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/common/PageHeader";
import AddButton from "@/components/common/AddButton";
import RecordDialog from "@/components/common/RecordDialog";
import EmptyState from "@/components/common/EmptyState";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import useCollection from "@/hooks/useCollection";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/lists")({
  head: () => ({ meta: [{ title: "Lists · Pogo" }] }),
  component: ListsPage,
});

const FIELDS = [
  { name: "name", label: "List name", type: "text", required: true, span: 2, placeholder: "Weekly reset" },
  { name: "description", label: "Description", type: "textarea" },
  {
    name: "type",
    label: "Type",
    type: "select",
    options: [
      { value: "checklist", label: "Checklist" },
      { value: "packing", label: "Packing" },
      { value: "template", label: "Template" },
    ],
  },
];

function ListsPage() {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [drafts, setDrafts] = useState({});
  const { items: lists, loading, create, update, remove } = useCollection("List", { archived: false }, { sort: "-created_date", limit: 200 });

  const submit = async (values) => {
    if (editing) await update(editing.id, values);
    else await create({ ...values, items: [] });
    toast.success(editing ? "List updated" : "List created");
  };

  const addItem = async (list) => {
    const text = (drafts[list.id] || "").trim();
    if (!text) return;
    await update(list.id, { items: [...(list.items || []), { id: crypto.randomUUID(), text, done: false }] });
    setDrafts((d) => ({ ...d, [list.id]: "" }));
  };

  return (
    <div className="mx-auto w-full max-w-5xl">
      <PageHeader
        eyebrow="Plan"
        title="Lists"
        description="Reusable checklists for the routines that repeat: packing, cleaning, weekly reset."
        action={<AddButton onClick={() => { setEditing(null); setOpen(true); }} label="New list" />}
      />

      {loading ? (
        <div className="h-40 animate-pulse rounded-3xl bg-muted" />
      ) : lists.length === 0 ? (
        <div className="surface rounded-3xl">
          <EmptyState
            title="No lists yet"
            description="Create a checklist you can run through whenever the routine comes around."
            action={<AddButton onClick={() => setOpen(true)} label="Create a list" />}
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {lists.map((list) => {
            const items = list.items || [];
            const done = items.filter((i) => i.done).length;
            return (
              <div key={list.id} className="surface rounded-3xl p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-[15px] font-medium">{list.name}</h2>
                    <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                      {list.type} · {done}/{items.length} done
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={async () => {
                        await create({ name: `${list.name} (copy)`, description: list.description, type: list.type, items: (list.items || []).map((i) => ({ ...i, id: crypto.randomUUID(), done: false })) });
                        toast.success("List duplicated");
                      }}
                      className="rounded-full p-1.5 text-muted-foreground hover:text-foreground"
                      aria-label="Duplicate list"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={async () => {
                        await update(list.id, { archived: true });
                        toast.success("List archived");
                      }}
                      className="rounded-full p-1.5 text-muted-foreground hover:text-foreground"
                      aria-label="Archive list"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => { setEditing(list); setOpen(true); }} className="rounded-full p-1.5 text-muted-foreground hover:text-foreground" aria-label="Edit list">
                      <Plus className="h-3.5 w-3.5 rotate-45" />
                    </button>
                  </div>
                </div>

                <ul className="mt-3 space-y-1.5">
                  {items.map((item) => (
                    <li key={item.id} className="flex items-center gap-2">
                      <button
                        onClick={() => update(list.id, { items: items.map((x) => (x.id === item.id ? { ...x, done: !x.done } : x)) })}
                        className={cn(
                          "flex h-4 w-4 items-center justify-center rounded-full border",
                          item.done ? "border-[hsl(var(--sky-muted))] bg-[hsl(var(--sky-muted))] text-white" : "border-border",
                        )}
                        aria-label="Toggle item"
                      >
                        {item.done ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
                      </button>
                      <span className={cn("flex-1 text-[12.5px]", item.done && "strike-through text-muted-foreground")}>{item.text}</span>
                      <button
                        onClick={() => update(list.id, { items: items.filter((x) => x.id !== item.id) })}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex gap-2">
                  <Input
                    value={drafts[list.id] || ""}
                    onChange={(e) => setDrafts((d) => ({ ...d, [list.id]: e.target.value }))}
                    onKeyDown={(e) => e.key === "Enter" && addItem(list)}
                    placeholder="Add an item"
                    className="h-8 rounded-full text-[12px]"
                  />
                  <Button size="icon" className="h-8 w-8 shrink-0 rounded-full" onClick={() => addItem(list)} aria-label="Add item">
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <button onClick={() => setConfirm(list)} className="mt-3 text-[11px] text-muted-foreground hover:text-destructive">
                  Delete list
                </button>
              </div>
            );
          })}
        </div>
      )}

      <RecordDialog
        open={open}
        onOpenChange={(o) => { setOpen(o); if (!o) setEditing(null); }}
        title={editing ? "Edit list" : "New list"}
        fields={FIELDS}
        record={editing}
        onSubmit={submit}
      />

      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Delete this list?"
        description="The list and its items are removed permanently."
        onConfirm={async () => {
          await remove(confirm.id);
          toast.success("List deleted");
        }}
      />
    </div>
  );
}