import { PageHeader } from "../components/ui/PageHeader";
import { EmptyState } from "../components/ui/EmptyState";
import { Settings } from "lucide-react";

export default function SettingsPage() {
  return (
    <div>
      <PageHeader
        title="Settings"
        description="Configure your workspace and preferences."
      />
      <EmptyState
        icon={Settings}
        title="Settings — Coming Soon"
        description="Workspace settings, team management, and billing will be built in a future milestone."
      />
    </div>
  );
}
