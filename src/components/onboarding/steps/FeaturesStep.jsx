import ModulePicker from "../ModulePicker";
import { StepHeading } from "../StepBits";
import { ALL_MODULE_LABELS, MODULES } from "../onboardingData";

export default function FeaturesStep({ modules, onChange }) {
  const allOn = MODULES.every((module) => module.labels.every((label) => modules.includes(label)));

  return (
    <div>
      <StepHeading
        eyebrow="Your features"
        title="What should Pogo look after?"
        description="Pick anything that sounds useful. Every choice can be changed later in Settings."
      />

      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="text-[11.5px] text-muted-foreground">
          {modules.length} of {ALL_MODULE_LABELS.length} selected
        </p>
        <button
          type="button"
          onClick={() => onChange(allOn ? [] : ALL_MODULE_LABELS)}
          className="rounded-full bg-[hsl(var(--sky))] px-3 py-1.5 text-[11.5px] font-medium text-[hsl(var(--accent-foreground))] transition hover:brightness-95"
        >
          {allOn ? "Clear all" : "Select all"}
        </button>
      </div>

      <ModulePicker value={modules} onChange={onChange} className="mt-2.5 max-h-[42vh] overflow-y-auto pr-1" />
    </div>
  );
}