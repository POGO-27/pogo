import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, ReceiptText, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/common/PageHeader";
import AddButton from "@/components/common/AddButton";
import RecordDialog from "@/components/common/RecordDialog";
import EmptyState from "@/components/common/EmptyState";
import useCollection from "@/hooks/useCollection";
import { fmtDate, daysUntil, addDays } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/bills")({
  head: () => ({ meta: [{ title: "Bills & subscriptions · Pogo" }] }),
  component: BillsPage,
});

const FIELDS = [
  { name: "name", label: "Name", type: "text", required: true, span: 2, placeholder: "Internet" },
  { name: "type", label: "Type", type: "select", options: [
    { value: "bill", label: "Bill" },
    { value: "subscription", label: "Subscription" },
  ] },
  { name: "amount", label: "Amount", type: "number", required: true },
  { name: "currency", label: "Currency", type: "text", placeholder: "USD" },
  { name: "due_date", label: "Due date", type: "date" },
  { name: "renewal_date", label: "Renewal date", type: "date" },
  { name: "recurrence", label: "Repeats", type: "select", options: [
    { value: "none", label: "One off" },
    { value: "weekly", label: "Weekly" },
    { value: "monthly", label: "Monthly" },
    { value: "yearly", label: "Yearly" },
  ] },
  { name: "category", label: "Category", type: "text", placeholder: "Utilities, streaming…" },
  { name: "reminder_days", label: "Remind me (days before)", type: "number" },
  { name: "notes", label: "Notes", type: "textarea" },
];

function advance(dateStr, recurrence) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (recurrence === "weekly") d.setDate(d.getDate() + 7);
  else if (recurrence === "monthly") d.setMonth(d.getMonth() + 1);
  else if (recurrence === "yearly") d.setFullYear(d.getFullYear() + 1);
  else return null;
  return d.toISOString();
}

function BillsPage() {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const { items: bills, loading, create, update, remove } = useCollection("Bill", {}, { sort: "due_date", limit: 200 });

  const monthlyTotal = useMemo(
    () =>
      bills
        .filter((b) => b.recurrence === "monthly")
        .reduce((sum, b) => sum + (Number(b.amount) || 0), 0),
    [bills],
  );
  const unpaid = bills.filter((b) => !b.paid);
  const paid = bills.filter((b) => b.paid);

  const submit = async (values) => {
    const payload = { ...values, currency: values.currency || "USD" };
    if (editing?.id) await update(editing.id, payload);
    else await create({ ...payload, paid: false, history: [] });
    toast.success(editing ? "Updated" : "Added");
  };

  const markPaid = async (bill) => {
    const history = [...(bill.history || []), { date: new Date().toISOString(), amount: Number(bill.amount) || 0 }];
    const nextDue = advance(bill.due_date, bill.recurrence);
    if (nextDue) {
      await update(bill.id, { paid: false, due_date: nextDue, history });
      toast.success("Logged. Next one scheduled.");
    } else {
      await update(bill.id, { paid: true, paid_date: new Date().toISOString(), history });
      toast.success("Marked as paid");
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl">
      <PageHeader
        eyebrow="Personal life"
        title="Bills & subscriptions"
        description="Track what is due and what renews. Pogo never processes payments."
        action={<AddButton onClick={() => { setEditing(null); setOpen(true); }} label="Add bill" />}
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="surface rounded-2xl p-4">
          <p className="text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">Monthly</p>
          <p className="mt-1 font-heading text-[22px]">${monthlyTotal.toFixed(2)}</p>
        </div>
        <div className="surface rounded-2xl p-4">
          <p className="text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">Unpaid</p>
          <p className="mt-1 font-heading text-[22px]">{unpaid.length}</p>
        </div>
        <div className="surface col-span-2 rounded-2xl p-4 sm:col-span-1">
          <p className="text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">Subscriptions</p>
          <p className="mt-1 font-heading text-[22px]">{bills.filter((b) => b.type === "subscription").length}</p>
        </div>
      </div>

      {loading ? (
        <div className="h-40 animate-pulse rounded-3xl bg-muted" />
      ) : bills.length === 0 ? (
        <div className="surface rounded-3xl">
          <EmptyState
            title="Nothing tracked yet"
            description="Add a bill or subscription to see what is coming up this month."
            action={<AddButton onClick={() => setOpen(true)} label="Add your first bill" />}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <section className="surface rounded-3xl p-5">
            <h2 className="mb-3 text-[15px] font-medium">Upcoming</h2>
            <ul className="space-y-2">
              {unpaid.map((bill) => {
                const left = daysUntil(bill.due_date);
                return (
                  <li key={bill.id} className="flex items-center gap-3 rounded-2xl border border-border/60 p-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[hsl(var(--sky))]">
                      {bill.type === "subscription" ? <RefreshCw className="h-4 w-4" /> : <ReceiptText className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium">{bill.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {bill.due_date ? fmtDate(bill.due_date) : "No date"}
                        {left !== null ? left >= 0 ? ` · in ${left}d` : " · overdue" : ""}
                        {bill.recurrence !== "none" ? ` · ${bill.recurrence}` : ""}
                      </p>
                    </div>
                    <span className="text-[13px] font-medium">{bill.currency || "USD"} {Number(bill.amount).toFixed(2)}</span>
                    <button
                      onClick={() => markPaid(bill)}
                      className="rounded-full bg-[hsl(var(--sky))] p-1.5"
                      aria-label={`Mark ${bill.name} paid`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => { setEditing(bill); setOpen(true); }} className="text-[11px] text-muted-foreground hover:text-foreground">
                      Edit
                    </button>
                    <button onClick={() => remove(bill.id)} className="text-muted-foreground hover:text-destructive" aria-label="Delete">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
              {unpaid.length === 0 ? <li className="py-4 text-center text-[12.5px] text-muted-foreground">Everything is paid. Lovely.</li> : null}
            </ul>
          </section>

          {paid.length > 0 ? (
            <section className="surface rounded-3xl p-5">
              <h2 className="mb-3 text-[15px] font-medium">Payment history</h2>
              <ul className="space-y-1.5">
                {paid.map((bill) => (
                  <li key={bill.id} className="flex items-center justify-between text-[12px] text-muted-foreground">
                    <span className={cn("truncate")}>{bill.name}</span>
                    <span>{bill.paid_date ? fmtDate(bill.paid_date) : "paid"} · {bill.currency || "USD"} {Number(bill.amount).toFixed(2)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[11px] text-muted-foreground">
                {(paid[0].history || []).length} logged payment{(paid[0].history || []).length === 1 ? "" : "s"} on your most recent bill.
              </p>
            </section>
          ) : null}
        </div>
      )}

      <RecordDialog
        open={open}
        onOpenChange={(o) => { setOpen(o); if (!o) setEditing(null); }}
        title={editing ? "Edit bill" : "New bill"}
        fields={FIELDS}
        record={editing}
        onSubmit={submit}
      />

      <p className="mt-4 text-[11px] text-muted-foreground">
        Pogo only records what you owe. It never asks for bank details and never moves money.
      </p>
    </div>
  );
}