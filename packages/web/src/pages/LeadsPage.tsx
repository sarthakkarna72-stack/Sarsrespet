import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/EmptyState';
import { PageContainer } from '../components/layout/PageContainer';
import { Target } from 'lucide-react';

export default function LeadsPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Leads"
        description="Track and manage incoming leads."
      />
      <div className="mt-6">
        <EmptyState
          icon={<Target className="h-12 w-12 text-gray-400" />}
          title="No leads yet"
          description="New leads will appear here as they come in through your website, phone, or other channels."
        />
      </div>
    </PageContainer>
  );
}
