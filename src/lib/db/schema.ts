import {
    pgTable,
    uuid,
    text,
    timestamp,
    boolean,
    integer,
    numeric,
    jsonb,
    time,
    date,
    uniqueIndex,
    index,
    vector,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ── Tenants (Better Auth organization) ────────────────────────
export const tenants = pgTable("tenants", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    logo: text("logo"),
    metadata: text("metadata"),
    phoneNumber: text("phone_number"),
    industry: text("industry").default("general"),
    settings: jsonb("settings").default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// ── Users (Better Auth user) ──────────────────────────────────
export const users = pgTable("users", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }),
    name: text("name").default("").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").default(false).notNull(),
    image: text("image"),
    fullName: text("full_name"),
    role: text("role").default("member").notNull(), // 'owner' | 'admin' | 'member'
    onboardingCompleted: boolean("onboarding_completed").default(false),
    onboardingStep: integer("onboarding_step").default(1),
    industry: text("industry"),
    roleInCompany: text("role_in_company"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_users_tenant").on(table.tenantId),
]);

// ── Sessions (Better Auth session) ────────────────────────────
export const sessions = pgTable("sessions", {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    activeOrganizationId: uuid("active_organization_id").references(() => tenants.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_sessions_user").on(table.userId),
]);

// ── Accounts (Better Auth account) ────────────────────────────
export const accounts = pgTable("accounts", {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_accounts_user").on(table.userId),
]);

// ── Verifications (Better Auth verification) ──────────────────
export const verifications = pgTable("verifications", {
    id: uuid("id").primaryKey().defaultRandom(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_verifications_identifier").on(table.identifier),
]);

// ── Members (Better Auth organization member) ─────────────────
export const members = pgTable("members", {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
    role: text("role").default("member").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    uniqueIndex("uniq_member_org_user").on(table.organizationId, table.userId),
    index("idx_members_org").on(table.organizationId),
    index("idx_members_user").on(table.userId),
]);

// ── Invitations (Better Auth organization invitation) ─────────
export const invitations = pgTable("invitations", {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    email: text("email").notNull(),
    role: text("role").default("member").notNull(),
    status: text("status").default("pending").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    inviterId: uuid("inviter_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_invitations_org").on(table.organizationId),
    index("idx_invitations_email").on(table.email),
]);

// ── Companies (B2B Accounts) ──────────────────────────────────
export const companies = pgTable("companies", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    name: text("name").notNull(),
    domain: text("domain"),
    website: text("website"),
    industry: text("industry"),
    phone: text("phone"),
    email: text("email"),
    address: text("address"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_companies_tenant").on(table.tenantId),
    index("idx_companies_domain").on(table.tenantId, table.domain),
]);

// ── Contacts ──────────────────────────────────────────────────
export const contacts = pgTable("contacts", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    companyId: uuid("company_id").references(() => companies.id, { onDelete: "set null" }),
    firstName: text("first_name").notNull(),
    lastName: text("last_name"),
    email: text("email"),
    phone: text("phone"),
    dateOfBirth: date("date_of_birth"),
    dndSms: boolean("dnd_sms").default(false).notNull(),
    dndEmail: boolean("dnd_email").default(false).notNull(),
    dndCall: boolean("dnd_call").default(false).notNull(),
    dndAll: boolean("dnd_all").default(false).notNull(),
    dndSettings: jsonb("dnd_settings").default({}),
    tags: text("tags").array().default(sql`'{}'`),
    source: text("source"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_contacts_tenant").on(table.tenantId),
    index("idx_contacts_company").on(table.companyId),
    index("idx_contacts_tenant_email").on(table.tenantId, table.email),
    index("idx_contacts_tenant_phone").on(table.tenantId, table.phone),
    index("idx_contacts_dob").on(table.dateOfBirth),
]);

// ── Contact Activities ────────────────────────────────────────
export const contactActivities = pgTable("contact_activities", {
    id: uuid("id").primaryKey().defaultRandom(),
    contactId: uuid("contact_id").references(() => contacts.id, { onDelete: "cascade" }).notNull(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    type: text("type").notNull(), // 'note' | 'call_log' | 'sms' | 'email' | 'system'
    content: text("content"),
    metadata: jsonb("metadata").default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    createdBy: uuid("created_by").references(() => users.id),
}, (table) => [
    index("idx_contact_activities_contact_id").on(table.contactId),
    index("idx_contact_activities_tenant").on(table.tenantId),
    index("idx_contact_activities_tenant_contact").on(table.tenantId, table.contactId, table.createdAt),
]);

// ── Contact Views (Saved Filters) ─────────────────────────────
export const contactViews = pgTable("contact_views", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    name: text("name").notNull(),
    filters: jsonb("filters").default({}).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    createdBy: uuid("created_by").references(() => users.id),
}, (table) => [
    index("idx_contact_views_tenant_id").on(table.tenantId),
]);

// ── Conversations ─────────────────────────────────────────────
export const conversations = pgTable("conversations", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    contactId: uuid("contact_id").references(() => contacts.id, { onDelete: "cascade" }).notNull(),
    channel: text("channel").default("sms"), // 'sms' | 'email' | 'facebook' | 'instagram'
    status: text("status").default("open"), // 'open' | 'closed'
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }).defaultNow(),
    lastMessagePreview: text("last_message_preview"),
    unreadCount: integer("unread_count").default(0),
    isStarred: boolean("is_starred").default(false),
    assignedTo: uuid("assigned_to").references(() => users.id),
    metadata: jsonb("metadata").default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_conversations_tenant").on(table.tenantId),
    index("idx_conversations_contact").on(table.contactId),
    index("idx_conversations_tenant_contact").on(table.tenantId, table.contactId, table.lastMessageAt),
]);

