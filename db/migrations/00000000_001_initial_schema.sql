-- =============================================================
-- HighReach — Consolidated Initial Database Schema
-- Compatible with PostgreSQL 16+, pgvector, Drizzle ORM & Better Auth
-- =============================================================

-- =============================================================
-- 1. EXTENSIONS
-- =============================================================
CREATE EXTENSION IF NOT EXISTS vector;

-- =============================================================
-- 2. MIGRATION TRACKING
-- =============================================================
CREATE TABLE IF NOT EXISTS _migrations (
  id         SERIAL       PRIMARY KEY,
  name       TEXT         UNIQUE NOT NULL,
  applied_at TIMESTAMPTZ  DEFAULT NOW()
);

-- =============================================================
-- 3. CORE & BETTER AUTH TABLES
-- =============================================================

-- Tenants (Better Auth organization)
CREATE TABLE IF NOT EXISTS tenants (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT        NOT NULL,
  slug         TEXT        UNIQUE NOT NULL,
  logo         TEXT,
  metadata     TEXT,
  phone_number TEXT,
  industry     TEXT        DEFAULT 'general',
  settings     JSONB       DEFAULT '{}'::jsonb,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Users (Better Auth user)
CREATE TABLE IF NOT EXISTS users (
  id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id            UUID        REFERENCES tenants(id) ON DELETE CASCADE,
  name                 TEXT        NOT NULL DEFAULT '',
  email                TEXT        UNIQUE NOT NULL,
  email_verified       BOOLEAN     NOT NULL DEFAULT FALSE,
  image                TEXT,
  full_name            TEXT,
  role                 TEXT        NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  onboarding_completed BOOLEAN     DEFAULT FALSE,
  onboarding_step      INTEGER     DEFAULT 1,
  industry             TEXT,
  role_in_company      TEXT,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Sessions (Better Auth session)
CREATE TABLE IF NOT EXISTS sessions (
  id                     UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token                  TEXT        UNIQUE NOT NULL,
  expires_at             TIMESTAMPTZ NOT NULL,
  ip_address             TEXT,
  user_agent             TEXT,
  active_organization_id UUID        REFERENCES tenants(id) ON DELETE SET NULL,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Accounts (Better Auth account)
CREATE TABLE IF NOT EXISTS accounts (
  id                       UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id               TEXT        NOT NULL,
  provider_id              TEXT        NOT NULL,
  user_id                  UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  access_token             TEXT,
  refresh_token            TEXT,
  id_token                 TEXT,
  access_token_expires_at  TIMESTAMPTZ,
  refresh_token_expires_at TIMESTAMPTZ,
  scope                    TEXT,
  password                 TEXT,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Verifications (Better Auth verification)
CREATE TABLE IF NOT EXISTS verifications (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier TEXT        NOT NULL,
  value      TEXT        NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Members (Better Auth organization member)
CREATE TABLE IF NOT EXISTS members (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id         UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role            TEXT        NOT NULL DEFAULT 'member',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, user_id)
);

-- Invitations (Better Auth organization invitation)
CREATE TABLE IF NOT EXISTS invitations (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  email           TEXT        NOT NULL,
  role            TEXT        NOT NULL DEFAULT 'member',
  status          TEXT        NOT NULL DEFAULT 'pending',
  expires_at      TIMESTAMPTZ NOT NULL,
  inviter_id      UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================
-- 5. CRM: CONTACTS, CONVERSATIONS & MESSAGES
-- =============================================================

CREATE TABLE IF NOT EXISTS contacts (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id  UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  first_name TEXT        NOT NULL,
  last_name  TEXT,
  email      TEXT,
  phone      TEXT,
  tags       TEXT[]      DEFAULT '{}',
  source     TEXT,
  notes      TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contact_activities (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID        NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  tenant_id  UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  type       TEXT        NOT NULL CHECK (type IN ('note', 'call_log', 'sms', 'email', 'system')),
  content    TEXT,
  metadata   JSONB       DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID        REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS contact_views (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id  UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name       TEXT        NOT NULL,
  filters    JSONB       NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID        REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS conversations (
  id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id            UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  contact_id           UUID        NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  channel              TEXT        DEFAULT 'sms' CHECK (channel IN ('sms', 'email', 'facebook', 'instagram')),
  status               TEXT        DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  last_message_at      TIMESTAMPTZ DEFAULT NOW(),
  last_message_preview TEXT,
  unread_count         INTEGER     DEFAULT 0,
  is_starred           BOOLEAN     DEFAULT FALSE,
  assigned_to          UUID        REFERENCES users(id) ON DELETE SET NULL,
  metadata             JSONB       DEFAULT '{}'::jsonb,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS messages (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  conversation_id UUID        NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  direction       TEXT        NOT NULL CHECK (direction IN ('inbound', 'outbound')),
  channel         TEXT        DEFAULT 'sms' CHECK (channel IN ('sms', 'email')),
  content         TEXT        NOT NULL,
  is_internal     BOOLEAN     DEFAULT FALSE,
  metadata        JSONB       DEFAULT '{}'::jsonb,
  sent_at         TIMESTAMPTZ DEFAULT NOW(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================
-- 6. FORMS & SUBMISSIONS
-- =============================================================

CREATE TABLE IF NOT EXISTS forms (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name         TEXT        NOT NULL,
  description  TEXT,
  status       TEXT        NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'archived')),
  views        INTEGER     NOT NULL DEFAULT 0,
  fields       JSONB       DEFAULT '[]'::jsonb,
  theme        JSONB       DEFAULT '{}'::jsonb,
  redirect_url TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS form_submissions (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  form_id      UUID        NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  contact_id   UUID        REFERENCES contacts(id) ON DELETE SET NULL,
  data         JSONB       NOT NULL,
  submitted_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================
-- 7. PIPELINES & OPPORTUNITIES
-- =============================================================

CREATE TABLE IF NOT EXISTS pipelines (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id  UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name       TEXT        NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID        REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS pipeline_stages (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_id UUID        NOT NULL REFERENCES pipelines(id) ON DELETE CASCADE,
  tenant_id   UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name        TEXT        NOT NULL,
  order_index INTEGER     NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS opportunities (
  id                UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id        UUID           NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  pipeline_stage_id UUID           NOT NULL REFERENCES pipeline_stages(id) ON DELETE CASCADE,
  tenant_id         UUID           NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  title             TEXT           NOT NULL,
  value             NUMERIC(12, 2) DEFAULT 0,
  status            TEXT           NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'won', 'lost')),
  order_index       INTEGER        NOT NULL DEFAULT 0,
  created_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  created_by        UUID           REFERENCES users(id) ON DELETE SET NULL
);

-- =============================================================
-- 8. CALENDARS, BOOKING & EXTERNAL SYNC
-- =============================================================

CREATE TABLE IF NOT EXISTS external_accounts (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id           UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  provider            TEXT        NOT NULL CHECK (provider IN ('google', 'outlook')),
  provider_account_id TEXT        NOT NULL,
  access_token        TEXT        NOT NULL,
  refresh_token       TEXT,
  expires_at          TIMESTAMPTZ,
  scopes              TEXT[],
  metadata            JSONB       DEFAULT '{}'::jsonb,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, provider, provider_account_id)
);

CREATE TABLE IF NOT EXISTS calendars (
  id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id            UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name                 TEXT        NOT NULL,
  slug                 TEXT        NOT NULL,
  description          TEXT,
  location             TEXT,
  timezone             TEXT        NOT NULL DEFAULT 'UTC',
  duration_minutes     INTEGER     NOT NULL DEFAULT 30,
  buffer_minutes       INTEGER     NOT NULL DEFAULT 0,
  is_active            BOOLEAN     DEFAULT TRUE,
  external_account_id  UUID        REFERENCES external_accounts(id) ON DELETE SET NULL,
  external_calendar_id TEXT,
  sync_direction       TEXT        DEFAULT 'off' CHECK (sync_direction IN ('off', 'one_way', 'bi_directional')),
  last_sync_at         TIMESTAMPTZ,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, slug)
);

CREATE TABLE IF NOT EXISTS calendar_availability (
  id          UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  calendar_id UUID    NOT NULL REFERENCES calendars(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time  TIME    NOT NULL,
  end_time    TIME    NOT NULL,
  CHECK (start_time < end_time)
);

CREATE TABLE IF NOT EXISTS appointments (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  calendar_id       UUID        NOT NULL REFERENCES calendars(id) ON DELETE CASCADE,
  tenant_id         UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  contact_id        UUID        NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  start_time        TIMESTAMPTZ NOT NULL,
  end_time          TIMESTAMPTZ NOT NULL,
  status            TEXT        NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled', 'rescheduled', 'no_show', 'completed')),
  location          TEXT,
  notes             TEXT,
  external_event_id TEXT,
  external_provider TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS calendar_overrides (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  calendar_id    UUID        NOT NULL REFERENCES calendars(id) ON DELETE CASCADE,
  date           DATE        NOT NULL,
  is_unavailable BOOLEAN     DEFAULT FALSE,
  start_time     TIME,
  end_time       TIME,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS external_calendar_events (
  id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id            UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  external_account_id  UUID        NOT NULL REFERENCES external_accounts(id) ON DELETE CASCADE,
  external_calendar_id TEXT        NOT NULL,
  external_event_id    TEXT        NOT NULL,
  title                TEXT,
  start_time           TIMESTAMPTZ NOT NULL,
  end_time             TIMESTAMPTZ NOT NULL,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (external_account_id, external_calendar_id, external_event_id)
);

-- =============================================================
-- 9. REPUTATION / REVIEWS
-- =============================================================

CREATE TABLE IF NOT EXISTS reviews (
  id                 UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id          UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  contact_id         UUID        REFERENCES contacts(id) ON DELETE SET NULL,
  platform           TEXT        DEFAULT 'google' CHECK (platform IN ('google', 'facebook', 'other')),
  reviewer_name      TEXT        NOT NULL,
  reviewer_photo_url TEXT,
  rating             INTEGER     NOT NULL CHECK (rating BETWEEN 1 AND 5),
  content            TEXT,
  reply_content      TEXT,
  status             TEXT        DEFAULT 'pending' CHECK (status IN ('pending', 'replied', 'ignored')),
  external_id        TEXT,
  review_date        TIMESTAMPTZ DEFAULT NOW(),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================
-- 10. WORKFLOWS & AUTOMATIONS
-- =============================================================

CREATE TABLE IF NOT EXISTS workflows (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name         TEXT        NOT NULL,
  description  TEXT,
  trigger_type TEXT        NOT NULL,
  status       TEXT        NOT NULL DEFAULT 'draft',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workflow_versions (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id    UUID        NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
  version_number INTEGER     NOT NULL,
  definition     JSONB       NOT NULL,
  is_published   BOOLEAN     DEFAULT FALSE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by     UUID        REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS workflow_executions (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id     UUID        NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
  version_id      UUID        NOT NULL REFERENCES workflow_versions(id) ON DELETE CASCADE,
  tenant_id       UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  trigger_data    JSONB,
  status          TEXT        NOT NULL DEFAULT 'running',
  current_step_id TEXT,
  context         JSONB,
  started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at    TIMESTAMPTZ,
  error_message   TEXT
);

CREATE TABLE IF NOT EXISTS workflow_settings (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id  UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  key        TEXT        NOT NULL,
  enabled    BOOLEAN     DEFAULT FALSE,
  config     JSONB       DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, key)
);

-- =============================================================
-- 11. AUDIT & USAGE LOGS
-- =============================================================

CREATE TABLE IF NOT EXISTS audit_logs (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id       UUID        REFERENCES users(id) ON DELETE SET NULL,
  action        TEXT        NOT NULL,
  resource_type TEXT,
  resource_id   UUID,
  metadata      JSONB       DEFAULT '{}'::jsonb,
  ip_address    TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS usage_logs (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  resource_type TEXT        NOT NULL CHECK (resource_type IN ('sms', 'email', 'review_ai', 'form_submission')),
  quantity      INTEGER     DEFAULT 1,
  metadata      JSONB       DEFAULT '{}'::jsonb,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================
-- 11. AI KNOWLEDGE BASE & AGENT ENGINE
-- =============================================================

CREATE TABLE IF NOT EXISTS tenant_knowledge_sources (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  title       TEXT        NOT NULL,
  source_type TEXT        NOT NULL CHECK (source_type IN ('faq', 'document', 'url', 'service_catalog')),
  raw_content TEXT        NOT NULL,
  metadata    JSONB       DEFAULT '{}'::jsonb,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS knowledge_chunks (
  id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id   UUID         NOT NULL REFERENCES tenant_knowledge_sources(id) ON DELETE CASCADE,
  tenant_id   UUID         NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  content     TEXT         NOT NULL,
  embedding   vector(1536) NOT NULL,
  token_count INTEGER,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agent_configs (
  id                     UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id              UUID          NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  agent_type             TEXT          NOT NULL CHECK (agent_type IN ('lead_qualifier', 'booking_concierge', 'review_guardian')),
  is_active              BOOLEAN       NOT NULL DEFAULT FALSE,
  autonomy_mode          TEXT          NOT NULL DEFAULT 'draft_only' CHECK (autonomy_mode IN ('draft_only', 'auto_pilot')),
  system_prompt_override TEXT,
  confidence_threshold   NUMERIC(3, 2) NOT NULL DEFAULT 0.85,
  created_at             TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, agent_type)
);

CREATE TABLE IF NOT EXISTS agent_runs (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  agent_type      TEXT        NOT NULL,
  contact_id      UUID        REFERENCES contacts(id) ON DELETE SET NULL,
  trigger_event   TEXT        NOT NULL,
  status          TEXT        NOT NULL CHECK (status IN ('running', 'completed', 'draft_pending', 'failed', 'escalated')),
  input_context   JSONB       NOT NULL,
  reasoning_steps JSONB       DEFAULT '[]'::jsonb,
  actions_taken   JSONB       DEFAULT '[]'::jsonb,
  draft_output    TEXT,
  human_approved  BOOLEAN,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================
-- 14. FUNCTIONS & TRIGGERS
-- =============================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_tenants_updated_at ON tenants;
CREATE TRIGGER update_tenants_updated_at BEFORE UPDATE ON tenants
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_sessions_updated_at ON sessions;
CREATE TRIGGER update_sessions_updated_at BEFORE UPDATE ON sessions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_accounts_updated_at ON accounts;
CREATE TRIGGER update_accounts_updated_at BEFORE UPDATE ON accounts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_verifications_updated_at ON verifications;
CREATE TRIGGER update_verifications_updated_at BEFORE UPDATE ON verifications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_contacts_updated_at ON contacts;
CREATE TRIGGER update_contacts_updated_at BEFORE UPDATE ON contacts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_conversations_updated_at ON conversations;
CREATE TRIGGER update_conversations_updated_at BEFORE UPDATE ON conversations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_forms_updated_at ON forms;
CREATE TRIGGER update_forms_updated_at BEFORE UPDATE ON forms
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_external_accounts_updated_at ON external_accounts;
CREATE TRIGGER update_external_accounts_updated_at BEFORE UPDATE ON external_accounts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_calendars_updated_at ON calendars;
CREATE TRIGGER update_calendars_updated_at BEFORE UPDATE ON calendars
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_appointments_updated_at ON appointments;
CREATE TRIGGER update_appointments_updated_at BEFORE UPDATE ON appointments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_external_calendar_events_updated_at ON external_calendar_events;
CREATE TRIGGER update_external_calendar_events_updated_at BEFORE UPDATE ON external_calendar_events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_reviews_updated_at ON reviews;
CREATE TRIGGER update_reviews_updated_at BEFORE UPDATE ON reviews
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_workflows_updated_at ON workflows;
CREATE TRIGGER update_workflows_updated_at BEFORE UPDATE ON workflows
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_workflow_settings_updated_at ON workflow_settings;
CREATE TRIGGER update_workflow_settings_updated_at BEFORE UPDATE ON workflow_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_tenant_knowledge_sources_updated_at ON tenant_knowledge_sources;
CREATE TRIGGER update_tenant_knowledge_sources_updated_at BEFORE UPDATE ON tenant_knowledge_sources
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_agent_configs_updated_at ON agent_configs;
CREATE TRIGGER update_agent_configs_updated_at BEFORE UPDATE ON agent_configs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================
-- 15. INDEXES
-- =============================================================

-- Core & Auth
CREATE INDEX IF NOT EXISTS idx_users_tenant               ON users(tenant_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user              ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_accounts_user              ON accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_verifications_identifier   ON verifications(identifier);
CREATE INDEX IF NOT EXISTS idx_members_org                ON members(organization_id);
CREATE INDEX IF NOT EXISTS idx_members_user               ON members(user_id);
CREATE INDEX IF NOT EXISTS idx_invitations_org            ON invitations(organization_id);
CREATE INDEX IF NOT EXISTS idx_invitations_email          ON invitations(email);

-- CRM
CREATE INDEX IF NOT EXISTS idx_contacts_tenant                      ON contacts(tenant_id);
CREATE INDEX IF NOT EXISTS idx_contacts_tags                        ON contacts USING GIN (tags);
CREATE INDEX IF NOT EXISTS idx_contact_activities_contact_id        ON contact_activities(contact_id);
CREATE INDEX IF NOT EXISTS idx_contact_activities_tenant            ON contact_activities(tenant_id);
CREATE INDEX IF NOT EXISTS idx_contact_activities_tenant_contact    ON contact_activities(tenant_id, contact_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_views_tenant_id              ON contact_views(tenant_id);
CREATE INDEX IF NOT EXISTS idx_conversations_tenant                 ON conversations(tenant_id);
CREATE INDEX IF NOT EXISTS idx_conversations_contact                ON conversations(contact_id);
CREATE INDEX IF NOT EXISTS idx_conversations_tenant_contact         ON conversations(tenant_id, contact_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_conversation                ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_tenant                      ON messages(tenant_id);
CREATE INDEX IF NOT EXISTS idx_messages_tenant_conversation         ON messages(tenant_id, conversation_id, created_at ASC);

-- Forms
CREATE INDEX IF NOT EXISTS idx_forms_tenant                         ON forms(tenant_id);
CREATE INDEX IF NOT EXISTS idx_form_submissions_tenant_contact      ON form_submissions(tenant_id, contact_id, submitted_at DESC);

-- Pipelines
CREATE INDEX IF NOT EXISTS idx_pipelines_tenant_id                  ON pipelines(tenant_id);
CREATE INDEX IF NOT EXISTS idx_pipeline_stages_pipeline_id          ON pipeline_stages(pipeline_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_pipeline_stage_id      ON opportunities(pipeline_stage_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_contact_id             ON opportunities(contact_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_tenant_id              ON opportunities(tenant_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_tenant_contact         ON opportunities(tenant_id, contact_id, created_at DESC);

-- Calendars & External Sync
CREATE INDEX IF NOT EXISTS idx_external_accounts_tenant             ON external_accounts(tenant_id);
CREATE INDEX IF NOT EXISTS idx_external_accounts_provider           ON external_accounts(provider);
CREATE INDEX IF NOT EXISTS idx_calendars_tenant                     ON calendars(tenant_id);
CREATE INDEX IF NOT EXISTS idx_calendars_slug                       ON calendars(slug);
CREATE INDEX IF NOT EXISTS idx_availability_calendar                ON calendar_availability(calendar_id);
CREATE INDEX IF NOT EXISTS idx_appointments_calendar_time           ON appointments(calendar_id, start_time);
CREATE INDEX IF NOT EXISTS idx_appointments_tenant                  ON appointments(tenant_id);
CREATE INDEX IF NOT EXISTS idx_appointments_external_id             ON appointments(external_event_id);
CREATE INDEX IF NOT EXISTS idx_appointments_tenant_contact          ON appointments(tenant_id, contact_id, start_time DESC);
CREATE INDEX IF NOT EXISTS idx_ext_events_time                      ON external_calendar_events(external_account_id, start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_ext_events_tenant                    ON external_calendar_events(tenant_id);

-- Reviews
CREATE INDEX IF NOT EXISTS idx_reviews_tenant_id                    ON reviews(tenant_id);
CREATE INDEX IF NOT EXISTS idx_reviews_status                       ON reviews(tenant_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS uniq_reviews_tenant_external      ON reviews(tenant_id, external_id) WHERE external_id IS NOT NULL;

-- Workflows
CREATE INDEX IF NOT EXISTS idx_workflows_tenant                     ON workflows(tenant_id);
CREATE INDEX IF NOT EXISTS idx_executions_tenant                    ON workflow_executions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_executions_status                    ON workflow_executions(status);

-- Audit & Usage
CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant                    ON audit_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action                    ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created                   ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_usage_logs_tenant_resource           ON usage_logs(tenant_id, resource_type, created_at);

-- AI Knowledge & Agents
CREATE INDEX IF NOT EXISTS idx_knowledge_sources_tenant             ON tenant_knowledge_sources(tenant_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_tenant              ON knowledge_chunks(tenant_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_source              ON knowledge_chunks(source_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_hnsw                ON knowledge_chunks USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);
CREATE INDEX IF NOT EXISTS idx_agent_configs_tenant                 ON agent_configs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_agent_runs_tenant                    ON agent_runs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_agent_runs_contact                   ON agent_runs(contact_id);
