import { db } from "@/lib/db";
import { uploadPrivateFile, createPrivateFileSignedUrl, deletePrivateFile, deletePrivateFiles } from "@/lib/private-files";

import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plane, Plus, Trash2, Upload, Check } from "lucide-react";
import { toast } from "sonner";

import PageHeader from "@/components/common/PageHeader";
import AddButton from "@/components/common/AddButton";
import RecordDialog from "@/components/common/RecordDialog";
import EmptyState from "@/components/common/EmptyState";
import useCollection from "@/hooks/useCollection";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { fmtDate, daysUntil } from "@/lib/dates";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/travel")({
  head: () => ({ meta: [{ title: "Travel · Pogo" }] }),
  component: TravelPage,
});

const FIELDS = [
  { name: "title", label: "Trip name", type: "text", required: true, span: 2, placeholder: "Long weekend in Lisbon" },
  { name: "destination", label: "Destination", type: "text", required: true },
  { name: "start_date", label: "Starts", type: "date" },
  { name: "end_date", label: "Ends", type: "date" },
  { name: "status", label: "Status", type: "select", options: [
    { value: "planning", label: "Planning" },
    { value: "upcoming", label: "Upcoming" },
    { value: "past", label: "Past" },
  ] },
  { name: "budget", label: "Budget", type: "number" },
  { name: "description", label: "Description", type: "textarea" },
];

const SECTIONS = [
  { key: "flights", label: "Flights" },
  { key: "stays", label: "Hotels" },
  { key: "reservations", label: "Reservations" },
];

