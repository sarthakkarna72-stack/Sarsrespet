import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/EmptyState';
import { PageContainer } from '../components/layout/PageContainer';
import { DollarSign } from 'lucide-react';

export default function InvoicesPage() {
  return (
    <PageContainer>
      <PageHeader title="Invoices" description="Manage billing and payments." />
      <div className="mt-6">
        <EmptyState
          icon={<DollarSign className="h-12 w-12 text-gray-400" />}
          title="No invoices yet"
          description="Invoices will appear here once you bill customers for completed jobs."
        />
      </div>
    </PageContainer>
  );
}
