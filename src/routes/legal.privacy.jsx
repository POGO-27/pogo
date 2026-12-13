import { createFileRoute } from "@tanstack/react-router";
import LegalPage from "@/components/legal/LegalPage";
import { findDoc } from "@/lib/legal";

const doc = findDoc("privacy");

export const Route = createFileRoute("/legal/privacy")({
  head: () => ({ meta: [{ title: "Privacy Policy · Pogo" }] }),
  component: () => <LegalPage doc={doc} />,
});