// ── Messages ──────────────────────────────────────────────────
export const messages = pgTable("messages", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    conversationId: uuid("conversation_id").references(() => conversations.id, { onDelete: "cascade" }).notNull(),
    direction: text("direction").notNull(), // 'inbound' | 'outbound'
    channel: text("channel").default("sms"), // 'sms' | 'email'
    content: text("content").notNull(),
    isInternal: boolean("is_internal").default(false),
    metadata: jsonb("metadata").default({}),
    sentAt: timestamp("sent_at", { withTimezone: true }).defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_messages_conversation").on(table.conversationId),
    index("idx_messages_tenant").on(table.tenantId),
    index("idx_messages_tenant_conversation").on(table.tenantId, table.conversationId, table.createdAt),
]);

// ── Forms ─────────────────────────────────────────────────────
export const forms = pgTable("forms", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    name: text("name").notNull(),
    description: text("description"),
    status: text("status").default("draft").notNull(),
    views: integer("views").default(0).notNull(),
    fields: jsonb("fields").default([]),
    theme: jsonb("theme").default({}),
    redirectUrl: text("redirect_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_forms_tenant").on(table.tenantId),
]);

// ── Form Submissions ──────────────────────────────────────────
export const formSubmissions = pgTable("form_submissions", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    formId: uuid("form_id").references(() => forms.id, { onDelete: "cascade" }).notNull(),
    contactId: uuid("contact_id").references(() => contacts.id, { onDelete: "set null" }),
    data: jsonb("data").notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow(),
}, (table) => [
    index("idx_form_submissions_tenant_contact").on(table.tenantId, table.contactId, table.submittedAt),
]);

// ── Pipelines & Kanban ────────────────────────────────────────
export const pipelines = pgTable("pipelines", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    createdBy: uuid("created_by").references(() => users.id),
});

