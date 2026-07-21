import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Card, CardContent } from "../components/ui/Card";
import { FormField } from "../components/ui/FormField";
import { useAuth } from "../hooks/useAuth";

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    tenantName: "",
    tenantSlug: "",
    name: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleTenantNameChange = (value: string) => {
    setForm((f) => ({
      ...f,
      tenantName: value,
      tenantSlug: value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signup(form);
      navigate("/");
    } catch (err: any) {
      setError(err.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  const update =
    (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
      if (field === "tenantName") handleTenantNameChange(e.target.value);
      else setForm((f) => ({ ...f, [field]: e.target.value }));
    };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-secondary px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-text-primary">
            Create Your Workspace
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            Set up your business on FieldOS
          </p>
        </div>

        <Card>
          <CardContent>
            {error && (
              <div className="mb-4 rounded-md border border-danger/30 bg-danger-subtle px-4 py-3 text-sm text-danger">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField
                id="tenantName"
                label="Business Name"
                value={form.tenantName}
                onChange={update("tenantName")}
                required
                placeholder="Acme Roofing"
              />

              <FormField
                id="tenantSlug"
                label="Workspace URL Slug"
                value={form.tenantSlug}
                onChange={update("tenantSlug")}
                required
                pattern="[a-z0-9-]+"
                placeholder="acme-roofing"
              />

              <FormField
                id="name"
                label="Your Name"
                value={form.name}
                onChange={update("name")}
                required
                placeholder="John Smith"
              />

              <FormField
                id="email"
                label="Email"
                type="email"
                value={form.email}
                onChange={update("email")}
                required
                placeholder="you@company.com"
              />

              <FormField
                id="password"
                label="Password"
                type="password"
                value={form.password}
                onChange={update("password")}
                required
                minLength={8}
                placeholder="Min. 8 characters"
              />

              <Button type="submit" loading={loading} className="w-full">
                Create Workspace
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-text-muted">
              Already have a workspace?{" "}
              <Link
                to="/login"
                className="font-medium text-primary hover:text-primary-hover"
              >
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
