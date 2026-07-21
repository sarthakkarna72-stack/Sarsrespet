import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/EmptyState';
import { PageContainer } from '../components/layout/PageContainer';
import { Calendar } from 'lucide-react';

export default function CalendarPage() {
  return (
    <PageContainer>
      <PageHeader title="Calendar" description="View and manage your schedule." />
      <div className="mt-6">
        <EmptyState
          icon={<Calendar className="h-12 w-12 text-gray-400" />}
          title="Nothing scheduled"
          description="Your calendar will show scheduled jobs, estimates, and appointments."
        />
      </div>
    </PageContainer>
  );
}
