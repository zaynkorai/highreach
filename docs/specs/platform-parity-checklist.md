# Platform Parity Checklist

Grounded against the HighReach codebase (`src/lib/db/schema.ts`, `src/app/`, `src/lib/`, `docs/specs/`).

**Status legend:** `[x]` implemented · `[~]` partial / stubbed · `[ ]` not started  
**Priority:** `P0` core parity / broken stubs · `P1` revenue & daily ops · `P2` marketing & automation depth · `P3` agency / SaaS scale · `P4` expansion modules

---

## 1. CRM, Contacts & Tasks
- [x] Contacts CRUD, tags, notes, source (`contacts`, `src/app/dashboard/contacts/`)
- [x] Saved Smart Lists (`contact_views`) + bulk actions bar
- [x] CSV import with row validation (`ContactService.parseAndImportCsv`)
- [x] Contact activity timeline (`contact_activities`)
- [x] **P0** Dedicated `tasks` table + `/dashboard/tasks` page + Contact Sheet Tasks tab + workflow `create_task` writes to `tasks`
- [x] **P0** Per-channel DND flags on `contacts` (`dnd_sms`, `dnd_email`, `dnd_call`, `dnd_all`) enforced in Inbox/workflows + Telnyx STOP/START emits `contact.dnd_changed`
- [x] **P1** Custom fields (`custom_field_definitions`, `custom_field_values`) + `/dashboard/settings/custom-fields` + Contact & Opportunity modals
- [x] **P1** Contact deduplication detection & merge tool (`ContactService.findDuplicates`, `mergeContacts`, `DuplicatesModal`)
- [x] **P1** Contact export (CSV) with active Smart List filters (`/api/contacts/export`)
- [x] **P1** Birthday / date field (`date_of_birth`) + `contact.birthday` daily Inngest cron (`contact-birthday-dispatch`)
- [x] **P2** Companies / B2B business records linked to multiple contacts (`companies`, `/dashboard/pipelines/companies`)
- [x] **P2** Global quick-search (`Cmd+K`) across contacts, companies, deals, conversations, appointments, and tasks (`/api/search`, `GlobalSearch`)

## 2. Unified Inbox & Conversations
- [x] 3-pane inbox UI (`/dashboard/inbox`)
- [x] Telnyx SMS & MMS inbound webhook with Ed25519 verification + STOP/START handling (`/api/webhooks/telnyx`)
- [x] Resend outbound email + Svix webhook tracking (`sent`, `delivered`, `delayed`, `bounced`, `complained`, `opened`, `clicked`)
- [x] Internal team notes, starring, unread counts, mark read
- [ ] **P0** Real-time inbox updates via SSE/WebSocket (replace polling)
- [ ] **P0** Outbound MMS & email file attachments (R2/S3 upload)
- [ ] **P0** Canned replies / snippets CRUD table + `/` picker in composer
- [ ] **P1** Two-way inbound email (Resend inbound webhook or Gmail/Outlook OAuth thread sync)
- [ ] **P1** Conversation assignment, SLA filters, bulk close/read/assign
- [ ] **P1** Live web chat widget (embeddable `<script>` -> creates contact + conversation)
- [ ] **P2** Social messaging channels: Facebook Messenger, Instagram DM, Google Business Messages, WhatsApp

## 3. Telephony, Power Dialer & AI Voice
- [x] Telnyx phone number search & provisioning (`/api/integrations/telnyx/numbers`)
- [x] Missed-call webhook -> `missed-call-super-agent` SMS text-back
- [x] **P1** Outbound click-to-call (WebRTC browser softphone via Telnyx token API + Call Control fallback, `SoftphoneWidget`, Inbox & Contact Sheet click-to-call)
- [x] **P1** Call logs table (`calls`), recording storage (`call.recording.saved`), voicemail drops (`voicemail_drops`, `send_voicemail`)
- [x] **P1** Power dialer queue for contact Smart Lists (`dialer_queues`, `dialer_queue_items`, `/dashboard/calls` Power Dialer tab)
- [x] **P1** A2P 10DLC brand/campaign registration tracking & TCPA quiet-hours enforcement (`telephony_compliance`, `src/lib/telephony/tcpa.ts`)
- [x] **P2** IVR / call routing / ring groups & forwarding rules (`ivr_routes`, `src/lib/telephony/ivr.ts`, webhook DTMF handling)
- [x] **P2** AI Voice Receptionist per [ai-voice-receptionist.md](./ai-voice-receptionist.md) (Voice Gateway, Deepgram STT config, LLM tools, TTS, transcripts, summaries, sentiment, live oversight)

