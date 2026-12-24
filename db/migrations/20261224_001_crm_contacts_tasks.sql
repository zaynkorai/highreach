-- CRM, Contacts & Tasks Schema Expansion
-- Adds: companies, tasks, custom_field_definitions, custom_field_values,
--       and contacts.company_id / date_of_birth / per-channel DND columns.

CREATE TABLE IF NOT EXISTS "companies" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
    "name" text NOT NULL,
    "domain" text,
    "website" text,
    "industry" text,
    "phone" text,
    "email" text,
    "address" text,
    "notes" text,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_companies_tenant" ON "companies" ("tenant_id");
CREATE INDEX IF NOT EXISTS "idx_companies_domain" ON "companies" ("tenant_id", "domain");

ALTER TABLE "contacts" ADD COLUMN IF NOT EXISTS "company_id" uuid REFERENCES "companies"("id") ON DELETE SET NULL;
ALTER TABLE "contacts" ADD COLUMN IF NOT EXISTS "date_of_birth" date;
ALTER TABLE "contacts" ADD COLUMN IF NOT EXISTS "dnd_sms" boolean DEFAULT false NOT NULL;
ALTER TABLE "contacts" ADD COLUMN IF NOT EXISTS "dnd_email" boolean DEFAULT false NOT NULL;
ALTER TABLE "contacts" ADD COLUMN IF NOT EXISTS "dnd_call" boolean DEFAULT false NOT NULL;
ALTER TABLE "contacts" ADD COLUMN IF NOT EXISTS "dnd_all" boolean DEFAULT false NOT NULL;
ALTER TABLE "contacts" ADD COLUMN IF NOT EXISTS "dnd_settings" jsonb DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS "idx_contacts_company" ON "contacts" ("company_id");
CREATE INDEX IF NOT EXISTS "idx_contacts_tenant_email" ON "contacts" ("tenant_id", "email");
CREATE INDEX IF NOT EXISTS "idx_contacts_tenant_phone" ON "contacts" ("tenant_id", "phone");
CREATE INDEX IF NOT EXISTS "idx_contacts_dob" ON "contacts" ("date_of_birth");

-- Backfill dnd_sms from legacy sms_opted_out tag
UPDATE "contacts"
SET "dnd_sms" = true
WHERE "dnd_sms" = false
  AND 'sms_opted_out' = ANY(COALESCE("tags", ARRAY[]::text[]));

CREATE TABLE IF NOT EXISTS "tasks" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
    "contact_id" uuid REFERENCES "contacts"("id") ON DELETE SET NULL,
    "opportunity_id" uuid REFERENCES "opportunities"("id") ON DELETE SET NULL,
    "assigned_to" uuid REFERENCES "users"("id") ON DELETE SET NULL,
    "title" text NOT NULL,
    "description" text,
    "status" text DEFAULT 'pending' NOT NULL,
    "priority" text DEFAULT 'medium' NOT NULL,
    "due_date" timestamp with time zone,
    "completed_at" timestamp with time zone,
    "created_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_tasks_tenant" ON "tasks" ("tenant_id");
CREATE INDEX IF NOT EXISTS "idx_tasks_tenant_status" ON "tasks" ("tenant_id", "status");
CREATE INDEX IF NOT EXISTS "idx_tasks_tenant_assigned" ON "tasks" ("tenant_id", "assigned_to");
CREATE INDEX IF NOT EXISTS "idx_tasks_contact" ON "tasks" ("contact_id");
CREATE INDEX IF NOT EXISTS "idx_tasks_due_date" ON "tasks" ("tenant_id", "due_date");

CREATE TABLE IF NOT EXISTS "custom_field_definitions" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
    "entity_type" text NOT NULL,
    "field_key" text NOT NULL,
    "label" text NOT NULL,
    "field_type" text NOT NULL,
    "options" jsonb DEFAULT '[]'::jsonb NOT NULL,
    "is_required" boolean DEFAULT false NOT NULL,
    "order_index" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "uniq_custom_field_def" ON "custom_field_definitions" ("tenant_id", "entity_type", "field_key");
CREATE INDEX IF NOT EXISTS "idx_custom_field_defs_tenant_entity" ON "custom_field_definitions" ("tenant_id", "entity_type");

CREATE TABLE IF NOT EXISTS "custom_field_values" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
    "field_definition_id" uuid NOT NULL REFERENCES "custom_field_definitions"("id") ON DELETE CASCADE,
    "entity_type" text NOT NULL,
    "entity_id" uuid NOT NULL,
    "value" text,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "uniq_custom_field_val" ON "custom_field_values" ("field_definition_id", "entity_id");
CREATE INDEX IF NOT EXISTS "idx_custom_field_vals_entity" ON "custom_field_values" ("tenant_id", "entity_type", "entity_id");
