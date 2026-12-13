import { createFileRoute } from "@tanstack/react-router";
import LegalPage from "@/components/legal/LegalPage";
import { findDoc } from "@/lib/legal";

const doc = findDoc("disclaimer");

export const Route = createFileRoute("/legal/disclaimer")({
  head: () => ({ meta: [{ title: "Disclaimer · Pogo" }] }),
  component: () => <LegalPage doc={doc} />,
});