import { PageHeader } from "../components/ui/PageHeader";
import { EmptyState } from "../components/ui/EmptyState";
import { Briefcase } from "lucide-react";

export default function JobsPage() {
  return (
    <div>
      <PageHeader
        title="Jobs"
        description="Schedule and track work orders."
      />
      <EmptyState
        icon={Briefcase}
        title="Job Management — Coming Soon"
        description="Job creation, scheduling, and dispatching will be built in a future milestone."
      />
    </div>
  );
}