## 4. Calendars & Booking
- [x] Multi-calendar CRUD, duration, buffer, timezone (`calendars`)
- [x] Weekly availability windows + date overrides (`calendar_availability`, `calendar_overrides`)
- [x] Public booking widget (`/book/[slug]`)
- [x] Appointment statuses (`confirmed`, `cancelled`, `rescheduled`, `no_show`, `completed`)
- [x] Two-way Google Calendar & Microsoft Outlook sync (`external_accounts`, `external_calendar_events`)
- [ ] **P0** Automated appointment reminder / confirmation / no-show sequences (wired triggers + offset scheduler)
- [ ] **P1** Staff-assigned, round-robin, collective, and group-event calendars
- [ ] **P1** Auto-generated Zoom / Google Meet / Teams links on booking
- [ ] **P1** Embeddable calendar iframe / script snippet
- [ ] **P1** Collect deposit/payment on booking (depends on Stripe Connect)
- [ ] **P2** Service menu calendars (multi-service duration/pricing)

## 5. Pipelines & Opportunities
- [x] Multi-pipeline CRUD + configurable stages (`pipelines`, `pipeline_stages`)
- [x] Kanban drag-and-drop board with stage value rollups (`src/app/dashboard/pipelines/`)
- [x] Opportunity statuses (`open`, `won`, `lost`) + modal CRUD
- [ ] **P0** Add `abandoned` status, `assigned_to` owner, `expected_close_date`, and followers on `opportunities`
- [ ] **P1** Table/list view with filters (owner, source, tag, value range, date, status) + bulk move/delete
- [ ] **P1** Stale opportunity detection cron (`opportunity.stale` trigger)
- [ ] **P2** Pipeline forecasting, conversion rate by stage, and win/loss velocity analytics

## 6. Forms, Surveys & Lead Capture
- [x] Drag-and-drop builder (`@dnd-kit`), Zustand undo/redo (`src/app/dashboard/forms/`)
- [x] Conditional logic editor + theme settings
- [x] Public form renderer (`/f/[id]`), submissions table, CRM upsert, `form.submitted` trigger
- [ ] **P1** Spam protection (Cloudflare Turnstile) & rate limiting on `/f/[id]`
- [ ] **P1** UTM & source attribution capture saved to `contacts` / `form_submissions`
- [ ] **P1** File upload field backed by R2/S3 object storage
- [ ] **P1** Multi-step Surveys & scored Quizzes (`survey.submitted` trigger)
- [ ] **P2** Payment field inside forms (depends on Stripe Connect)
- [ ] **P2** Auto-resizing embed script & custom domain support

## 7. Automations & Workflows
- [x] Visual flow canvas (`@xyflow/react`), versioned snapshots (`workflow_versions`)
- [x] Durable Inngest interpreter (`processEvent`, `executeWorkflow`) with `Action`, `Wait` (duration), `If/Else`, execution history
- [x] 7 workflow recipes (`src/app/dashboard/automations/lib/workflow-types.ts`)
- [x] Live actions: `send_sms`, `send_email`, `add_tag`, `remove_tag`, `update_contact`, `create_opportunity`, `update_opportunity`, `move_pipeline_stage`, `internal_notification`, `create_task`, `webhook`
- [~] **P0** Emit & wire missing 15 triggers in `src/lib/inngest/types.ts` + `processEvent` (`contact.birthday`, `contact.dnd_changed`, `survey.submitted`, `appointment.cancelled`, `appointment.rescheduled`, `appointment.status_changed`, `appointment.no_show`, `opportunity.stale`, `payment.received`, `invoice.sent`, `invoice.overdue`, `call.completed`, `sms.received`, `email.opened`, `email.clicked`)
- [~] **P0** Implement no-op actions in `executeAction` (`add_to_workflow`, `remove_from_workflow`, `assign_user`, `go_to`, `send_slack`, `make_call`, `send_voicemail`)
- [~] **P1** Implement non-duration waits (`event_time`, `condition`, `contact_reply`, `trigger_link`, `email_event`)
- [ ] **P1** Workflow settings: re-entry toggle, stop-on-response, sending window / quiet hours, timezone
- [ ] **P1** Per-node execution trace & manual retry in run history UI
- [ ] **P1** Workflow folders, search, clone, and per-workflow enrollment stats
- [ ] **P1** AI decision/generation step node (runs LLM with `pgvector` context)

