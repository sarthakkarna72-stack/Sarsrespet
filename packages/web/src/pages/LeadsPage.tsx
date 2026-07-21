import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { createLead, getLeads, updateLead } from "../lib/api";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { DataTable } from "../components/ui/DataTable";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../components/ui/Dialog";
import { PageHeader } from "../components/ui/PageHeader";

interface Lead {
  id: string;
  customerId: string | null;
  source: string;
  status: string;
  priority: string;
  notes: string;
  assignedToId: string | null;
  createdAt: string;
}

const STATUS_OPTIONS = ["new", "qualified", "contacted", "converted", "lost"];
const PRIORITY_OPTIONS = ["low", "medium", "high"];
const SOURCE_OPTIONS = [
  "website",
  "phone",
  "referral",
  "walk-in",
  "social",
  "email",
  "other",
];

function toLabel(value: string) {
  return value
    .replace(/([A-Z])/g, " $1")
    .replace(/-/g, " ")
    .replace(/^./, (char) => char.toUpperCase());
}

function statusVariant(status: string): "default" | "warning" | "success" | "danger" | "primary" {
  if (status === "converted") return "success";
  if (status === "contacted") return "warning";
  if (status === "lost") return "danger";
  if (status === "qualified") return "primary";
  return "default";
}

function priorityVariant(priority: string): "default" | "warning" | "danger" {
  if (priority === "high") return "danger";
  if (priority === "medium") return "warning";
  return "default";
}

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    source: "website",
    priority: "medium",
    notes: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getLeads({
        page,
        limit: 20,
        status: statusFilter || undefined,
      });

      setLeads(result.data);
      setTotal(result.total);
      setTotalPages(Math.max(result.totalPages, 1));
    } catch (err: any) {
      setError(err.message || "Failed to load leads");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleStatusChange = useCallback(
    async (id: string, status: string) => {
      try {
        await updateLead(id, { status });
        await fetchLeads();
      } catch (err: any) {
        setError(err.message || "Failed to update lead");
      }
    },
    [fetchLeads],
  );

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      await createLead(form);
      setShowForm(false);
      setForm({ source: "website", priority: "medium", notes: "" });
      await fetchLeads();
    } catch (err: any) {
      setError(err.message || "Failed to create lead");
    } finally {
      setSubmitting(false);
    }
  };

  const columns = useMemo<ColumnDef<Lead>[]>(
    () => [
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <Badge variant={statusVariant(row.original.status)}>
            {toLabel(row.original.status)}
          </Badge>
        ),
      },
      {
        accessorKey: "source",
        header: "Source",
        cell: ({ row }) => (
          <span className="text-text-secondary">{toLabel(row.original.source)}</span>
        ),
      },
      {
        accessorKey: "priority",
        header: "Priority",
        cell: ({ row }) => (
          <Badge variant={priorityVariant(row.original.priority)}>
            {toLabel(row.original.priority)}
          </Badge>
        ),
      },
      {
        accessorKey: "notes",
        header: "Notes",
        cell: ({ row }) => (
          <span className="block max-w-[22rem] truncate text-text-secondary">
            {row.original.notes || "—"}
          </span>
        ),
      },
      {
        accessorKey: "createdAt",
        header: "Created",
        cell: ({ row }) => (
          <span className="text-text-secondary">
            {new Date(row.original.createdAt).toLocaleDateString()}
          </span>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <select
            value={row.original.status}
            onChange={(event) => {
              void handleStatusChange(row.original.id, event.target.value);
            }}
            className="h-8 rounded-md border border-border bg-background px-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {toLabel(status)}
              </option>
            ))}
          </select>
        ),
      },
    ],
    [handleStatusChange],
  );

  return (
    <div>
      <PageHeader
        title="Leads"
        description={`${total} total leads`}
        actions={
          <Button onClick={() => setShowForm(true)}>
            Create Lead
          </Button>
        }
      />

      {error && (
        <div className="mb-4 rounded-md border border-danger/30 bg-danger-subtle px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      <div className="mb-4 flex items-center gap-3">
        <label htmlFor="lead-status-filter" className="text-sm text-text-secondary">
          Status
        </label>
        <select
          id="lead-status-filter"
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value);
            setPage(1);
          }}
          className="h-10 rounded-md border border-border bg-background px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {toLabel(status)}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={leads}
        loading={loading}
        emptyTitle="No leads found"
        emptyDescription="Create your first lead to start building your pipeline."
      />

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setPage((previous) => Math.max(previous - 1, 1))}
            disabled={page === 1}
          >
            Previous
          </Button>
          <p className="text-sm text-text-secondary">
            Page {page} of {totalPages}
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              setPage((previous) => Math.min(previous + 1, totalPages))
            }
            disabled={page === totalPages}
          >
            Next
          </Button>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Lead</DialogTitle>
            <DialogDescription>
              Add a new lead to your pipeline.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="lead-source"
                  className="mb-1 block text-sm font-medium text-text-secondary"
                >
                  Source
                </label>
                <select
                  id="lead-source"
                  value={form.source}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      source: event.target.value,
                    }))
                  }
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {SOURCE_OPTIONS.map((source) => (
                    <option key={source} value={source}>
                      {toLabel(source)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="lead-priority"
                  className="mb-1 block text-sm font-medium text-text-secondary"
                >
                  Priority
                </label>
                <select
                  id="lead-priority"
                  value={form.priority}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      priority: event.target.value,
                    }))
                  }
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {PRIORITY_OPTIONS.map((priority) => (
                    <option key={priority} value={priority}>
                      {toLabel(priority)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="lead-notes"
                className="mb-1 block text-sm font-medium text-text-secondary"
              >
                Notes
              </label>
              <textarea
                id="lead-notes"
                rows={3}
                value={form.notes}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    notes: event.target.value,
                  }))
                }
                placeholder="Any details about this lead"
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                Create Lead
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
