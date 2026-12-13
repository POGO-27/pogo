import { createFileRoute } from "@tanstack/react-router";
import LegalPage from "@/components/legal/LegalPage";
import { findDoc } from "@/lib/legal";

const doc = findDoc("cookies");

export const Route = createFileRoute("/legal/cookies")({
  head: () => ({ meta: [{ title: "Cookie Policy · Pogo" }] }),
  component: () => <LegalPage doc={doc} />,
});