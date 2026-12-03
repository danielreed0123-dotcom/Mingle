import { AuthGuard } from "@/components/AuthGuard";
import { ProfileSetupFlow } from "@/components/ProfileSetupFlow";

export default function ProfilePage() {
  return (
    <AuthGuard>
      <ProfileSetupFlow mode="edit" />
    </AuthGuard>
  );
}
