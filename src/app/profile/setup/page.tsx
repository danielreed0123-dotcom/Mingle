import { AuthGuard } from "@/components/AuthGuard";
import { ProfileSetupFlow } from "@/components/ProfileSetupFlow";

export default function ProfileSetupPage() {
  return (
    <AuthGuard>
      <ProfileSetupFlow mode="setup" />
    </AuthGuard>
  );
}
