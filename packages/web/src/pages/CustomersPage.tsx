import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { createCustomer, getCustomers } from "../lib/api";
import { Button } from "../components/ui/Button";
import { DataTable } from "../components/ui/DataTable";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../components/ui/Dialog";
import { FormField } from "../components/ui/FormField";
import { PageHeader } from "../components/ui/PageHeader";

interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  createdAt: string;
}

const initialForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  address: "",
  notes: "",
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getCustomers({ page, limit: 20, search });
      setCustomers(result.data);
      setTotal(result.total);
      setTotalPages(Math.max(result.totalPages, 1));
    } catch (err: any) {
      setError(err.message || "Failed to load customers");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      await createCustomer(form);
      setShowForm(false);
      setForm(initialForm);
      await fetchCustomers();
    } catch (err: any) {
      setError(err.message || "Failed to create customer");
    } finally {
      setSubmitting(false);
    }
  };

  const updateForm =
    (field: keyof typeof initialForm) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((previous) => ({ ...previous, [field]: event.target.value }));
    };

  const columns = useMemo<ColumnDef<Customer>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        cell: ({ row }) => (
          <span className="font-medium text-text-primary">
            {row.original.firstName} {row.original.lastName}
          </span>
        ),
      },
      {
        accessorKey: "email",
        header: "Email",
        cell: ({ row }) => (
          <span className="text-text-secondary">{row.original.email || "—"}</span>
        ),
      },
      {
        accessorKey: "phone",
        header: "Phone",
        cell: ({ row }) => (
          <span className="text-text-secondary">{row.original.phone || "—"}</span>
        ),
      },
      {
        accessorKey: "createdAt",
        header: "Added",
        cell: ({ row }) => (
          <span className="text-text-secondary">
            {new Date(row.original.createdAt).toLocaleDateString()}
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <div>
      <PageHeader
        title="Customers"
        description={`${total} total customers`}
        actions={<Button onClick={() => setShowForm(true)}>Add Customer</Button>}
      />

      {error && (
        <div className="mb-4 rounded-md border border-danger/30 bg-danger-subtle px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      <DataTable
        columns={columns}
        data={customers}
        loading={loading}
        onSearch={(value) => {
          setSearch(value);
          setPage(1);
        }}
        searchValue={search}
        searchPlaceholder="Search customers by name, email, or phone"
        emptyTitle="No customers found"
        emptyDescription="Add your first customer to start managing relationships."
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
            <DialogTitle>Add Customer</DialogTitle>
            <DialogDescription>
              Create a new customer profile for your team.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="firstName"
                label="First Name"
                value={form.firstName}
                onChange={updateForm("firstName")}
                required
              />
              <FormField
                id="lastName"
                label="Last Name"
                value={form.lastName}
                onChange={updateForm("lastName")}
                required
              />
              <FormField
                id="email"
                label="Email"
                type="email"
                value={form.email}
                onChange={updateForm("email")}
                placeholder="you@company.com"
              />
              <FormField
                id="phone"
                label="Phone"
                value={form.phone}
                onChange={updateForm("phone")}
                placeholder="(555) 555-1234"
              />
            </div>

            <FormField
              id="address"
              label="Address"
              value={form.address}
              onChange={updateForm("address")}
              placeholder="Street, city, state"
            />

            <div>
              <label
                htmlFor="notes"
                className="mb-1 block text-sm font-medium text-text-secondary"
              >
                Notes
              </label>
              <textarea
                id="notes"
                value={form.notes}
                onChange={updateForm("notes")}
                rows={3}
                placeholder="Optional notes about the customer"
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
                Add Customer
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
