import { PageHeader } from "../components/ui/PageHeader";
import { EmptyState } from "../components/ui/EmptyState";
import { Receipt } from "lucide-react";

export default function InvoicesPage() {
  return (
    <div>
      <PageHeader
        title="Invoices"
        description="Manage billing and payments."
      />
      <EmptyState
        icon={Receipt}
        title="Invoices — Coming Soon"
        description="Invoice generation, payment tracking, and reporting will be built in a future milestone."
      />
    </div>
  );
}
