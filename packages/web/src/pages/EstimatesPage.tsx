import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/EmptyState';
import { PageContainer } from '../components/layout/PageContainer';
import { FileText } from 'lucide-react';

export default function EstimatesPage() {
  return (
    <PageContainer>
      <PageHeader title="Estimates" description="Create and send estimates to customers." />
      <div className="mt-6">
        <EmptyState
          icon={<FileText className="h-12 w-12 text-gray-400" />}
          title="No estimates yet"
          description="Estimates you create will appear here for tracking and follow-up."
        />
      </div>
    </PageContainer>
  );
}
