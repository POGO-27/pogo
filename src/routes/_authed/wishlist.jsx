import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Sparkles, ExternalLink, Trash2, Archive, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/common/PageHeader";
import AddButton from "@/components/common/AddButton";
import RecordDialog from "@/components/common/RecordDialog";
import EmptyState from "@/components/common/EmptyState";
import useCollection from "@/hooks/useCollection";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/wishlist")({
  head: () => ({ meta: [{ title: "Wishlist · Pogo" }] }),
  component: WishlistPage,
});

const FIELDS = [
  { name: "name", label: "Item", type: "text", required: true, span: 2, placeholder: "Ceramic mug" },
  { name: "description", label: "Description", type: "textarea" },
  { name: "price", label: "Price", type: "number" },
  { name: "currency", label: "Currency", type: "text", placeholder: "USD" },
  { name: "priority", label: "Priority", type: "select", options: [
    { value: "low", label: "Low" },
    { value: "medium", label: "Medium" },
    { value: "high", label: "High" },
  ] },
  { name: "category", label: "Category", type: "text" },
  { name: "store", label: "Store", type: "text" },
  { name: "link", label: "Link", type: "text", placeholder: "https://" },
  { name: "status", label: "Status", type: "select", options: [
    { value: "wishlist", label: "Wishlist" },
    { value: "waiting", label: "Waiting for" },
    { value: "purchased", label: "Purchased" },
    { value: "archived", label: "Archived" },
  ] },
  { name: "notes", label: "Notes", type: "textarea" },
];

const TABS = [
  { key: "wishlist", label: "Wishlist" },
  { key: "waiting", label: "Waiting for" },
  { key: "purchased", label: "Purchased" },
  { key: "archived", label: "Archived" },
];

function WishlistPage() {
  const [tab, setTab] = useState("wishlist");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const { items, loading, create, update, remove } = useCollection("WishlistItem", {}, { sort: "-created_date", limit: 200 });

  const visible = useMemo(() => items.filter((i) => (i.status || "wishlist") === tab), [items, tab]);
  const total = items.filter((i) => (i.status || "wishlist") === "wishlist").reduce((s, i) => s + (Number(i.price) || 0), 0);

  const submit = async (values) => {
    if (editing?.id) await update(editing.id, values);
    else await create({ ...values, status: values.status || "wishlist" });
    toast.success(editing ? "Updated" : "Added to your wishlist");
  };

  return (
    <div className="mx-auto w-full max-w-4xl">
      <PageHeader
        eyebrow="Personal life"
        title="Wishlist"
        description="Things you would love, things you are waiting on, and things already yours."
        action={<AddButton onClick={() => { setEditing(null); setOpen(true); }} label="Add item" />}
      />

      <div className="mb-4 flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-[12.5px] transition",
              tab === t.key ? "bg-[hsl(var(--primary))] text-primary-foreground" : "bg-card text-muted-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
        <span className="ml-auto self-center text-[11.5px] text-muted-foreground">Wishlist total: ${total.toFixed(2)}</span>
      </div>

      {loading ? (
        <div className="h-40 animate-pulse rounded-3xl bg-muted" />
      ) : visible.length === 0 ? (
        <div className="surface rounded-3xl">
          <EmptyState
            title={tab === "purchased" ? "Nothing purchased yet" : tab === "waiting" ? "Nothing on hold" : "Your wishlist is empty"}
            description="Save something you are dreaming about, or track an order you are waiting for."
            action={<AddButton onClick={() => setOpen(true)} label="Add an item" />}
          />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {visible.map((item) => (
            <div key={item.id} className="surface rounded-3xl p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-medium">{item.name}</p>
                  <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                    {item.category || "Uncategorised"}
                    {item.store ? ` · ${item.store}` : ""}
                  </p>
                </div>
                <span className="shrink-0 text-[13px] font-medium">
                  {item.price ? `${item.currency || "USD"} ${Number(item.price).toFixed(2)}` : "—"}
                </span>
              </div>
              {item.description ? <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">{item.description}</p> : null}
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[11.5px]">
                <span className="rounded-full bg-[hsl(var(--sky))] px-2 py-0.5 capitalize">{item.priority || "medium"}</span>
                {item.link ? (
                  <a href={item.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[hsl(var(--sky-muted))] hover:underline">
                    <ExternalLink className="h-3 w-3" /> Link
                  </a>
                ) : null}
                <div className="ml-auto flex items-center gap-2">
                  {tab === "wishlist" ? (
                    <>
                      <button onClick={() => update(item.id, { status: "waiting" })} className="text-muted-foreground hover:text-foreground">
                        Wait
                      </button>
                      <button onClick={() => update(item.id, { status: "purchased" })} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
                        <ShoppingBag className="h-3 w-3" /> Bought
                      </button>
                    </>
                  ) : null}
                  <button onClick={() => update(item.id, { status: "archived" })} className="text-muted-foreground hover:text-foreground" aria-label="Archive">
                    <Archive className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => { setEditing(item); setOpen(true); }} className="text-muted-foreground hover:text-foreground">
                    Edit
                  </button>
                  <button onClick={() => remove(item.id)} className="text-muted-foreground hover:text-destructive" aria-label="Delete">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <RecordDialog
        open={open}
        onOpenChange={(o) => { setOpen(o); if (!o) setEditing(null); }}
        title={editing ? "Edit item" : "New wishlist item"}
        fields={FIELDS}
        record={editing}
        onSubmit={submit}
      />

      <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Sparkles className="h-3 w-3" /> Pogo never buys anything for you. This is a list, not a checkout.
      </p>
    </div>
  );
}