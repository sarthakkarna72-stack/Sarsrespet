import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    tenantName: '',
    tenantSlug: '',
    name: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTenantNameChange = (value: string) => {
    setForm((f) => ({
      ...f,
      tenantName: value,
      tenantSlug: value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signup(form);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  const update = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    if (field === 'tenantName') handleTenantNameChange(e.target.value);
    else setForm((f) => ({ ...f, [field]: e.target.value }));
  };

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="glow-card p-8">
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-bold text-text-primary">Create Your Workspace</h1>
            <p className="mt-2 text-sm text-text-secondary">Set up your business on FieldOS</p>
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="tenantName" className="mb-1 block text-sm font-medium text-text-secondary">
                Business Name
              </label>
              <input
                id="tenantName"
                type="text"
                value={form.tenantName}
                onChange={update('tenantName')}
                required
                className="w-full rounded-lg border border-border bg-surface-3 px-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                placeholder="Acme Roofing"
              />
            </div>
            <div>
              <label htmlFor="tenantSlug" className="mb-1 block text-sm font-medium text-text-secondary">
                Workspace URL Slug
              </label>
              <input
                id="tenantSlug"
                type="text"
                value={form.tenantSlug}
                onChange={update('tenantSlug')}
                required
                pattern="[a-z0-9-]+"
                className="w-full rounded-lg border border-border bg-surface-3 px-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                placeholder="acme-roofing"
              />
            </div>
            <div>
              <label htmlFor="name" className="mb-1 block text-sm font-medium text-text-secondary">
                Your Name
              </label>
              <input
                id="name"
                type="text"
                value={form.name}
                onChange={update('name')}
                required
                className="w-full rounded-lg border border-border bg-surface-3 px-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                placeholder="John Smith"
              />
            </div>
            <div>
              <label htmlFor="email" className="mb-1 block text-sm font-medium text-text-secondary">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={form.email}
                onChange={update('email')}
                required
                className="w-full rounded-lg border border-border bg-surface-3 px-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                placeholder="you@company.com"
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-1 block text-sm font-medium text-text-secondary">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={form.password}
                onChange={update('password')}
                required
                minLength={8}
                className="w-full rounded-lg border border-border bg-surface-3 px-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                placeholder="Min. 8 characters"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-accent/25 transition-all hover:bg-accent-bright disabled:opacity-50"
            >
              {loading ? 'Creating workspace...' : 'Create Workspace'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-text-muted">
            Already have a workspace?{' '}
            <Link to="/login" className="text-accent-bright hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
