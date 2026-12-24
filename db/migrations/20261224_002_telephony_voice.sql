-- Telephony, Power Dialer, 10DLC/TCPA, IVR & AI Voice Receptionist Schema

CREATE TABLE IF NOT EXISTS "voicemail_drops" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
    "name" text NOT NULL,
    "audio_url" text,
    "script_text" text,
    "voice" text DEFAULT 'female' NOT NULL,
    "duration_seconds" integer DEFAULT 0 NOT NULL,
    "created_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_voicemail_drops_tenant" ON "voicemail_drops" ("tenant_id");

CREATE TABLE IF NOT EXISTS "calls" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
    "contact_id" uuid REFERENCES "contacts"("id") ON DELETE SET NULL,
    "user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
    "direction" text NOT NULL,
    "from_number" text NOT NULL,
    "to_number" text NOT NULL,
    "status" text DEFAULT 'initiated' NOT NULL,
    "duration_seconds" integer DEFAULT 0 NOT NULL,
    "hangup_cause" text,
    "call_control_id" text,
    "call_leg_id" text,
    "call_session_id" text,
    "recording_id" text,
    "recording_url" text,
    "recording_duration_seconds" integer,
    "voicemail_drop_id" uuid REFERENCES "voicemail_drops"("id") ON DELETE SET NULL,
    "disposition" text,
    "notes" text,
    "handled_by" text DEFAULT 'human' NOT NULL,
    "transcript" text,
    "transcript_segments" jsonb DEFAULT '[]'::jsonb NOT NULL,
    "ai_summary" text,
    "ai_sentiment" text,
    "ai_metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
    "started_at" timestamp with time zone DEFAULT now() NOT NULL,
    "answered_at" timestamp with time zone,
    "ended_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_calls_tenant" ON "calls" ("tenant_id");
CREATE INDEX IF NOT EXISTS "idx_calls_tenant_created" ON "calls" ("tenant_id", "created_at");
CREATE INDEX IF NOT EXISTS "idx_calls_tenant_contact" ON "calls" ("tenant_id", "contact_id");
CREATE INDEX IF NOT EXISTS "idx_calls_tenant_status" ON "calls" ("tenant_id", "status");
CREATE INDEX IF NOT EXISTS "idx_calls_control_id" ON "calls" ("call_control_id");
CREATE INDEX IF NOT EXISTS "idx_calls_session_id" ON "calls" ("call_session_id");

CREATE TABLE IF NOT EXISTS "dialer_queues" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
    "name" text NOT NULL,
    "contact_view_id" uuid REFERENCES "contact_views"("id") ON DELETE SET NULL,
    "filters" jsonb DEFAULT '{}'::jsonb NOT NULL,
    "voicemail_drop_id" uuid REFERENCES "voicemail_drops"("id") ON DELETE SET NULL,
    "status" text DEFAULT 'idle' NOT NULL,
    "total_items" integer DEFAULT 0 NOT NULL,
    "completed_items" integer DEFAULT 0 NOT NULL,
    "created_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_dialer_queues_tenant" ON "dialer_queues" ("tenant_id");

CREATE TABLE IF NOT EXISTS "dialer_queue_items" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "queue_id" uuid NOT NULL REFERENCES "dialer_queues"("id") ON DELETE CASCADE,
    "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
    "contact_id" uuid NOT NULL REFERENCES "contacts"("id") ON DELETE CASCADE,
    "position" integer DEFAULT 0 NOT NULL,
    "status" text DEFAULT 'pending' NOT NULL,
    "call_id" uuid REFERENCES "calls"("id") ON DELETE SET NULL,
    "disposition" text,
    "notes" text,
    "attempted_at" timestamp with time zone,
    "completed_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_dialer_queue_items_queue" ON "dialer_queue_items" ("queue_id", "position");
CREATE INDEX IF NOT EXISTS "idx_dialer_queue_items_tenant" ON "dialer_queue_items" ("tenant_id");

