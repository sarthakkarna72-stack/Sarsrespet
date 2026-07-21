import { PageHeader } from '../components/ui/PageHeader';
import { MetricCard } from '../components/ui/MetricCard';
import { Card } from '../components/ui/Card';
import { PageContainer } from '../components/layout/PageContainer';

export default function DashboardPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Dashboard"
        description="Welcome to FieldOS. Your business at a glance."
      />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard title="Total Leads" value="--" />
        <MetricCard title="Active Jobs" value="--" />
        <MetricCard title="Customers" value="--" />
        <MetricCard title="Revenue (MTD)" value="--" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-semibold">Recent Leads</h2>
          <p className="mt-2 text-sm text-gray-500">No leads yet. Start capturing leads to see them here.</p>
        </Card>
        <Card>
          <h2 className="text-lg font-semibold">Upcoming Jobs</h2>
          <p className="mt-2 text-sm text-gray-500">No jobs scheduled. Book your first job to see it here.</p>
        </Card>
      </div>
    </PageContainer>
  );
}
