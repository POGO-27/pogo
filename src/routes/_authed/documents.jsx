import { db } from "@/lib/db";
import { uploadPrivateFile, createPrivateFileSignedUrl, deletePrivateFile } from "@/lib/private-files";

import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { FileText, Upload, Trash2, Search, Download, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import PageHeader from "@/components/common/PageHeader";
import RecordDialog from "@/components/common/RecordDialog";
import EmptyState from "@/components/common/EmptyState";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import useCollection from "@/hooks/useCollection";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { fmtDate, daysUntil } from "@/lib/dates";

export const Route = createFileRoute("/_authed/documents")({
  head: () => ({ meta: [{ title: "Documents · Pogo" }] }),
  component: DocumentsPage,
});

const FIELDS = [
  { name: "name", label: "Name", type: "text", required: true, span: 2, placeholder: "Washing machine receipt" },
  { name: "category", label: "Category", type: "text", placeholder: "Warranty, insurance, ID…" },
  { name: "purchase_date", label: "Purchase date", type: "date" },
  { name: "warranty_until", label: "Warranty until", type: "date" },
  { name: "expires_on", label: "Expires on", type: "date" },
  { name: "amount", label: "Amount", type: "number" },
  { name: "store", label: "Store", type: "text" },
  { name: "notes", label: "Notes", type: "textarea" },
];

function DocumentsPage() {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [pendingFile, setPendingFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [term, setTerm] = useState("");
  const [confirm, setConfirm] = useState(null);
  const { items: docs, loading, create, update, remove } = useCollection("Document", {}, { sort: "-created_date", limit: 200 });

  const visible = useMemo(
    () => docs.filter((d) => `${d.name} ${d.category || ""} ${d.store || ""}`.toLowerCase().includes(term.toLowerCase())),
    [docs, term],
  );

  const submit = async (values) => {
    let uploaded = null;
    setUploading(Boolean(pendingFile));

    try {
      if (pendingFile) uploaded = await uploadPrivateFile(pendingFile);

      const fileUri = uploaded?.file_uri || editing?.file_uri || null;
      const payload = {
        ...values,
        file_uri: fileUri,
        file_name: uploaded?.file_name || editing?.file_name || null,
        file_size: uploaded?.file_size ?? editing?.file_size ?? null,
        file_type: uploaded?.file_type || editing?.file_type || null,
      };

      if (editing?.id) await update(editing.id, payload);
      else await create(payload);

      if (uploaded && editing?.file_uri && editing.file_uri !== uploaded.file_uri) {
        try {
          await deletePrivateFile(editing.file_uri);
        } catch (cleanupError) {
          console.error("Old document file cleanup failed:", cleanupError);
          toast.error("Document saved, but the previous file could not be removed.");
        }
      }

      setPendingFile(null);
      toast.success(editing ? "Document updated" : "Document saved");
    } catch (error) {
      if (uploaded?.file_uri) {
        try { await deletePrivateFile(uploaded.file_uri); }
        catch (cleanupError) { console.error("Upload cleanup failed:", cleanupError); }
      }
      toast.error(error?.message || "Could not save the document.");
      throw error;
    } finally {
      setUploading(false);
    }
  };

  const openDoc = async (doc) => {
    if (!doc.file_uri) {
      toast.message("This entry has no file attached.");
      return;
    }
    const { signed_url } = await createPrivateFileSignedUrl(doc.file_uri);
    window.open(signed_url, "_blank", "noopener");
  };

  return (
    <div className="mx-auto w-full max-w-4xl">
      <PageHeader
        eyebrow="Personal life"
        title="Documents & warranties"
        description="Receipts, warranties and paperwork. Your uploaded files are private to your account."
        action={
          <Button className="rounded-full" onClick={() => { setEditing(null); setPendingFile(null); setOpen(true); }}>
            <Upload className="mr-1.5 h-4 w-4" /> Add document
          </Button>
        }
      />

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search documents" className="rounded-full pl-9" />
      </div>

      {loading ? (
        <div className="h-40 animate-pulse rounded-3xl bg-muted" />
      ) : visible.length === 0 ? (
        <div className="surface rounded-3xl">
          <EmptyState
            title="No documents yet"
            description="Add a receipt or warranty and Pogo will remind you before it expires."
            action={<Button className="rounded-full" onClick={() => setOpen(true)}>Add a document</Button>}
          />
        </div>
      ) : (
        <div className="surface divide-y divide-border/60 rounded-3xl">
          {visible.map((doc) => {
            const warrantyLeft = daysUntil(doc.warranty_until);
            const expiresLeft = daysUntil(doc.expires_on);
            return (
              <div key={doc.id} className="flex items-center gap-3 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[hsl(var(--sky))]">
                  <FileText className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-medium">{doc.name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {doc.category || "Uncategorised"}
                    {doc.store ? ` · ${doc.store}` : ""}
                    {doc.warranty_until ? ` · warranty ${warrantyLeft >= 0 ? `in ${warrantyLeft}d` : "expired"}` : ""}
                    {doc.expires_on ? ` · expires ${fmtDate(doc.expires_on)}` : ""}
                  </p>
                </div>
                <button onClick={() => openDoc(doc)} className="rounded-full p-1.5 text-muted-foreground hover:text-foreground" aria-label="Open document">
                  <Download className="h-4 w-4" />
                </button>
                <button onClick={() => { setEditing(doc); setPendingFile(null); setOpen(true); }} className="text-[11.5px] text-muted-foreground hover:text-foreground">
                  Edit
                </button>
                <button onClick={() => setConfirm(doc)} className="rounded-full p-1.5 text-muted-foreground hover:text-destructive" aria-label="Delete document">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <ShieldCheck className="h-3 w-3" /> Private files are limited to 10 MB. Download links expire after five minutes.
      </p>

      <RecordDialog
        open={open}
        onOpenChange={(o) => { setOpen(o); if (!o) { setEditing(null); setPendingFile(null); } }}
        title={editing ? "Edit document" : "New document"}
        description={uploading ? "Uploading your file…" : undefined}
        fields={FIELDS}
        record={editing}
        onSubmit={submit}
      />

      <div className="mt-3">
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[hsl(var(--sky))] px-3.5 py-2 text-[12px] font-medium">
          <Upload className="h-3.5 w-3.5" />
          {pendingFile ? pendingFile.name : "Choose a private file (max 10 MB)"}
          <input
            type="file"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                setPendingFile(file);
                setEditing(null);
                setOpen(true);
              }
            }}
          />
        </label>
      </div>

      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Delete this document?"
        description="This removes the document record and its uploaded file from your private storage."
        onConfirm={async () => {
          const fileUri = confirm?.file_uri;
          await remove(confirm.id);
          if (fileUri) {
            try {
              await deletePrivateFile(fileUri);
            } catch (error) {
              console.error("Document file cleanup failed:", error);
              toast.error("Document deleted, but its stored file could not be removed.");
              return;
            }
          }
          setConfirm(null);
          toast.success("Document deleted");
        }}
      />
    </div>
  );
}