CREATE TABLE IF NOT EXISTS "telephony_compliance" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
    "brand_name" text,
    "brand_ein" text,
    "brand_entity_type" text DEFAULT 'PRIVATE_PROFIT' NOT NULL,
    "brand_vertical" text DEFAULT 'PROFESSIONAL' NOT NULL,
    "telnyx_brand_id" text,
    "brand_status" text DEFAULT 'unregistered' NOT NULL,
    "campaign_use_case" text DEFAULT 'MIXED' NOT NULL,
    "campaign_description" text,
    "sample_messages" jsonb DEFAULT '[]'::jsonb NOT NULL,
    "telnyx_campaign_id" text,
    "campaign_status" text DEFAULT 'unregistered' NOT NULL,
    "tcpa_quiet_hours_enabled" boolean DEFAULT true NOT NULL,
    "quiet_hours_start" text DEFAULT '21:00' NOT NULL,
    "quiet_hours_end" text DEFAULT '08:00' NOT NULL,
    "default_timezone" text DEFAULT 'America/New_York' NOT NULL,
    "enforce_on_sms" boolean DEFAULT true NOT NULL,
    "enforce_on_calls" boolean DEFAULT true NOT NULL,
    "override_notes" text,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "uniq_telephony_compliance_tenant" ON "telephony_compliance" ("tenant_id");

CREATE TABLE IF NOT EXISTS "ivr_routes" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
    "name" text NOT NULL,
    "phone_number" text,
    "greeting_text" text DEFAULT 'Thank you for calling. Please listen carefully to the following options.' NOT NULL,
    "greeting_audio_url" text,
    "timeout_seconds" integer DEFAULT 15 NOT NULL,
    "menu_options" jsonb DEFAULT '[]'::jsonb NOT NULL,
    "ring_group_members" jsonb DEFAULT '[]'::jsonb NOT NULL,
    "ring_strategy" text DEFAULT 'simultaneous' NOT NULL,
    "fallback_action" text DEFAULT 'voicemail' NOT NULL,
    "fallback_target" text,
    "business_hours_only" boolean DEFAULT false NOT NULL,
    "business_hours" jsonb DEFAULT '{}'::jsonb NOT NULL,
    "after_hours_action" text DEFAULT 'voicemail' NOT NULL,
    "after_hours_target" text,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_ivr_routes_tenant" ON "ivr_routes" ("tenant_id");

CREATE TABLE IF NOT EXISTS "voice_receptionist_configs" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
    "is_enabled" boolean DEFAULT false NOT NULL,
    "assistant_name" text DEFAULT 'Ava' NOT NULL,
    "greeting_text" text DEFAULT 'Hi! Thanks for calling. How can I help you today?' NOT NULL,
    "system_prompt" text,
    "stt_provider" text DEFAULT 'deepgram' NOT NULL,
    "stt_model" text DEFAULT 'nova-2' NOT NULL,
    "tts_provider" text DEFAULT 'telnyx' NOT NULL,
    "tts_voice" text DEFAULT 'female' NOT NULL,
    "llm_model" text DEFAULT 'deepseek/deepseek-v4' NOT NULL,
    "enabled_tools" jsonb DEFAULT '["search_kb","check_availability","book_appointment","create_task","transfer_human"]'::jsonb NOT NULL,
    "transfer_phone" text,
    "record_calls" boolean DEFAULT true NOT NULL,
    "transcribe_calls" boolean DEFAULT true NOT NULL,
    "sentiment_analysis_enabled" boolean DEFAULT true NOT NULL,
    "barge_in_enabled" boolean DEFAULT true NOT NULL,
    "max_call_duration_seconds" integer DEFAULT 600 NOT NULL,
    "fallback_to_voicemail" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "uniq_voice_receptionist_tenant" ON "voice_receptionist_configs" ("tenant_id");
