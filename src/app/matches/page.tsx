import { AuthGuard } from "@/components/AuthGuard";
import { MatchesChat } from "@/components/MatchesChat";

export default function MatchesPage() {
  return (
    <AuthGuard>
      <MatchesChat />
    </AuthGuard>
  );
}
