import { useEffect, useState } from "react";
import { getDashboardStats } from "../lib/api";
import { Card, CardContent } from "../components/ui/Card";
import { MetricCard } from "../components/ui/MetricCard";
import { PageHeader } from "../components/ui/PageHeader";
import { Skeleton } from "../components/ui/Skeleton";

interface Stats {
  leads: { total: number; new: number; converted: number };
  jobs: { total: number; active: number; completed: number };
  customers: { total: number };
  revenue: { totalCents: number; totalDollars: number };
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getDashboardStats()
      .then(setStats)
      .catch((err: any) => setError(err.message || "Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Welcome back. Here is your business at a glance."
      />

      {error && (
        <div className="mb-6 rounded-md border border-danger/30 bg-danger-subtle px-4 py-3 text-sm text-danger">
          Failed to load dashboard: {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Card key={index}>
                <CardContent>
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="mt-3 h-8 w-28" />
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardContent>
                <Skeleton className="h-5 w-40" />
                <div className="mt-4 space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent>
                <Skeleton className="h-5 w-40" />
                <div className="mt-4 space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Leads" value={stats?.leads.total ?? 0} />
            <MetricCard label="Customers" value={stats?.customers.total ?? 0} />
            <MetricCard label="Jobs" value={stats?.jobs.total ?? 0} />
            <MetricCard
              label="Revenue"
              value={`$${(stats?.revenue.totalDollars ?? 0).toLocaleString()}`}
            />
          </div>

          {stats && (
            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              <Card>
                <CardContent>
                  <h2 className="text-sm font-semibold text-text-primary">
                    Lead Pipeline
                  </h2>
                  <div className="mt-4 space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-text-secondary">New leads</span>
                      <span className="font-medium text-text-primary">
                        {stats.leads.new}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-text-secondary">Conversion rate</span>
                      <span className="font-medium text-success">
                        {stats.leads.total > 0
                          ? `${Math.round((stats.leads.converted / stats.leads.total) * 100)}%`
                          : "—"}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent>
                  <h2 className="text-sm font-semibold text-text-primary">
                    Jobs Overview
                  </h2>
                  <div className="mt-4 space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-text-secondary">Active jobs</span>
                      <span className="font-medium text-text-primary">
                        {stats.jobs.active}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-text-secondary">Completion rate</span>
                      <span className="font-medium text-success">
                        {stats.jobs.total > 0
                          ? `${Math.round((stats.jobs.completed / stats.jobs.total) * 100)}%`
                          : "—"}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
