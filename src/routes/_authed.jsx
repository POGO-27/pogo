import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import AppShell from "@/components/app/AppShell";
import { ProfileProvider } from "@/components/app/ProfileProvider";
import { TourProvider } from "@/components/tour/TourProvider";
import GuidedTour from "@/components/tour/GuidedTour";
import ContextualTips from "@/components/tour/ContextualTips";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: AuthedLayout,
});

function AuthedLayout() {
  return (
    <ProfileProvider>
      <TourProvider>
        <AppShell>
          <Outlet />
        </AppShell>
        <GuidedTour />
        <ContextualTips />
      </TourProvider>
    </ProfileProvider>
  );
}