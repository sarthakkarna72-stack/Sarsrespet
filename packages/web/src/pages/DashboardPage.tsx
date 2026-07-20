import { useEffect, useState } from 'react';
import { getDashboardStats } from '../lib/api';

interface Stats {
  leads: { total: number; new: number; converted: number };
  jobs: { total: number; active: number; completed: number };
  customers: { total: number };
  revenue: { totalCents: number; totalDollars: number };
}

const statCards = [
  { key: 'newLeads' as const, label: 'New Leads', color: 'text-accent-bright' },
  { key: 'activeJobs' as const, label: 'Active Jobs', color: 'text-warning' },
  { key: 'completedJobs' as const, label: 'Completed Jobs', color: 'text-success' },
  { key: 'customers' as const, label: 'Customers', color: 'text-accent-bright' },
];

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getDashboardStats()
      .then(setStats)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-text-muted text-lg">Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-danger/30 bg-danger/10 px-6 py-4 text-sm text-danger">
        Failed to load dashboard: {error}
      </div>
    );
  }

  const values = {
    newLeads: stats?.leads.new ?? 0,
    activeJobs: stats?.jobs.active ?? 0,
    completedJobs: stats?.jobs.completed ?? 0,
    customers: stats?.customers.total ?? 0,
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-text-primary">Dashboard</h1>
        <p className="mt-1 text-sm text-text-secondary">Welcome back! Here's your business at a glance.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <div key={card.key} className="glow-card p-5">
            <p className="text-sm text-text-muted">{card.label}</p>
            <p className={`mt-2 text-3xl font-bold ${card.color}`}>
              {values[card.key]}
            </p>
          </div>
        ))}
      </div>

      {/* Revenue card */}
      {stats && (
        <div className="mt-6">
          <div className="glow-card p-6">
            <h2 className="text-sm font-semibold text-text-muted uppercase tracking-wider">Revenue (Accepted Estimates)</h2>
            <p className="mt-2 text-4xl font-bold gradient-text">
              ${stats.revenue.totalDollars.toLocaleString()}
            </p>
          </div>
        </div>
      )}

      {/* Quick overview */}
      {stats && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="glow-card p-6">
            <h3 className="text-sm font-semibold text-text-secondary mb-3">Lead Pipeline</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-text-muted">Total Leads</span>
                <span className="text-text-primary font-medium">{stats.leads.total}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-muted">Conversion Rate</span>
                <span className="text-success font-medium">
                  {stats.leads.total > 0
                    ? `${Math.round((stats.leads.converted / stats.leads.total) * 100)}%`
                    : '—'}
                </span>
              </div>
            </div>
          </div>
          <div className="glow-card p-6">
            <h3 className="text-sm font-semibold text-text-secondary mb-3">Jobs Overview</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-text-muted">Total Jobs</span>
                <span className="text-text-primary font-medium">{stats.jobs.total}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-muted">Completion Rate</span>
                <span className="text-success font-medium">
                  {stats.jobs.total > 0
                    ? `${Math.round((stats.jobs.completed / stats.jobs.total) * 100)}%`
                    : '—'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
