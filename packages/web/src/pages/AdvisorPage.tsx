import { PageHeader } from "../components/ui/PageHeader";
import { EmptyState } from "../components/ui/EmptyState";
import { Lightbulb } from "lucide-react";

export default function AdvisorPage() {
  return (
    <div>
      <PageHeader
        title="Advisor"
        description="AI-powered insights for your business."
      />
      <EmptyState
        icon={Lightbulb}
        title="AI Advisor — Coming Soon"
        description="Ask questions about your business and get intelligent answers. Built in a future milestone."
      />
    </div>
  );
}
