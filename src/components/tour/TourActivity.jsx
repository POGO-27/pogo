const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { useState } from "react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

/** A real first task, created only when the user confirms it. */
export default function TourActivity({ onDone }) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("medium");
  const [due, setDue] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    if (!title.trim()) {
      setError("Give the task a name first.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await db.entities.Task.create({
        title: title.trim(),
        priority,
        due_date: due ? new Date(`${due}T09:00`).toISOString() : null,
        tags: ["Tour example"],
      });
      window.dispatchEvent(new Event("pogo:refresh"));
      setDone(true);
      onDone?.();
    } catch {
      setError("That did not save. You can try again or carry on with the tour.");
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    return (
      <div className="mt-3 rounded-2xl bg-[hsl(var(--sky))] px-3 py-2.5 text-[12px] leading-relaxed text-foreground">
        Added to your tasks. Pogo is impressed. You can remove tour examples any time in Settings.
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-3 rounded-2xl border border-border/70 bg-card/70 p-3">
      <p className="text-[11px] font-medium text-foreground">Try it: add your first task</p>
      <Input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Water the plants"
        aria-label="Task name"
        className="mt-2 h-9 rounded-xl bg-card text-[12.5px]"
      />

      <div className="mt-2 flex gap-1.5">
        {PRIORITIES.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setPriority(option.value)}
            aria-pressed={priority === option.value}
            className={cn(
              "flex-1 rounded-full border px-2 py-1 text-[11px] transition",
              priority === option.value
                ? "border-[hsl(var(--sky-muted))]/70 bg-[hsl(var(--sky))] font-medium text-foreground"
                : "border-border/70 text-muted-foreground hover:bg-muted/60",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="mt-2 flex items-center gap-2">
        <Input
          type="date"
          value={due}
          onChange={(event) => setDue(event.target.value)}
          aria-label="Due date"
          className="h-9 rounded-xl bg-card text-[12px]"
        />
        <Button type="submit" size="sm" className="shrink-0 rounded-full px-3" disabled={saving}>
          {saving ? "Adding…" : "Add task"}
        </Button>
      </div>

      {error ? <p className="mt-2 text-[11px] text-destructive">{error}</p> : null}
    </form>
  );
}