import { AuthGuard } from "@/components/AuthGuard";
import { PrivacySafetyPanel } from "@/components/PrivacySafetyPanel";

export default function SettingsPage() {
  return (
    <AuthGuard>
      <PrivacySafetyPanel />
    </AuthGuard>
  );
}
