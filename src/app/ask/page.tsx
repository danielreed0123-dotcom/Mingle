import { AuthGuard } from "@/components/AuthGuard";
import { CampusAskHub } from "@/components/CampusAskHub";

export default function AskPage() {
  return (
    <AuthGuard>
      <CampusAskHub />
    </AuthGuard>
  );
}
