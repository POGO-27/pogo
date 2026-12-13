import { createFileRoute } from "@tanstack/react-router";
import LegalPage from "@/components/legal/LegalPage";
import { findDoc } from "@/lib/legal";

const doc = findDoc("terms");

export const Route = createFileRoute("/legal/terms")({
  head: () => ({ meta: [{ title: "Terms and Conditions · Pogo" }] }),
  component: () => <LegalPage doc={doc} />,
});