## 8. Reputation Management
- [x] Reviews table, Google reviews sync (`src/lib/integrations/reputation/google-reviews.ts`), dashboard UI, `reviewRequest` Inngest function
- [ ] **P0** Post replies live to Google Business Profile API (OAuth scope + mutation endpoint)
- [ ] **P1** AI-drafted reply approval queue (`review_guardian` agent)
- [ ] **P1** Negative-review routing / private feedback form before public redirect
- [ ] **P1** Automated multi-step review request follow-up drips
- [ ] **P2** Facebook Page reviews sync & reply
- [ ] **P2** Embeddable review widget & printable QR code generator

## 9. AI Employees & Knowledge Base
- [x] `pgvector` HNSW Knowledge Base (`tenant_knowledge_sources`, `knowledge_chunks`), chunking, Hybrid RRF retrieval, Semantic Test Bench (`/dashboard/knowledge`)
- [x] 3-pillar context assembler (`assembleAgentContext`)
- [x] Autonomy policy (`agent_configs`: `draft_only` / `auto_pilot`, confidence threshold) + audit table (`agent_runs`)
- [x] `missed-call-super-agent` running on OpenRouter (`deepseek/deepseek-v4`) / OpenAI fallback
- [ ] **P0** Wire `inbound_sms` / Conversation AI agent to `message.received` webhook
- [ ] **P0** Agent Settings & Runs Review UI (edit `agent_configs`, inspect `agent_runs`, 1-click approve/edit/reject drafts in Inbox)
- [ ] **P1** Typed Tool Registry (Vercel AI SDK tools: search KB, check slots, book appointment, update contact/tag/deal, escalate)
- [ ] **P1** `booking_concierge` & `review_guardian` durable agents
- [ ] **P1** URL/sitemap crawler + PDF/DOCX/TXT upload ingestion into Knowledge Base
- [ ] **P2** Web chat AI bot widget & Content AI (email/SMS/social drafting)

## 10. Payments, Invoicing & E-Signatures
Full blueprint: [payments-invoicing-signatures.md](./payments-invoicing-signatures.md)
- [ ] **P1** Stripe Connect Express onboarding per tenant (`payment_accounts`)
- [ ] **P1** Products, services & coupons catalog
- [ ] **P1** One-time & recurring invoices (line items, tax, PDF generation via `@react-pdf/renderer`, R2 storage)
- [ ] **P1** Text-to-Pay magic links from Unified Inbox (Apple Pay / Google Pay / card / ACH)
- [ ] **P1** Stripe payment webhooks -> `payment.received`, `invoice.sent`, `invoice.overdue` triggers + pipeline auto-progression
- [ ] **P2** Interactive estimates/proposals with optional add-ons
- [ ] **P2** Native ESIGN/UETA e-signatures with vector pad, audit certificate PDF & reminders

## 11. Marketing (Email, SMS Campaigns & Social Studio)
Social blueprint: [social-studio.md](./social-studio.md)
- [ ] **P1** Email template library + visual drag-and-drop builder (MJML / block editor)
- [ ] **P1** Email broadcast & scheduled campaigns targeting Smart Lists + unsubscribe/suppression list
- [ ] **P1** Domain authentication UI (SPF/DKIM/DMARC status via Resend domains API)
- [ ] **P1** Bulk SMS broadcast & drip campaigns with rate limiting + quiet hours
- [ ] **P2** Trigger Links (tracked short URLs emitting `trigger_link.clicked`)
- [ ] **P2** Social Studio: OAuth publishing across X, LinkedIn, FB, IG, Threads, YouTube, TikTok/Twitch/Kick/Skool/Whop, content calendar, evergreen recycling, comment-to-lead DM ingestion, client magic connect links
- [ ] **P3** Affiliate Manager (referral links, commission tiers, payout tracking)

