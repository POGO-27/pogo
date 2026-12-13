import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

function toInputDate(value, withTime) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  const base = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return withTime ? `${base}T${pad(d.getHours())}:${pad(d.getMinutes())}` : base;
}

function initialValues(fields, record) {
  const out = {};
  fields.forEach((f) => {
    const raw = record?.[f.name];
    if (f.type === "datetime") out[f.name] = toInputDate(raw, true);
    else if (f.type === "date") out[f.name] = toInputDate(raw, false);
    else if (f.type === "tags") out[f.name] = Array.isArray(raw) ? raw.join(", ") : raw || "";
    else if (f.type === "checkbox") out[f.name] = !!raw;
    else out[f.name] = raw ?? f.defaultValue ?? "";
  });
  return out;
}

function serialize(fields, values) {
  const out = {};
  fields.forEach((f) => {
    const v = values[f.name];
    if (f.type === "select" && f.noneAsNull && (v === "none" || v === "")) out[f.name] = null;
    else if (f.type === "number") out[f.name] = v === "" || v === null ? null : Number(v);
    else if (f.type === "datetime" || f.type === "date") out[f.name] = v ? new Date(v).toISOString() : null;
    else if (f.type === "tags") out[f.name] = v ? v.split(",").map((t) => t.trim()).filter(Boolean) : [];
    else if (f.type === "checkbox") out[f.name] = !!v;
    else out[f.name] = v === "" ? null : v;
  });
  return out;
}

/**
 * Generic create/edit form. `fields` is a declarative list so each module keeps
 * its own fields without duplicating form plumbing.
 */
export default function RecordDialog({ open, onOpenChange, title, description, fields, record, onSubmit, submitLabel = "Save" }) {
  const [values, setValues] = useState(() => initialValues(fields, record));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setValues(initialValues(fields, record));
      setError("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, record?.id]);

  const set = (name, value) => setValues((prev) => ({ ...prev, [name]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const missing = fields.find((f) => f.required && !String(values[f.name] ?? "").trim());
    if (missing) {
      setError(`${missing.label} is required.`);
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSubmit(serialize(fields, values));
      onOpenChange(false);
    } catch (err) {
      setError(err?.message || "Something went wrong while saving.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-[20px] font-medium">{title}</DialogTitle>
          {description ? <DialogDescription className="text-[12.5px]">{description}</DialogDescription> : null}
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {fields.map((f) => (
            <div key={f.name} className={f.span === 2 ? "sm:col-span-2" : ""}>
              {f.type !== "checkbox" ? (
                <Label htmlFor={f.name} className="mb-1.5 block text-[12px] font-medium text-muted-foreground">
                  {f.label}
                </Label>
              ) : null}

              {f.type === "textarea" ? (
                <Textarea
                  id={f.name}
                  value={values[f.name]}
                  onChange={(e) => set(f.name, e.target.value)}
                  placeholder={f.placeholder}
                  rows={3}
                  className="rounded-2xl"
                />
              ) : f.type === "select" ? (
                <Select value={values[f.name] || ""} onValueChange={(v) => set(f.name, v)}>
                  <SelectTrigger id={f.name} className="rounded-2xl">
                    <SelectValue placeholder={f.placeholder || "Choose"} />
                  </SelectTrigger>
                  <SelectContent>
                    {f.options.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : f.type === "checkbox" ? (
                <label className="flex items-center gap-2.5 rounded-2xl border border-border/70 px-3 py-2.5 text-[13px]">
                  <input
                    type="checkbox"
                    checked={!!values[f.name]}
                    onChange={(e) => set(f.name, e.target.checked)}
                    className="h-4 w-4 rounded border-border accent-[hsl(var(--sky-muted))]"
                  />
                  {f.label}
                </label>
              ) : (
                <Input
                  id={f.name}
                  type={f.type === "datetime" ? "datetime-local" : f.type === "date" ? "date" : f.type === "number" ? "number" : "text"}
                  value={values[f.name]}
                  onChange={(e) => set(f.name, e.target.value)}
                  placeholder={f.placeholder}
                  className="rounded-2xl"
                />
              )}
            </div>
          ))}

          {error ? <p className="rounded-xl bg-destructive/10 px-3 py-2 text-[12px] text-destructive">{error}</p> : null}

          <div className="sticky bottom-0 -mx-1 flex justify-end gap-2 bg-gradient-to-t from-card via-card/95 to-transparent pt-3">
            <Button type="button" variant="ghost" className="rounded-full" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="rounded-full px-5">
              {saving ? "Saving…" : submitLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}