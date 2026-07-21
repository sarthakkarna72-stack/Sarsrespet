import { PageHeader } from "../components/ui/PageHeader";
import { EmptyState } from "../components/ui/EmptyState";
import { Calendar } from "lucide-react";

export default function CalendarPage() {
  return (
    <div>
      <PageHeader
        title="Calendar"
        description="View and manage your schedule."
      />
      <EmptyState
        icon={Calendar}
        title="Calendar — Coming Soon"
        description="Calendar views, drag-and-drop scheduling, and team availability will be built in a future milestone."
      />
    </div>
  );
}
