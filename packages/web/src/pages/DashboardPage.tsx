import { PageHeader } from "../components/ui/PageHeader";
import { EmptyState } from "../components/ui/EmptyState";
import { ClipboardList } from "lucide-react";

export default function DashboardPage() {
  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Your business at a glance."
      />
      <EmptyState
        icon={ClipboardList}
        title="Dashboard — Milestone 2"
        description="Metrics, KPIs, and activity feed will be built in the next milestone."
      />
    </div>
  );
}
