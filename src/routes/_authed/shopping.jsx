import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Trash2, ShoppingBasket, Store, Copy } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/common/PageHeader";
import AddButton from "@/components/common/AddButton";
import RecordDialog from "@/components/common/RecordDialog";
import EmptyState from "@/components/common/EmptyState";
import useCollection from "@/hooks/useCollection";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import Pogo from "@/components/pogo/Pogo";

export const Route = createFileRoute("/_authed/shopping")({
  head: () => ({ meta: [{ title: "Shopping · Pogo" }] }),
  component: ShoppingPage,
});

const LIST_FIELDS = [
  { name: "name", label: "List name", type: "text", required: true, span: 2, placeholder: "Weekly groceries" },
  { name: "type", label: "Type", type: "select", options: [
    { value: "groceries", label: "Groceries" },
    { value: "shopping", label: "Shopping" },
  ] },
  { name: "store", label: "Store", type: "text", placeholder: "Corner market" },
  { name: "budget", label: "Budget", type: "number" },
  { name: "notes", label: "Notes", type: "textarea" },
  { name: "is_template", label: "Save as reusable template", type: "checkbox" },
];

const CATEGORIES = ["Produce", "Dairy", "Pantry", "Frozen", "Household", "Personal", "Other"];

function ShoppingPage() {
  const [selectedId, setSelectedId] = useState(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState({ name: "", quantity: "1", price: "", category: "Other" });

  const { items: lists, loading, create: createList, update: updateList, remove: removeList } = useCollection(
    "ShoppingList",
    { archived: false },
    { sort: "-created_date", limit: 100 },
  );
  const { items: allItems, create: createItem, update: updateItem, remove: removeItem } = useCollection("ShoppingItem", {}, { limit: 500 });

  const activeList = lists.find((l) => l.id === selectedId) || lists[0];
  const items = useMemo(() => allItems.filter((i) => i.list_id === activeList?.id), [allItems, activeList?.id]);
  const purchased = items.filter((i) => i.purchased);
  const total = items.reduce((sum, i) => sum + (Number(i.price) || 0), 0);
  const remaining = items.filter((i) => !i.purchased).reduce((sum, i) => sum + (Number(i.price) || 0), 0);

  const submitList = async (values) => {
    if (editing?.id) await updateList(editing.id, values);
    else {
      const created = await createList(values);
      setSelectedId(created.id);
    }
    toast.success(editing ? "List updated" : "List created");
  };

  const addItem = async () => {
    if (!draft.name.trim() || !activeList) return;
    await createItem({
      list_id: activeList.id,
      name: draft.name.trim(),
      quantity: draft.quantity || "1",
      price: draft.price ? Number(draft.price) : null,
      category: draft.category,
      store: activeList.store,
    });
    setDraft({ name: "", quantity: "1", price: "", category: "Other" });
  };

  return (
    <div className="mx-auto w-full max-w-5xl">
      <PageHeader
        eyebrow="Personal life"
        title="Shopping"
        description="Lists that remember quantities, prices and what is already in the basket."
        action={<AddButton onClick={() => { setEditing(null); setOpen(true); }} label="New list" />}
      />

      {loading ? (
        <div className="h-40 animate-pulse rounded-3xl bg-muted" />
      ) : lists.length === 0 ? (
        <div className="surface rounded-3xl">
          <EmptyState
            title="No shopping lists yet"
            description="Start a list before you head out. Pogo will hold the basket."
            action={<AddButton onClick={() => setOpen(true)} label="Create a list" />}
          />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
          <aside className="space-y-1.5">
            {lists.map((l) => {
              const count = allItems.filter((i) => i.list_id === l.id && !i.purchased).length;
              return (
                <button
                  key={l.id}
                  onClick={() => setSelectedId(l.id)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-left text-[13px] transition",
                    activeList?.id === l.id ? "bg-[hsl(var(--primary))] text-primary-foreground" : "bg-card hover:bg-muted/60",
                  )}
                >
                  <ShoppingBasket className="h-4 w-4 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{l.name}</span>
                  <span className="text-[11px] opacity-70">{count}</span>
                </button>
              );
            })}
          </aside>

          <div className="space-y-4">
            {activeList ? (
              <>
                <div className="surface rounded-3xl p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="font-heading text-[19px]">{activeList.name}</h2>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                        {activeList.store ? <><Store className="h-3 w-3" />{activeList.store}</> : activeList.type}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        onClick={async () => {
                          const created = await createList({ ...activeList, name: `${activeList.name} (copy)`, is_template: false });
                          const copies = items.map((i) => ({ ...i, list_id: created.id, purchased: false }));
                          if (copies.length) await Promise.all(copies.map(({ id, created_date, updated_date, created_by_id, created_by, ...rest }) => createItem(rest)));
                          toast.success("List reused");
                          setSelectedId(created.id);
                        }}
                      >
                        <Copy className="mr-1 h-3.5 w-3.5" /> Reuse
                      </Button>
                      <Button variant="outline" size="sm" className="rounded-full" onClick={() => { setEditing(activeList); setOpen(true); }}>
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="rounded-full text-destructive"
                        onClick={async () => {
                          await removeList(activeList.id);
                          setSelectedId(null);
                          toast.success("List deleted");
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-2xl bg-[hsl(var(--sky))] p-2.5">
                      <p className="font-heading text-[17px]">{purchased.length}/{items.length}</p>
                      <p className="text-[10.5px] text-muted-foreground">in basket</p>
                    </div>
                    <div className="rounded-2xl bg-muted p-2.5">
                      <p className="font-heading text-[17px]">${total.toFixed(2)}</p>
                      <p className="text-[10.5px] text-muted-foreground">estimated total</p>
                    </div>
                    <div className="rounded-2xl bg-[hsl(var(--sage))] p-2.5">
                      <p className="font-heading text-[17px]">${remaining.toFixed(2)}</p>
                      <p className="text-[10.5px] text-muted-foreground">left to buy</p>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-[hsl(var(--sky-muted))] transition-all"
                      style={{ width: `${items.length ? (purchased.length / items.length) * 100 : 0}%` }}
                    />
                  </div>
                </div>

                <div className="surface rounded-3xl p-5">
                  <div className="mb-3 flex flex-wrap gap-2">
                    <Input
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      onKeyDown={(e) => e.key === "Enter" && addItem()}
                      placeholder="Add an item"
                      className="min-w-[140px] flex-1 rounded-full"
                    />
                    <Input
                      value={draft.quantity}
                      onChange={(e) => setDraft({ ...draft, quantity: e.target.value })}
                      placeholder="Qty"
                      className="w-[68px] rounded-full"
                    />
                    <Input
                      value={draft.price}
                      onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                      placeholder="Price"
                      type="number"
                      className="w-[86px] rounded-full"
                    />
                    <Select value={draft.category} onValueChange={(v) => setDraft({ ...draft, category: v })}>
                      <SelectTrigger className="w-[120px] rounded-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map((c) => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button className="rounded-full" onClick={addItem}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>

                  {items.length === 0 ? (
                    <div className="flex flex-col items-center py-6">
                      <Pogo size="sm" prop="basket" mood="wag" />
                      <p className="mt-2 text-[12.5px] text-muted-foreground">Empty basket. Add the first item above.</p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-border/50">
                      {items.map((item) => (
                        <li key={item.id} className="flex items-center gap-3 py-2.5">
                          <button
                            onClick={() => updateItem(item.id, { purchased: !item.purchased })}
                            className={cn(
                              "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px]",
                              item.purchased ? "border-[hsl(var(--sky-muted))] bg-[hsl(var(--sky-muted))] text-white" : "border-border",
                            )}
                            aria-label={item.purchased ? "Mark as not bought" : "Mark as bought"}
                          >
                            {item.purchased ? "✓" : ""}
                          </button>
                          <div className="min-w-0 flex-1">
                            <p className={cn("truncate text-[13px]", item.purchased && "strike-through text-muted-foreground")}>
                              {item.name} {item.quantity && item.quantity !== "1" ? `× ${item.quantity}` : ""}
                            </p>
                            <p className="text-[11px] text-muted-foreground">{item.category}</p>
                          </div>
                          {item.price ? <span className="text-[12px] text-muted-foreground">${Number(item.price).toFixed(2)}</span> : null}
                          <button onClick={() => removeItem(item.id)} className="text-muted-foreground hover:text-destructive" aria-label="Remove item">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}

      <RecordDialog
        open={open}
        onOpenChange={(o) => { setOpen(o); if (!o) setEditing(null); }}
        title={editing ? "Edit list" : "New shopping list"}
        fields={LIST_FIELDS}
        record={editing}
        onSubmit={submitList}
      />
    </div>
  );
}