## 12. SaaS Billing, Agency & Multi-Account
- [~] **P0** Replace mocked `/dashboard/settings/billing` (`SAMPLE_INVOICES` + toast stubs) with live Stripe Billing checkout, Customer Portal, and webhook sync
- [ ] **P0** Enforce plan quotas using `usage_logs` (seats, contacts, SMS, email, AI tokens/runs)
- [ ] **P0** Audit Log viewer UI (`/dashboard/settings/audit`, table `audit_logs` already exists)
- [ ] **P2** Agency parent -> sub-account hierarchy & workspace switcher
- [ ] **P2** Snapshots (export/import pipelines, workflows, forms, calendars, templates, KB as JSON package)
- [ ] **P3** White-label branding (custom app domain, logo, colors, custom email sender domain)
- [ ] **P3** SaaS rebilling / usage markup per sub-account

## 13. Reporting & Analytics
- [~] Basic KPI overview (`/dashboard`)
- [x] **P1** Call reporting (inbound/outbound/missed, answer rate, duration, recordings) in `/dashboard/calls`
- [ ] **P1** Appointment reporting (booked, confirmed, show rate, no-show, cancelled)
- [ ] **P1** Pipeline conversion, deal velocity & rep leaderboard
- [ ] **P1** Email/SMS deliverability & campaign analytics (open/click/bounce/opt-out)
- [ ] **P2** Multi-touch attribution report (UTM/source -> lead -> deal -> revenue)
- [ ] **P2** Google Ads & Meta Ads reporting (spend, CPL, ROAS)
- [ ] **P3** Custom report builder + scheduled email/PDF exports

## 14. Sites, Funnels & Memberships
- [ ] **P3** Multi-page funnel builder (drag-and-drop sections, order bumps, upsells/downsells, A/B testing)
- [ ] **P3** Custom domain binding + automated SSL
- [ ] **P3** Website builder & blog CMS with SEO/OG metadata
- [ ] **P3** Courses / memberships / gated communities portal (modules, video lessons, student progress)

## 15. Public API, Webhooks & Security Hardening
- [x] Better Auth + Organization plugin + 29-permission RBAC (`owner`, `admin`, `member`)
- [x] OAuth state CSRF protection (`src/lib/integrations/oauth-state.ts`) & token encryption (`src/lib/crypto.ts`)
- [ ] **P1** Rate limiting on auth, `/f/[id]`, `/book/[slug]`, and public APIs
- [ ] **P1** GDPR/CCPA data export & right-to-erasure workflow
- [ ] **P2** Tenant API keys + public REST API v1 + OpenAPI spec
- [ ] **P2** Outbound webhook subscriptions UI (event selector, secret signing, delivery logs)
- [ ] **P2** Slack, Meta Lead Ads, Google Ads, Zapier/Make, and Shopify/WooCommerce connectors
- [ ] **P3** Web push notifications (service worker already registered) / mobile companion app

---

## Suggested Execution Order (P0 First)
1. **Workflow engine closure**: emit missing triggers in `src/lib/inngest/types.ts` + `processEvent` and implement no-op actions (`add_to_workflow`, `remove_from_workflow`, `assign_user`, `go_to`, `send_slack`).
2. **Real Tasks & DND**: add `tasks` table + `/dashboard/tasks` UI; add per-channel DND columns to `contacts`.
3. **Live Billing & Quotas**: replace mocked billing client with Stripe Billing + Customer Portal + webhook sync + `usage_logs` enforcement; add `/dashboard/settings/audit`.
4. **AI Agent Loop Closure**: wire `message.received` to Conversation AI agent, add `agent_configs` settings UI + `agent_runs` approval queue in Inbox.
5. **Inbox Real-Time & Productivity**: SSE/WebSocket updates, canned snippets DB + `/` picker, outbound MMS/attachments.
6. **Appointment Reminders + Reputation Reply**: automated booking reminder/no-show scheduler + live Google Business Profile reply posting.
7. **P1 Revenue**: Stripe Connect + Text-to-Pay invoicing ([payments-invoicing-signatures.md](./payments-invoicing-signatures.md)), email/SMS campaigns, tool-calling registry.
