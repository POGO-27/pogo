import { createFileRoute } from "@tanstack/react-router";
import { MfaVerifyPage } from "@/components/auth/MfaVerifyPage";

export const Route = createFileRoute("/mfa/verify")({
  ssr: false,
  component: MfaVerifyPage,
});