export const pipelineStages = pgTable("pipeline_stages", {
    id: uuid("id").primaryKey().defaultRandom(),
    pipelineId: uuid("pipeline_id").references(() => pipelines.id, { onDelete: "cascade" }).notNull(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    name: text("name").notNull(),
    orderIndex: integer("order_index").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const opportunities = pgTable("opportunities", {
    id: uuid("id").primaryKey().defaultRandom(),
    contactId: uuid("contact_id").references(() => contacts.id, { onDelete: "cascade" }).notNull(),
    pipelineStageId: uuid("pipeline_stage_id").references(() => pipelineStages.id, { onDelete: "cascade" }).notNull(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    title: text("title").notNull(),
    value: numeric("value", { precision: 12, scale: 2 }).default("0"),
    status: text("status").default("open").notNull(), // 'open' | 'won' | 'lost'
    orderIndex: integer("order_index").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    createdBy: uuid("created_by").references(() => users.id),
}, (table) => [
    index("idx_opportunities_tenant_contact").on(table.tenantId, table.contactId, table.createdAt),
]);

// ── External Accounts (Calendar Sync: Google / Outlook) ───────
export const externalAccounts = pgTable("external_accounts", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    provider: text("provider").notNull(), // 'google' | 'outlook'
    providerAccountId: text("provider_account_id").notNull(),
    accessToken: text("access_token").notNull(),
    refreshToken: text("refresh_token"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    scopes: text("scopes").array(),
    metadata: jsonb("metadata").default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    uniqueIndex("uniq_external_account").on(table.tenantId, table.provider, table.providerAccountId),
    index("idx_external_accounts_tenant").on(table.tenantId),
]);

// ── Calendars ─────────────────────────────────────────────────
export const calendars = pgTable("calendars", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    location: text("location"),
    timezone: text("timezone").default("UTC").notNull(),
    durationMinutes: integer("duration_minutes").default(30).notNull(),
    bufferMinutes: integer("buffer_minutes").default(0).notNull(),
    isActive: boolean("is_active").default(true),
    externalAccountId: uuid("external_account_id").references(() => externalAccounts.id, { onDelete: "set null" }),
    externalCalendarId: text("external_calendar_id"),
    syncDirection: text("sync_direction").default("off"), // 'off' | 'one_way' | 'bi_directional'
    lastSyncAt: timestamp("last_sync_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    uniqueIndex("uniq_calendar_slug").on(table.tenantId, table.slug),
]);

export const calendarAvailability = pgTable("calendar_availability", {
    id: uuid("id").primaryKey().defaultRandom(),
    calendarId: uuid("calendar_id").references(() => calendars.id, { onDelete: "cascade" }).notNull(),
    dayOfWeek: integer("day_of_week").notNull(), // 0 = Sunday
    startTime: time("start_time").notNull(),
    endTime: time("end_time").notNull(),
});

export const appointments = pgTable("appointments", {
    id: uuid("id").primaryKey().defaultRandom(),
    calendarId: uuid("calendar_id").references(() => calendars.id, { onDelete: "cascade" }).notNull(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    contactId: uuid("contact_id").references(() => contacts.id, { onDelete: "cascade" }).notNull(),
    startTime: timestamp("start_time", { withTimezone: true }).notNull(),
    endTime: timestamp("end_time", { withTimezone: true }).notNull(),
    status: text("status").default("confirmed").notNull(), // 'confirmed' | 'cancelled' | 'rescheduled' | 'no_show' | 'completed'
    location: text("location"),
    notes: text("notes"),
    externalEventId: text("external_event_id"),
    externalProvider: text("external_provider"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_appointments_external_id").on(table.externalEventId),
    index("idx_appointments_tenant_contact").on(table.tenantId, table.contactId, table.startTime),
]);

export const calendarOverrides = pgTable("calendar_overrides", {
    id: uuid("id").primaryKey().defaultRandom(),
    calendarId: uuid("calendar_id").references(() => calendars.id, { onDelete: "cascade" }).notNull(),
    date: date("date").notNull(),
    isUnavailable: boolean("is_unavailable").default(false),
    startTime: time("start_time"),
    endTime: time("end_time"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const externalCalendarEvents = pgTable("external_calendar_events", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    externalAccountId: uuid("external_account_id").references(() => externalAccounts.id, { onDelete: "cascade" }).notNull(),
    externalCalendarId: text("external_calendar_id").notNull(),
    externalEventId: text("external_event_id").notNull(),
    title: text("title"),
    startTime: timestamp("start_time", { withTimezone: true }).notNull(),
    endTime: timestamp("end_time", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    uniqueIndex("uniq_ext_event").on(table.externalAccountId, table.externalCalendarId, table.externalEventId),
    index("idx_ext_events_time").on(table.externalAccountId, table.startTime, table.endTime),
    index("idx_ext_events_tenant").on(table.tenantId),
]);

// ── Reputation / Reviews ──────────────────────────────────────
export const reviews = pgTable("reviews", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    contactId: uuid("contact_id").references(() => contacts.id, { onDelete: "set null" }),
    platform: text("platform").default("google"), // 'google' | 'facebook' | 'other'
    reviewerName: text("reviewer_name").notNull(),
    reviewerPhotoUrl: text("reviewer_photo_url"),
    rating: integer("rating").notNull(),
    content: text("content"),
    replyContent: text("reply_content"),
    status: text("status").default("pending"), // 'pending' | 'replied' | 'ignored'
    externalId: text("external_id"),
    reviewDate: timestamp("review_date", { withTimezone: true }).defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_reviews_tenant_id").on(table.tenantId),
    index("idx_reviews_status").on(table.tenantId, table.status),
]);

// ── Workflows Engine ──────────────────────────────────────────
export const workflows = pgTable("workflows", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    name: text("name").notNull(),
    description: text("description"),
    triggerType: text("trigger_type").notNull(),
    status: text("status").default("draft").notNull(), // 'draft' | 'published' | 'paused'
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_workflows_tenant").on(table.tenantId),
]);

export const workflowVersions = pgTable("workflow_versions", {
    id: uuid("id").primaryKey().defaultRandom(),
    workflowId: uuid("workflow_id").references(() => workflows.id, { onDelete: "cascade" }).notNull(),
    versionNumber: integer("version_number").notNull(),
    definition: jsonb("definition").notNull(),
    isPublished: boolean("is_published").default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    createdBy: uuid("created_by").references(() => users.id),
});

export const workflowExecutions = pgTable("workflow_executions", {
    id: uuid("id").primaryKey().defaultRandom(),
    workflowId: uuid("workflow_id").references(() => workflows.id, { onDelete: "cascade" }).notNull(),
    versionId: uuid("version_id").references(() => workflowVersions.id, { onDelete: "cascade" }).notNull(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    triggerData: jsonb("trigger_data"),
    status: text("status").default("running").notNull(), // 'running' | 'completed' | 'failed' | 'waiting'
    currentStepId: text("current_step_id"),
    context: jsonb("context"),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    errorMessage: text("error_message"),
});

export const workflowSettings = pgTable("workflow_settings", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    key: text("key").notNull(),
    enabled: boolean("enabled").default(false),
    config: jsonb("config").default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    uniqueIndex("uniq_workflow_settings").on(table.tenantId, table.key),
]);

// ── Audit Logs ────────────────────────────────────────────────
export const auditLogs = pgTable("audit_logs", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    userId: uuid("user_id").references(() => users.id),
    action: text("action").notNull(),
    resourceType: text("resource_type"),
    resourceId: uuid("resource_id"),
    metadata: jsonb("metadata").default({}),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_audit_logs_tenant").on(table.tenantId),
    index("idx_audit_logs_action").on(table.action),
    index("idx_audit_logs_created").on(table.createdAt),
]);

// ── Usage Logs ────────────────────────────────────────────────
export const usageLogs = pgTable("usage_logs", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    resourceType: text("resource_type").notNull(), // 'sms' | 'email' | 'review_ai' | 'form_submission'
    quantity: integer("quantity").default(1),
    metadata: jsonb("metadata").default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_usage_logs_tenant_resource").on(table.tenantId, table.resourceType, table.createdAt),
]);

// ── AI-Native Knowledge & Agent Engine ────────────────────────
export const tenantKnowledgeSources = pgTable("tenant_knowledge_sources", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    title: text("title").notNull(),
    sourceType: text("source_type").notNull(), // 'faq' | 'document' | 'url' | 'service_catalog'
    rawContent: text("raw_content").notNull(),
    metadata: jsonb("metadata").default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_knowledge_sources_tenant").on(table.tenantId),
]);

export const knowledgeChunks = pgTable("knowledge_chunks", {
    id: uuid("id").primaryKey().defaultRandom(),
    sourceId: uuid("source_id").references(() => tenantKnowledgeSources.id, { onDelete: "cascade" }).notNull(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    content: text("content").notNull(),
    embedding: vector("embedding", { dimensions: 1536 }).notNull(), // OpenAI / text-embedding-3-small
    tokenCount: integer("token_count"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_knowledge_chunks_tenant").on(table.tenantId),
    index("idx_knowledge_chunks_source").on(table.sourceId),
    index("idx_knowledge_chunks_hnsw").using("hnsw", table.embedding.op("vector_cosine_ops")),
]);

export const agentConfigs = pgTable("agent_configs", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    agentType: text("agent_type").notNull(), // 'lead_qualifier' | 'booking_concierge' | 'review_guardian'
    isActive: boolean("is_active").default(false).notNull(),
    autonomyMode: text("autonomy_mode").default("draft_only").notNull(), // 'draft_only' | 'auto_pilot'
    systemPromptOverride: text("system_prompt_override"),
    confidenceThreshold: numeric("confidence_threshold", { precision: 3, scale: 2 }).default("0.85").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_agent_configs_tenant").on(table.tenantId),
    uniqueIndex("uniq_agent_configs_tenant_type").on(table.tenantId, table.agentType),
]);

export const agentRuns = pgTable("agent_runs", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    agentType: text("agent_type").notNull(),
    contactId: uuid("contact_id").references(() => contacts.id, { onDelete: "set null" }),
    triggerEvent: text("trigger_event").notNull(),
    status: text("status").notNull(), // 'running' | 'completed' | 'draft_pending' | 'failed' | 'escalated'
    inputContext: jsonb("input_context").notNull(),
    reasoningSteps: jsonb("reasoning_steps").default([]),
    actionsTaken: jsonb("actions_taken").default([]),
    draftOutput: text("draft_output"),
    humanApproved: boolean("human_approved"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_agent_runs_tenant").on(table.tenantId),
    index("idx_agent_runs_contact").on(table.contactId),
]);

export type TenantKnowledgeSource = typeof tenantKnowledgeSources.$inferSelect;
export type NewTenantKnowledgeSource = typeof tenantKnowledgeSources.$inferInsert;
export type KnowledgeChunk = typeof knowledgeChunks.$inferSelect;
export type NewKnowledgeChunk = typeof knowledgeChunks.$inferInsert;
export type AgentConfig = typeof agentConfigs.$inferSelect;
export type NewAgentConfig = typeof agentConfigs.$inferInsert;
export type AgentRun = typeof agentRuns.$inferSelect;
export type NewAgentRun = typeof agentRuns.$inferInsert;

// ── Tasks ─────────────────────────────────────────────────────
export const tasks = pgTable("tasks", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    contactId: uuid("contact_id").references(() => contacts.id, { onDelete: "set null" }),
    opportunityId: uuid("opportunity_id").references(() => opportunities.id, { onDelete: "set null" }),
    assignedTo: uuid("assigned_to").references(() => users.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    description: text("description"),
    status: text("status").default("pending").notNull(), // 'pending' | 'in_progress' | 'completed'
    priority: text("priority").default("medium").notNull(), // 'low' | 'medium' | 'high'
    dueDate: timestamp("due_date", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_tasks_tenant").on(table.tenantId),
    index("idx_tasks_tenant_status").on(table.tenantId, table.status),
    index("idx_tasks_tenant_assigned").on(table.tenantId, table.assignedTo),
    index("idx_tasks_contact").on(table.contactId),
    index("idx_tasks_due_date").on(table.tenantId, table.dueDate),
]);

// ── Custom Fields ─────────────────────────────────────────────
export const customFieldDefinitions = pgTable("custom_field_definitions", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    entityType: text("entity_type").notNull(), // 'contact' | 'opportunity'
    fieldKey: text("field_key").notNull(),
    label: text("label").notNull(),
    fieldType: text("field_type").notNull(), // 'text' | 'number' | 'date' | 'boolean' | 'select' | 'textarea'
    options: jsonb("options").default([]).notNull(),
    isRequired: boolean("is_required").default(false).notNull(),
    orderIndex: integer("order_index").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    uniqueIndex("uniq_custom_field_def").on(table.tenantId, table.entityType, table.fieldKey),
    index("idx_custom_field_defs_tenant_entity").on(table.tenantId, table.entityType),
]);

export const customFieldValues = pgTable("custom_field_values", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    fieldDefinitionId: uuid("field_definition_id").references(() => customFieldDefinitions.id, { onDelete: "cascade" }).notNull(),
    entityType: text("entity_type").notNull(), // 'contact' | 'opportunity'
    entityId: uuid("entity_id").notNull(),
    value: text("value"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    uniqueIndex("uniq_custom_field_val").on(table.fieldDefinitionId, table.entityId),
    index("idx_custom_field_vals_entity").on(table.tenantId, table.entityType, table.entityId),
]);

export type Company = typeof companies.$inferSelect;
export type NewCompany = typeof companies.$inferInsert;
export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type CustomFieldDefinition = typeof customFieldDefinitions.$inferSelect;
export type NewCustomFieldDefinition = typeof customFieldDefinitions.$inferInsert;
export type CustomFieldValue = typeof customFieldValues.$inferSelect;
export type NewCustomFieldValue = typeof customFieldValues.$inferInsert;

// ── Telephony, Power Dialer, 10DLC/TCPA, IVR & AI Voice ───────
export const voicemailDrops = pgTable("voicemail_drops", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    name: text("name").notNull(),
    audioUrl: text("audio_url"),
    scriptText: text("script_text"),
    voice: text("voice").default("female").notNull(),
    durationSeconds: integer("duration_seconds").default(0).notNull(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_voicemail_drops_tenant").on(table.tenantId),
]);

export const calls = pgTable("calls", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    contactId: uuid("contact_id").references(() => contacts.id, { onDelete: "set null" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    direction: text("direction").notNull(), // 'inbound' | 'outbound'
    fromNumber: text("from_number").notNull(),
    toNumber: text("to_number").notNull(),
    status: text("status").default("initiated").notNull(), // 'initiated' | 'ringing' | 'answered' | 'completed' | 'missed' | 'busy' | 'no_answer' | 'failed' | 'voicemail'
    durationSeconds: integer("duration_seconds").default(0).notNull(),
    hangupCause: text("hangup_cause"),
    callControlId: text("call_control_id"),
    callLegId: text("call_leg_id"),
    callSessionId: text("call_session_id"),
    recordingId: text("recording_id"),
    recordingUrl: text("recording_url"),
    recordingDurationSeconds: integer("recording_duration_seconds"),
    voicemailDropId: uuid("voicemail_drop_id").references(() => voicemailDrops.id, { onDelete: "set null" }),
    disposition: text("disposition"),
    notes: text("notes"),
    handledBy: text("handled_by").default("human").notNull(), // 'human' | 'ai' | 'ivr' | 'voicemail'
    transcript: text("transcript"),
    transcriptSegments: jsonb("transcript_segments").default([]).notNull(),
    aiSummary: text("ai_summary"),
    aiSentiment: text("ai_sentiment"), // 'positive' | 'neutral' | 'negative' | 'mixed'
    aiMetadata: jsonb("ai_metadata").default({}).notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    answeredAt: timestamp("answered_at", { withTimezone: true }),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_calls_tenant").on(table.tenantId),
    index("idx_calls_tenant_created").on(table.tenantId, table.createdAt),
    index("idx_calls_tenant_contact").on(table.tenantId, table.contactId),
    index("idx_calls_tenant_status").on(table.tenantId, table.status),
    index("idx_calls_control_id").on(table.callControlId),
    index("idx_calls_session_id").on(table.callSessionId),
]);

export const dialerQueues = pgTable("dialer_queues", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    name: text("name").notNull(),
    contactViewId: uuid("contact_view_id").references(() => contactViews.id, { onDelete: "set null" }),
    filters: jsonb("filters").default({}).notNull(),
    voicemailDropId: uuid("voicemail_drop_id").references(() => voicemailDrops.id, { onDelete: "set null" }),
    status: text("status").default("idle").notNull(), // 'idle' | 'active' | 'paused' | 'completed'
    totalItems: integer("total_items").default(0).notNull(),
    completedItems: integer("completed_items").default(0).notNull(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_dialer_queues_tenant").on(table.tenantId),
]);

export const dialerQueueItems = pgTable("dialer_queue_items", {
    id: uuid("id").primaryKey().defaultRandom(),
    queueId: uuid("queue_id").references(() => dialerQueues.id, { onDelete: "cascade" }).notNull(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    contactId: uuid("contact_id").references(() => contacts.id, { onDelete: "cascade" }).notNull(),
    position: integer("position").default(0).notNull(),
    status: text("status").default("pending").notNull(), // 'pending' | 'dialing' | 'completed' | 'skipped' | 'failed'
    callId: uuid("call_id").references(() => calls.id, { onDelete: "set null" }),
    disposition: text("disposition"),
    notes: text("notes"),
    attemptedAt: timestamp("attempted_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_dialer_queue_items_queue").on(table.queueId, table.position),
    index("idx_dialer_queue_items_tenant").on(table.tenantId),
]);

export const telephonyCompliance = pgTable("telephony_compliance", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    brandName: text("brand_name"),
    brandEin: text("brand_ein"),
    brandEntityType: text("brand_entity_type").default("PRIVATE_PROFIT").notNull(),
    brandVertical: text("brand_vertical").default("PROFESSIONAL").notNull(),
    telnyxBrandId: text("telnyx_brand_id"),
    brandStatus: text("brand_status").default("unregistered").notNull(), // 'unregistered' | 'pending' | 'verified' | 'vetted' | 'failed'
    campaignUseCase: text("campaign_use_case").default("MIXED").notNull(),
    campaignDescription: text("campaign_description"),
    sampleMessages: jsonb("sample_messages").default([]).notNull(),
    telnyxCampaignId: text("telnyx_campaign_id"),
    campaignStatus: text("campaign_status").default("unregistered").notNull(), // 'unregistered' | 'pending' | 'active' | 'suspended' | 'failed'
    tcpaQuietHoursEnabled: boolean("tcpa_quiet_hours_enabled").default(true).notNull(),
    quietHoursStart: text("quiet_hours_start").default("21:00").notNull(),
    quietHoursEnd: text("quiet_hours_end").default("08:00").notNull(),
    defaultTimezone: text("default_timezone").default("America/New_York").notNull(),
    enforceOnSms: boolean("enforce_on_sms").default(true).notNull(),
    enforceOnCalls: boolean("enforce_on_calls").default(true).notNull(),
    overrideNotes: text("override_notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    uniqueIndex("uniq_telephony_compliance_tenant").on(table.tenantId),
]);

export const ivrRoutes = pgTable("ivr_routes", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    name: text("name").notNull(),
    phoneNumber: text("phone_number"),
    greetingText: text("greeting_text").default("Thank you for calling. Please listen carefully to the following options.").notNull(),
    greetingAudioUrl: text("greeting_audio_url"),
    timeoutSeconds: integer("timeout_seconds").default(15).notNull(),
    menuOptions: jsonb("menu_options").default([]).notNull(),
    ringGroupMembers: jsonb("ring_group_members").default([]).notNull(),
    ringStrategy: text("ring_strategy").default("simultaneous").notNull(), // 'simultaneous' | 'round_robin' | 'sequential'
    fallbackAction: text("fallback_action").default("voicemail").notNull(), // 'voicemail' | 'forward' | 'ai_voice' | 'hangup'
    fallbackTarget: text("fallback_target"),
    businessHoursOnly: boolean("business_hours_only").default(false).notNull(),
    businessHours: jsonb("business_hours").default({}).notNull(),
    afterHoursAction: text("after_hours_action").default("voicemail").notNull(),
    afterHoursTarget: text("after_hours_target"),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("idx_ivr_routes_tenant").on(table.tenantId),
]);

export const voiceReceptionistConfigs = pgTable("voice_receptionist_configs", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }).notNull(),
    isEnabled: boolean("is_enabled").default(false).notNull(),
    assistantName: text("assistant_name").default("Ava").notNull(),
    greetingText: text("greeting_text").default("Hi! Thanks for calling. How can I help you today?").notNull(),
    systemPrompt: text("system_prompt"),
    sttProvider: text("stt_provider").default("deepgram").notNull(),
    sttModel: text("stt_model").default("nova-2").notNull(),
    ttsProvider: text("tts_provider").default("telnyx").notNull(),
    ttsVoice: text("tts_voice").default("female").notNull(),
    llmModel: text("llm_model").default("deepseek/deepseek-v4").notNull(),
    enabledTools: jsonb("enabled_tools").default(["search_kb", "check_availability", "book_appointment", "create_task", "transfer_human"]).notNull(),
    transferPhone: text("transfer_phone"),
    recordCalls: boolean("record_calls").default(true).notNull(),
    transcribeCalls: boolean("transcribe_calls").default(true).notNull(),
    sentimentAnalysisEnabled: boolean("sentiment_analysis_enabled").default(true).notNull(),
    bargeInEnabled: boolean("barge_in_enabled").default(true).notNull(),
    maxCallDurationSeconds: integer("max_call_duration_seconds").default(600).notNull(),
    fallbackToVoicemail: boolean("fallback_to_voicemail").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    uniqueIndex("uniq_voice_receptionist_tenant").on(table.tenantId),
]);

export type VoicemailDrop = typeof voicemailDrops.$inferSelect;
export type CallRecord = typeof calls.$inferSelect;
export type DialerQueue = typeof dialerQueues.$inferSelect;
export type DialerQueueItem = typeof dialerQueueItems.$inferSelect;
export type TelephonyCompliance = typeof telephonyCompliance.$inferSelect;
export type IvrRoute = typeof ivrRoutes.$inferSelect;
export type VoiceReceptionistConfig = typeof voiceReceptionistConfigs.$inferSelect;


