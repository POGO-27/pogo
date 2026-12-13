import { db } from "@/lib/db";
import { uploadPrivateFile, createPrivateFileSignedUrl, deletePrivateFile, deletePrivateFiles } from "@/lib/private-files";

import { useEffect, useState } from "react";

import { Check, Plus, Trash2, Copy, Archive, Upload, CalendarClock } from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fmtDateTime } from "@/lib/dates";
import { toggleTaskComplete } from "@/lib/tasks";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function TaskDetail({ task, open, onOpenChange, onChanged }) {
  const [subtasks, setSubtasks] = useState([]);
  const [notes, setNotes] = useState("");
  const [newSub, setNewSub] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setSubtasks(task?.subtasks || []);
    setNotes(task?.notes || "");
  }, [task?.id, open]);

  if (!task) return null;

  const persist = async (patch) => {
    await db.entities.Task.update(task.id, patch);
    onChanged?.();
  };

  const saveSubtasks = async (next) => {
    setSubtasks(next);
    await persist({ subtasks: next });
  };

  const addSub = async () => {
    if (!newSub.trim()) return;
    const next = [...subtasks, { id: crypto.randomUUID(), title: newSub.trim(), done: false }];
    setNewSub("");
    await saveSubtasks(next);
  };

  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    let uploaded = null;
    try {
      uploaded = await uploadPrivateFile(file);
      const next = [
        ...(task.attachments || []),
        {
          name: uploaded.file_name,
          file_uri: uploaded.file_uri,
          file_size: uploaded.file_size,
          file_type: uploaded.file_type,
        },
      ];
      await persist({ attachments: next });
      toast.success("Private attachment added");
    } catch (error) {
      if (uploaded?.file_uri) {
        try { await deletePrivateFile(uploaded.file_uri); }
        catch (cleanupError) { console.error("Task upload cleanup failed:", cleanupError); }
      }
      toast.error(error?.message || "Could not upload attachment.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const openAttachment = async (att) => {
    const { signed_url } = await createPrivateFileSignedUrl(att.file_uri);
    window.open(signed_url, "_blank", "noopener");
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto border-l bg-card p-0 sm:max-w-md">
        <SheetTitle className="sr-only">Task details</SheetTitle>
        <div className="p-5">
          <div className="flex items-start gap-3">
            <button
              onClick={async () => {
                await toggleTaskComplete(task);
                onChanged?.();
              }}
              className={cn(
                "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition",
                task.status === "done"
                  ? "border-[hsl(var(--sky-muted))] bg-[hsl(var(--sky-muted))] text-white"
                  : "border-border",
              )}
              aria-label="Toggle complete"
            >
              <Check className={cn("h-3.5 w-3.5 transition", task.status === "done" ? "opacity-100" : "opacity-0")} strokeWidth={3} />
            </button>
            <div className="min-w-0">
              <h2 className={cn("font-heading text-[19px] leading-snug", task.status === "done" && "strike-through text-muted-foreground")}>
                {task.title}
              </h2>
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                {task.priority} priority{task.due_date ? ` · due ${fmtDateTime(task.due_date)}` : ""}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <p className="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Notes</p>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onBlur={() => notes !== (task.notes || "") && persist({ notes })}
              rows={4}
              placeholder="Add notes…"
              className="w-full rounded-2xl border border-border bg-background/60 p-3 text-[13px] outline-none focus:border-[hsl(var(--sky-muted))]"
            />
          </div>

          <div className="mt-5">
            <p className="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Checklist</p>
            <ul className="space-y-1.5">
              {subtasks.map((s) => (
                <li key={s.id} className="flex items-center gap-2">
                  <button
                    onClick={() => saveSubtasks(subtasks.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))}
                    className={cn(
                      "flex h-4 w-4 items-center justify-center rounded-full border",
                      s.done ? "border-[hsl(var(--sky-muted))] bg-[hsl(var(--sky-muted))] text-white" : "border-border",
                    )}
                  >
                    {s.done ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
                  </button>
                  <span className={cn("flex-1 text-[13px]", s.done && "strike-through text-muted-foreground")}>{s.title}</span>
                  <button
                    onClick={() => saveSubtasks(subtasks.filter((x) => x.id !== s.id))}
                    className="text-muted-foreground hover:text-destructive"
                    aria-label={`Remove ${s.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
              <Input
                value={newSub}
                onChange={(e) => setNewSub(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addSub()}
                placeholder="Add a step"
                className="rounded-full text-[13px]"
              />
              <Button size="icon" className="shrink-0 rounded-full" onClick={addSub} aria-label="Add step">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="mt-5">
            <p className="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Attachments</p>
            <ul className="space-y-1.5">
              {(task.attachments || []).map((a) => (
                <li key={a.file_uri} className="flex items-center gap-2">
                  <button onClick={() => openAttachment(a)} className="min-w-0 flex-1 truncate text-left text-[12.5px] text-[hsl(var(--sky-muted))] hover:underline">
                    {a.name}
                  </button>
                  <button
                    onClick={async () => {
                      const next = (task.attachments || []).filter((item) => item.file_uri !== a.file_uri);
                      await persist({ attachments: next });
                      try {
                        await deletePrivateFile(a.file_uri);
                        toast.success("Attachment removed");
                      } catch (error) {
                        console.error("Task attachment cleanup failed:", error);
                        toast.error("Attachment removed from the task, but its stored file could not be deleted.");
                      }
                    }}
                    className="text-muted-foreground hover:text-destructive"
                    aria-label={`Remove ${a.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
            <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-muted-foreground hover:text-foreground">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Uploading…" : "Attach a private file (max 10 MB)"}
              <input type="file" className="hidden" onChange={upload} />
            </label>
          </div>

          {task.reminder_at ? (
            <p className="mt-4 inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
              <CalendarClock className="h-3.5 w-3.5" /> Reminder {fmtDateTime(task.reminder_at)}
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-2 border-t border-border/70 pt-4">
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={async () => {
                const { id, created_date, updated_date, created_by_id, created_by, ...rest } = task;
                await db.entities.Task.create({ ...rest, title: `${task.title} (copy)`, status: "todo", completed_date: null });
                toast.success("Task duplicated");
                onChanged?.();
                onOpenChange(false);
              }}
            >
              <Copy className="mr-1.5 h-3.5 w-3.5" /> Duplicate
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={async () => {
                await persist({ status: "archived" });
                onOpenChange(false);
              }}
            >
              <Archive className="mr-1.5 h-3.5 w-3.5" /> Archive
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full text-destructive hover:text-destructive"
              onClick={async () => {
                await db.entities.Task.delete(task.id);
                try {
                  await deletePrivateFiles((task.attachments || []).map((item) => item.file_uri));
                } catch (error) {
                  console.error("Task file cleanup failed:", error);
                  toast.error("Task deleted, but one or more stored files could not be removed.");
                }
                toast.success("Task deleted");
                onChanged?.();
                onOpenChange(false);
              }}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Delete
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}