import { PageHeader } from "../components/ui/PageHeader";
import { EmptyState } from "../components/ui/EmptyState";
import { Users } from "lucide-react";

export default function LeadsPage() {
  return (
    <div>
      <PageHeader
        title="Leads"
        description="Manage incoming leads and track your pipeline."
      />
      <EmptyState
        icon={Users}
        title="Lead Management — Coming Soon"
        description="Lead capture, pipeline management, and AI qualification will be built in a future milestone."
      />
    </div>
  );
}
