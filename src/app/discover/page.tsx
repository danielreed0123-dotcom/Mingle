import { AuthGuard } from "@/components/AuthGuard";
import { DiscoveryFeed } from "@/components/DiscoveryFeed";

export default function DiscoverPage() {
  return (
    <AuthGuard>
      <DiscoveryFeed />
    </AuthGuard>
  );
}
