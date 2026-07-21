import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/EmptyState';
import { PageContainer } from '../components/layout/PageContainer';
import { Users } from 'lucide-react';

export default function CustomersPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Customers"
        description="Manage your customer relationships."
      />
      <div className="mt-6">
        <EmptyState
          icon={<Users className="h-12 w-12 text-gray-400" />}
          title="No customers yet"
          description="Your customer list will appear here once you add or import customers."
        />
      </div>
    </PageContainer>
  );
}
