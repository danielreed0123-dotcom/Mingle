import { AuthGuard } from "@/components/AuthGuard";
import { MingleAiAssistant } from "@/components/MingleAiAssistant";

export default function AiPage() {
  return (
    <AuthGuard>
      <MingleAiAssistant />
    </AuthGuard>
  );
}
