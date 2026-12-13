import { createFileRoute } from "@tanstack/react-router";
import LegalPage from "@/components/legal/LegalPage";
import { findDoc } from "@/lib/legal";

const doc = findDoc("acceptable-use");

export const Route = createFileRoute("/legal/acceptable-use")({
  head: () => ({ meta: [{ title: "Acceptable Use Policy · Pogo" }] }),
  component: () => <LegalPage doc={doc} />,
});