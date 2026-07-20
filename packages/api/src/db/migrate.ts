import { rawDb } from './index';

async function migrate() {
  console.log('Running migrations...');

  const db = rawDb;

  db.exec(`
    CREATE TABLE IF NOT EXISTS tenants (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      settings TEXT DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id),
      email TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'employee' CHECK(role IN ('owner','admin','employee')),
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  db.exec(`CREATE INDEX IF NOT EXISTS users_tenant_idx ON users(tenant_id)`);
  db.exec(`CREATE INDEX IF NOT EXISTS users_email_idx ON users(email)`);
  db.exec(`CREATE INDEX IF NOT EXISTS users_tenant_email_idx ON users(tenant_id, email)`);

  db.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id),
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      address TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  db.exec(`CREATE INDEX IF NOT EXISTS customers_tenant_idx ON customers(tenant_id)`);
  db.exec(`CREATE INDEX IF NOT EXISTS customers_email_idx ON customers(email)`);

  db.exec(`
    CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id),
      customer_id TEXT REFERENCES customers(id),
      source TEXT NOT NULL DEFAULT 'website' CHECK(source IN ('website','phone','referral','walk-in','social','email','other')),
      status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','qualified','contacted','converted','lost')),
      priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('low','medium','high')),
      notes TEXT DEFAULT '',
      assigned_to_id TEXT REFERENCES users(id),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  db.exec(`CREATE INDEX IF NOT EXISTS leads_tenant_idx ON leads(tenant_id)`);
  db.exec(`CREATE INDEX IF NOT EXISTS leads_status_idx ON leads(tenant_id, status)`);
  db.exec(`CREATE INDEX IF NOT EXISTS leads_assigned_idx ON leads(tenant_id, assigned_to_id)`);

  db.exec(`
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id),
      customer_id TEXT NOT NULL REFERENCES customers(id),
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled','inProgress','completed','cancelled')),
      scheduled_at TEXT,
      completed_at TEXT,
      assigned_to_id TEXT REFERENCES users(id),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  db.exec(`CREATE INDEX IF NOT EXISTS jobs_tenant_idx ON jobs(tenant_id)`);
  db.exec(`CREATE INDEX IF NOT EXISTS jobs_status_idx ON jobs(tenant_id, status)`);
  db.exec(`CREATE INDEX IF NOT EXISTS jobs_customer_idx ON jobs(tenant_id, customer_id)`);

  db.exec(`
    CREATE TABLE IF NOT EXISTS estimates (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id),
      customer_id TEXT NOT NULL REFERENCES customers(id),
      job_id TEXT REFERENCES jobs(id),
      amount INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','sent','accepted','declined')),
      line_items TEXT DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  db.exec(`CREATE INDEX IF NOT EXISTS estimates_tenant_idx ON estimates(tenant_id)`);
  db.exec(`CREATE INDEX IF NOT EXISTS estimates_status_idx ON estimates(tenant_id, status)`);

  db.exec(`
    CREATE TABLE IF NOT EXISTS communications (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id),
      customer_id TEXT REFERENCES customers(id),
      lead_id TEXT REFERENCES leads(id),
      type TEXT NOT NULL CHECK(type IN ('email','sms','call','note')),
      direction TEXT NOT NULL DEFAULT 'outbound' CHECK(direction IN ('inbound','outbound')),
      content TEXT NOT NULL DEFAULT '',
      sent_at TEXT,
      created_at TEXT NOT NULL
    )
  `);

  db.exec(`CREATE INDEX IF NOT EXISTS comms_tenant_idx ON communications(tenant_id)`);
  db.exec(`CREATE INDEX IF NOT EXISTS comms_customer_idx ON communications(tenant_id, customer_id)`);

  console.log('Migrations complete. All tables created.');
}

migrate().catch(console.error);
