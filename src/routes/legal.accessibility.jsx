import { createFileRoute } from "@tanstack/react-router";
import LegalPage from "@/components/legal/LegalPage";
import { findDoc } from "@/lib/legal";

const doc = findDoc("accessibility");

export const Route = createFileRoute("/legal/accessibility")({
  head: () => ({ meta: [{ title: "Accessibility Statement · Pogo" }] }),
  component: () => <LegalPage doc={doc} />,
});