import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/EmptyState';
import { PageContainer } from '../components/layout/PageContainer';
import { Wrench } from 'lucide-react';

export default function JobsPage() {
  return (
    <PageContainer>
      <PageHeader title="Jobs" description="Manage your active and completed jobs." />
      <div className="mt-6">
        <EmptyState
          icon={<Wrench className="h-12 w-12 text-gray-400" />}
          title="No jobs yet"
          description="Jobs will appear here once they are created from leads or scheduled."
        />
      </div>
    </PageContainer>
  );
}
