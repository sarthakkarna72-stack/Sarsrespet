import { PageHeader } from "../components/ui/PageHeader";
import { EmptyState } from "../components/ui/EmptyState";
import { FileText } from "lucide-react";

export default function EstimatesPage() {
  return (
    <div>
      <PageHeader
        title="Estimates"
        description="Create and send estimates to customers."
      />
      <EmptyState
        icon={FileText}
        title="Estimates — Coming Soon"
        description="Estimate creation, templates, and approval workflow will be built in a future milestone."
      />
    </div>
  );
}
