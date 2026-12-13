import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Pin, PinOff, Plus, Search, Trash2, Archive, Eye, PenLine } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import PageHeader from "@/components/common/PageHeader";
import AddButton from "@/components/common/AddButton";
import EmptyState from "@/components/common/EmptyState";
import useCollection from "@/hooks/useCollection";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { dayKey, fmtDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/notes")({
  head: () => ({ meta: [{ title: "Notes & Journal · Pogo" }] }),
  component: NotesPage,
});

const KINDS = [
  { key: "all", label: "All" },
  { key: "note", label: "Notes" },
  { key: "journal", label: "Journal" },
  { key: "meeting", label: "Meeting notes" },
  { key: "archived", label: "Archived" },
];

function NotesPage() {
  const [kind, setKind] = useState("all");
  const [term, setTerm] = useState("");
  const [activeId, setActiveId] = useState(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [preview, setPreview] = useState(false);
  const [saved, setSaved] = useState(true);

  const { items: notes, loading, create, update, remove } = useCollection("Note", {}, { sort: "-updated_date", limit: 300 });

  const visible = useMemo(() => {
    let list = notes.filter((n) => {
      if (kind === "archived") return n.archived;
      if (n.archived) return false;
      return kind === "all" ? true : n.kind === kind;
    });
    if (term.trim()) {
      const q = term.toLowerCase();
      list = list.filter((n) => `${n.title} ${n.content || ""} ${(n.tags || []).join(" ")}`.toLowerCase().includes(q));
    }
    return list.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
  }, [notes, kind, term]);

  const active = notes.find((n) => n.id === activeId);

  useEffect(() => {
    if (active) {
      setTitle(active.title || "");
      setContent(active.content || "");
      setTags((active.tags || []).join(", "));
      setSaved(true);
    }
  }, [activeId]);

  const newNote = async (kindValue = "note") => {
    const created = await create({
      title: kindValue === "journal" ? `Journal · ${fmtDate(new Date(), { month: "long", day: "numeric" })}` : "Untitled note",
      content: "",
      kind: kindValue,
      journal_date: kindValue === "journal" ? dayKey() : null,
    });
    setActiveId(created.id);
  };

  const save = async () => {
    if (!active) return;
    await update(active.id, {
      title: title || "Untitled note",
      content,
      tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
    });
    setSaved(true);
  };

  return (
    <div className="mx-auto w-full max-w-6xl">
      <PageHeader
        eyebrow="Personal life"
        title="Notes & journal"
        description="A quiet place for thoughts, meeting notes and daily reflections."
        action={<AddButton onClick={() => newNote("note")} label="New note" />}
      />

      <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto">
        {KINDS.map((k) => (
          <button
            key={k.key}
            onClick={() => setKind(k.key)}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] transition",
              kind === k.key ? "bg-[hsl(var(--primary))] text-primary-foreground" : "bg-card text-muted-foreground",
            )}
          >
            {k.label}
          </button>
        ))}
        {kind !== "archived" ? (
          <button onClick={() => newNote("journal")} className="shrink-0 rounded-full border border-dashed border-border px-3.5 py-1.5 text-[12.5px] text-muted-foreground">
            + Today's journal
          </button>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
        <div className="surface rounded-3xl p-3">
          <div className="relative mb-2">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search notes" className="rounded-full pl-9" />
          </div>
          {loading ? (
            <div className="space-y-2 p-1">
              {[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-2xl bg-muted" />)}
            </div>
          ) : visible.length === 0 ? (
            <EmptyState title="No notes here" description="Write down what is on your mind." size="xs" pogoProp="book" />
          ) : (
            <ul className="max-h-[62vh] space-y-1 overflow-y-auto pr-1">
              {visible.map((n) => (
                <li key={n.id}>
                  <button
                    onClick={() => setActiveId(n.id)}
                    className={cn(
                      "w-full rounded-2xl px-3 py-2.5 text-left transition",
                      activeId === n.id ? "bg-[hsl(var(--sky))]" : "hover:bg-muted/60",
                    )}
                  >
                    <div className="flex items-center gap-1.5">
                      {n.pinned ? <Pin className="h-3 w-3 text-[hsl(var(--sky-muted))]" /> : null}
                      <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium">{n.title || "Untitled"}</span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                      {fmtDate(n.updated_date)} · {(n.content || "").replace(/[#*_>-]/g, "").slice(0, 40) || "Empty"}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="surface min-h-[400px] rounded-3xl p-5">
          {!active ? (
            <EmptyState
              title="Pick a note or start a new one"
              description="Notes support headings, lists, checkboxes and simple formatting."
              pogoProp="book"
              action={<AddButton onClick={() => newNote("note")} label="New note" />}
            />
          ) : (
            <>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Input
                  value={title}
                  onChange={(e) => { setTitle(e.target.value); setSaved(false); }}
                  onBlur={save}
                  className="h-10 flex-1 rounded-full border-transparent bg-muted/50 font-heading text-[16px]"
                  placeholder="Note title"
                />
                <Button variant="ghost" size="icon" className="rounded-full" onClick={() => setPreview((p) => !p)} aria-label="Toggle preview">
                  {preview ? <PenLine className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  onClick={() => update(active.id, { pinned: !active.pinned })}
                  aria-label="Pin note"
                >
                  {active.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  onClick={async () => { await update(active.id, { archived: !active.archived }); toast.success(active.archived ? "Restored" : "Archived"); }}
                  aria-label="Archive note"
                >
                  <Archive className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full text-destructive"
                  onClick={async () => { await remove(active.id); setActiveId(null); toast.success("Note deleted"); }}
                  aria-label="Delete note"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              {preview ? (
                <div className="prose prose-sm max-w-none text-[13px] leading-relaxed [&_h1]:font-heading [&_h2]:font-heading [&_li]:ml-4 [&_ul]:list-disc">
                  <ReactMarkdown>{content || "_Nothing written yet._"}</ReactMarkdown>
                </div>
              ) : (
                <Textarea
                  value={content}
                  onChange={(e) => { setContent(e.target.value); setSaved(false); }}
                  onBlur={save}
                  rows={16}
                  placeholder={"# Heading\n\n- bullet\n1. numbered\n- [ ] checkbox\n\nWrite freely…"}
                  className="min-h-[320px] rounded-2xl border-transparent bg-muted/40 font-mono text-[12.5px] leading-relaxed"
                />
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Input
                  value={tags}
                  onChange={(e) => { setTags(e.target.value); setSaved(false); }}
                  onBlur={save}
                  placeholder="tags, comma separated"
                  className="h-8 max-w-[220px] rounded-full text-[12px]"
                />
                <span className="text-[11px] text-muted-foreground">{saved ? "Saved" : "Saving on blur…"}</span>
                <Button size="sm" className="ml-auto rounded-full" onClick={save}>
                  <Plus className="mr-1 h-3.5 w-3.5 rotate-0" /> Save now
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}