function TravelPage() {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [active, setActive] = useState(null);
  const [drafts, setDrafts] = useState({});
  const { items: trips, loading, create, update, remove } = useCollection("Trip", {}, { sort: "start_date", limit: 100 });

  const submit = async (values) => {
    if (editing?.id) await update(editing.id, values);
    else await create({ ...values, flights: [], stays: [], reservations: [], itinerary: [], packing: [], documents: [] });
    toast.success(editing ? "Trip updated" : "Trip created");
  };

  const addEntry = async (trip, key, fields) => {
    const entry = { id: crypto.randomUUID(), ...fields };
    const next = [...(trip[key] || []), entry];
    await update(trip.id, { [key]: next });
    setActive({ ...trip, [key]: next });
  };

  const removeEntry = async (trip, key, id) => {
    const removed = (trip[key] || []).find((entry) => entry.id === id);
    const next = (trip[key] || []).filter((entry) => entry.id !== id);
    await update(trip.id, { [key]: next });
    setActive({ ...trip, [key]: next });

    if (key === "documents" && removed?.file_uri) {
      try {
        await deletePrivateFile(removed.file_uri);
      } catch (error) {
        console.error("Travel file cleanup failed:", error);
        toast.error("Travel document removed, but its stored file could not be deleted.");
      }
    }
  };

  const uploadDoc = async (trip, file) => {
    let uploaded = null;
    try {
      uploaded = await uploadPrivateFile(file);
      const next = [
        ...(trip.documents || []),
        {
          id: crypto.randomUUID(),
          name: uploaded.file_name,
          file_uri: uploaded.file_uri,
          file_size: uploaded.file_size,
          file_type: uploaded.file_type,
        },
      ];
      await update(trip.id, { documents: next });
      setActive({ ...trip, documents: next });
      toast.success("Private travel document added");
    } catch (error) {
      if (uploaded?.file_uri) {
        try { await deletePrivateFile(uploaded.file_uri); }
        catch (cleanupError) { console.error("Travel upload cleanup failed:", cleanupError); }
      }
      toast.error(error?.message || "Could not upload travel document.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl">
      <PageHeader
        eyebrow="Personal life"
        title="Travel"
        description="Flights, stays, packing and the little details, all in one trip."
        action={<AddButton onClick={() => { setEditing(null); setOpen(true); }} label="New trip" />}
      />

      {loading ? (
        <div className="h-40 animate-pulse rounded-3xl bg-muted" />
      ) : trips.length === 0 ? (
        <div className="surface rounded-3xl">
          <EmptyState
            title="No trips planned"
            description="Add a trip and build the itinerary, packing list and reservations inside it."
            action={<AddButton onClick={() => setOpen(true)} label="Plan a trip" />}
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {trips.map((trip) => {
            const left = daysUntil(trip.start_date);
            return (
              <button key={trip.id} onClick={() => setActive(trip)} className="surface lift rounded-3xl p-5 text-left">
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <h2 className="truncate text-[15px] font-medium">{trip.title}</h2>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                      <Plane className="h-3 w-3" /> {trip.destination}
                    </p>
                  </div>
                  <span className="rounded-full bg-[hsl(var(--sky))] px-2.5 py-1 text-[10.5px] capitalize">{trip.status}</span>
                </div>
                <p className="mt-3 text-[12px] text-muted-foreground">
                  {fmtDate(trip.start_date)} – {fmtDate(trip.end_date)}
                  {left !== null && left > 0 ? ` · in ${left} days` : ""}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {(trip.packing || []).filter((p) => p.done).length}/{(trip.packing || []).length} packed ·{" "}
                  {(trip.itinerary || []).length} itinerary items
                </p>
              </button>
            );
          })}
        </div>
      )}

      <RecordDialog
        open={open}
        onOpenChange={(o) => { setOpen(o); if (!o) setEditing(null); }}
        title={editing ? "Edit trip" : "New trip"}
        fields={FIELDS}
        record={editing}
        onSubmit={submit}
      />

      <Sheet open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <SheetContent className="w-full overflow-y-auto p-0 sm:max-w-lg">
          <SheetTitle className="sr-only">Trip</SheetTitle>
          {active ? (
            <div className="p-5">
              <h2 className="font-heading text-[21px]">{active.title}</h2>
              <p className="mt-1 text-[12px] text-muted-foreground">
                {active.destination} · {fmtDate(active.start_date)} – {fmtDate(active.end_date)}
              </p>
              {active.description ? <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">{active.description}</p> : null}

              {SECTIONS.map((section) => (
                <div key={section.key} className="mt-5">
                  <p className="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{section.label}</p>
                  <ul className="space-y-1.5">
                    {(active[section.key] || []).map((entry) => (
                      <li key={entry.id} className="flex items-start gap-2 text-[12.5px]">
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{entry.label}</p>
                          <p className="text-[11px] text-muted-foreground">{entry.detail} {entry.when ? `· ${entry.when}` : ""}</p>
                        </div>
                        <button onClick={() => removeEntry(active, section.key, entry.id)} className="text-muted-foreground hover:text-destructive" aria-label="Remove">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-2 flex gap-1.5">
                    <Input
                      value={drafts[`${section.key}-label`] || ""}
                      onChange={(e) => setDrafts({ ...drafts, [`${section.key}-label`]: e.target.value })}
                      placeholder="Name"
                      className="h-8 rounded-full text-[12px]"
                    />
                    <Input
                      value={drafts[`${section.key}-detail`] || ""}
                      onChange={(e) => setDrafts({ ...drafts, [`${section.key}-detail`]: e.target.value })}
                      placeholder="Details"
                      className="h-8 rounded-full text-[12px]"
                    />
                    <Button
                      size="icon"
                      className="h-8 w-8 shrink-0 rounded-full"
                      onClick={async () => {
                        const label = (drafts[`${section.key}-label`] || "").trim();
                        if (!label) return;
                        await addEntry(active, section.key, { label, detail: drafts[`${section.key}-detail`] || "" });
                        setDrafts({ ...drafts, [`${section.key}-label`]: "", [`${section.key}-detail`]: "" });
                      }}
                      aria-label="Add"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}

              <div className="mt-5">
                <p className="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Itinerary</p>
                <ul className="space-y-1.5">
                  {(active.itinerary || []).map((item) => (
                    <li key={item.id} className="flex items-start gap-2 text-[12.5px]">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{item.day}</p>
                        <p className="text-[11px] text-muted-foreground">{item.title}</p>
                      </div>
                      <button onClick={() => removeEntry(active, "itinerary", item.id)} className="text-muted-foreground hover:text-destructive" aria-label="Remove">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex gap-1.5">
                  <Input
                    value={drafts.itinDay || ""}
                    onChange={(e) => setDrafts({ ...drafts, itinDay: e.target.value })}
                    placeholder="Day"
                    className="h-8 w-20 rounded-full text-[12px]"
                  />
                  <Input
                    value={drafts.itinTitle || ""}
                    onChange={(e) => setDrafts({ ...drafts, itinTitle: e.target.value })}
                    placeholder="What happens"
                    className="h-8 flex-1 rounded-full text-[12px]"
                  />
                  <Button
                    size="icon"
                    className="h-8 w-8 shrink-0 rounded-full"
                    onClick={async () => {
                      if (!(drafts.itinTitle || "").trim()) return;
                      await addEntry(active, "itinerary", { day: drafts.itinDay || "Day 1", title: drafts.itinTitle });
                      setDrafts({ ...drafts, itinDay: "", itinTitle: "" });
                    }}
                    aria-label="Add itinerary item"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div className="mt-5">
                <p className="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Packing list</p>
                <ul className="space-y-1.5">
                  {(active.packing || []).map((item) => (
                    <li key={item.id} className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          const next = (active.packing || []).map((p) => (p.id === item.id ? { ...p, done: !p.done } : p));
                          update(active.id, { packing: next });
                          setActive({ ...active, packing: next });
                        }}
                        className={cn(
                          "flex h-4 w-4 items-center justify-center rounded-full border",
                          item.done ? "border-[hsl(var(--sky-muted))] bg-[hsl(var(--sky-muted))] text-white" : "border-border",
                        )}
                        aria-label="Toggle packed"
                      >
                        {item.done ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
                      </button>
                      <span className={cn("flex-1 text-[12.5px]", item.done && "strike-through text-muted-foreground")}>{item.text}</span>
                      <button onClick={() => removeEntry(active, "packing", item.id)} className="text-muted-foreground hover:text-destructive" aria-label="Remove">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex gap-1.5">
                  <Input
                    value={drafts.packing || ""}
                    onChange={(e) => setDrafts({ ...drafts, packing: e.target.value })}
                    placeholder="Passport, charger…"
                    className="h-8 flex-1 rounded-full text-[12px]"
                  />
                  <Button
                    size="icon"
                    className="h-8 w-8 shrink-0 rounded-full"
                    onClick={async () => {
                      if (!(drafts.packing || "").trim()) return;
                      await addEntry(active, "packing", { text: drafts.packing, done: false });
                      setDrafts({ ...drafts, packing: "" });
                    }}
                    aria-label="Add packing item"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div className="mt-5">
                <p className="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Travel documents</p>
                <ul className="space-y-1">
                  {(active.documents || []).map((doc) => (
                    <li key={doc.id} className="flex items-center gap-2 text-[12px]">
                      <span className="flex-1 truncate">{doc.name}</span>
                      <button
                        onClick={async () => {
                          const { signed_url } = await createPrivateFileSignedUrl(doc.file_uri);
                          window.open(signed_url, "_blank", "noopener");
                        }}
                        className="text-[hsl(var(--sky-muted))] hover:underline"
                      >
                        Open
                      </button>
                      <button onClick={() => removeEntry(active, "documents", doc.id)} className="text-muted-foreground hover:text-destructive" aria-label="Remove">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
                <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-[11.5px] text-muted-foreground hover:text-foreground">
                  <Upload className="h-3.5 w-3.5" /> Add a private document (max 10 MB)
                  <input type="file" className="hidden" onChange={(e) => e.target.files?.[0] && uploadDoc(active, e.target.files[0])} />
                </label>
              </div>

              <div className="mt-6 flex gap-2 border-t border-border/70 pt-4">
                <Button variant="outline" size="sm" className="rounded-full" onClick={() => { setEditing(active); setOpen(true); }}>
                  Edit trip
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="rounded-full text-destructive"
                  onClick={async () => {
                    const fileUris = (active.documents || []).map((doc) => doc.file_uri).filter(Boolean);
                    await remove(active.id);
                    setActive(null);
                    try {
                      await deletePrivateFiles(fileUris);
                    } catch (error) {
                      console.error("Trip file cleanup failed:", error);
                      toast.error("Trip deleted, but one or more stored files could not be removed.");
                      return;
                    }
                    toast.success("Trip deleted");
                  }}
                >
                  Delete trip
                </Button>
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}