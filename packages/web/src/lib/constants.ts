export interface ModuleItem {
  id: string;
  label: string;
  path: string;
  enabled: boolean; // for progressive disclosure
}

export const MAIN_MODULES: ModuleItem[] = [
  { id: 'dashboard', label: 'Dashboard', path: '/', enabled: true },
  { id: 'leads', label: 'Leads', path: '/leads', enabled: true },
  { id: 'customers', label: 'Customers', path: '/customers', enabled: true },
  { id: 'jobs', label: 'Jobs', path: '/jobs', enabled: true },
  { id: 'calendar', label: 'Calendar', path: '/calendar', enabled: true },
  { id: 'estimates', label: 'Estimates', path: '/estimates', enabled: true },
  { id: 'invoices', label: 'Invoices', path: '/invoices', enabled: true },
  { id: 'advisor', label: 'Advisor', path: '/advisor', enabled: true },
];

export const FUTURE_MODULES: ModuleItem[] = [
  { id: 'websites', label: 'Websites', path: '/websites', enabled: false },
  { id: 'reports', label: 'Reports', path: '/reports', enabled: false },
  { id: 'integrations', label: 'Integrations', path: '/integrations', enabled: false },
];
