import { PageHeader } from "../components/ui/PageHeader";
import { EmptyState } from "../components/ui/EmptyState";
import { Building2 } from "lucide-react";

export default function CustomersPage() {
  return (
    <div>
      <PageHeader
        title="Customers"
        description="View and manage your customer relationships."
      />
      <EmptyState
        icon={Building2}
        title="Customer Management — Coming Soon"
        description="Customer profiles, history, and communication will be built in a future milestone."
      />
    </div>
  );
}
