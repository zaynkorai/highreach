import {
    db,
    calls,
    contacts,
    contactViews,
    contactActivities,
    dialerQueues,
    dialerQueueItems,
    ivrRoutes,
    telephonyCompliance,
    tenants,
    usageLogs,
    voicemailDrops,
    voiceReceptionistConfigs,
} from "@/lib/db";
import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { isChannelBlocked } from "@/lib/crm/contact-utils";
import { DEFAULT_QUIET_HOURS, evaluateOutboundCompliance, type QuietHoursConfig } from "@/lib/telephony/tcpa";
import { initiateOutboundCall, fetch10DlcBrandStatus, submit10DlcBrand } from "@/lib/telephony/telnyx-voice";
import { ContactService } from "@/lib/services/contact.service";
import {
    dialerItemUpdateSchema,
    dialerQueueSchema,
    ivrRouteSchema,
    outboundCallSchema,
    telephonyComplianceSchema,
    updateCallSchema,
    voicemailDropSchema,
    voiceReceptionistConfigSchema,
} from "@/lib/validations/telephony";
import type {
    CallDirection,
    CallHandler,
    CallLogItem,
    CallSentiment,
    CallStats,
    CallStatus,
    DialerItemStatus,
    DialerQueueContactItem,
    DialerQueueStatus,
    DialerQueueSummary,
    IvrMenuOption,
    IvrRouteItem,
    RingGroupMember,
    RingStrategy,
    TelephonyComplianceData,
    TranscriptSegment,
    VoicemailDropItem,
    VoiceReceptionistConfigData,
    VoiceToolId,
} from "@/types/telephony";
import type { GetContactsOptions } from "@/types/contact";

function mapCallRow(
    c: typeof calls.$inferSelect,
    contactFirstName?: string | null,
    contactLastName?: string | null
): CallLogItem {
    const contactName = contactFirstName
        ? `${contactFirstName}${contactLastName ? ` ${contactLastName}` : ""}`
        : null;
    return {
        id: c.id,
        tenant_id: c.tenantId,
        contact_id: c.contactId,
        contact_name: contactName,
        user_id: c.userId,
        direction: (c.direction || "outbound") as CallDirection,
        from_number: c.fromNumber,
        to_number: c.toNumber,
        status: (c.status || "initiated") as CallStatus,
        duration_seconds: c.durationSeconds ?? 0,
        hangup_cause: c.hangupCause,
        call_control_id: c.callControlId,
        call_leg_id: c.callLegId,
        call_session_id: c.callSessionId,
        recording_id: c.recordingId,
        recording_url: c.recordingUrl,
        recording_duration_seconds: c.recordingDurationSeconds,
        voicemail_drop_id: c.voicemailDropId,
        disposition: c.disposition,
        notes: c.notes,
        handled_by: (c.handledBy || "human") as CallHandler,
        transcript: c.transcript,
        transcript_segments: Array.isArray(c.transcriptSegments)
            ? (c.transcriptSegments as TranscriptSegment[])
            : [],
        ai_summary: c.aiSummary,
        ai_sentiment: (c.aiSentiment || null) as CallSentiment | null,
        ai_metadata: (c.aiMetadata || {}) as Record<string, unknown>,
        started_at: c.startedAt.toISOString(),
        answered_at: c.answeredAt ? c.answeredAt.toISOString() : null,
        ended_at: c.endedAt ? c.endedAt.toISOString() : null,
        created_at: c.createdAt.toISOString(),
        updated_at: c.updatedAt.toISOString(),
    };
}

function mapVoicemailRow(v: typeof voicemailDrops.$inferSelect): VoicemailDropItem {
    return {
        id: v.id,
        tenant_id: v.tenantId,
        name: v.name,
        audio_url: v.audioUrl,
        script_text: v.scriptText,
        voice: v.voice,
        duration_seconds: v.durationSeconds,
        created_by: v.createdBy,
        created_at: v.createdAt.toISOString(),
        updated_at: v.updatedAt.toISOString(),
    };
}

function mapIvrRow(r: typeof ivrRoutes.$inferSelect): IvrRouteItem {
    return {
        id: r.id,
        tenant_id: r.tenantId,
        name: r.name,
        phone_number: r.phoneNumber,
        greeting_text: r.greetingText,
        greeting_audio_url: r.greetingAudioUrl,
        timeout_seconds: r.timeoutSeconds,
        menu_options: Array.isArray(r.menuOptions) ? (r.menuOptions as IvrMenuOption[]) : [],
        ring_group_members: Array.isArray(r.ringGroupMembers) ? (r.ringGroupMembers as RingGroupMember[]) : [],
        ring_strategy: (r.ringStrategy || "simultaneous") as RingStrategy,
        fallback_action: (r.fallbackAction || "voicemail") as IvrRouteItem["fallback_action"],
        fallback_target: r.fallbackTarget,
        business_hours_only: r.businessHoursOnly,
        business_hours: (r.businessHours || {}) as IvrRouteItem["business_hours"],
        after_hours_action: (r.afterHoursAction || "voicemail") as IvrRouteItem["after_hours_action"],
        after_hours_target: r.afterHoursTarget,
        is_active: r.isActive,
        created_at: r.createdAt.toISOString(),
        updated_at: r.updatedAt.toISOString(),
    };
}

export function defaultCompliance(tenantId: string): TelephonyComplianceData {
    return {
        tenant_id: tenantId,
        brand_name: null,
        brand_ein: null,
        brand_entity_type: "PRIVATE_PROFIT",
        brand_vertical: "PROFESSIONAL",
        telnyx_brand_id: null,
        brand_status: "unregistered",
        campaign_use_case: "MIXED",
        campaign_description: null,
        sample_messages: [],
        telnyx_campaign_id: null,
        campaign_status: "unregistered",
        tcpa_quiet_hours_enabled: DEFAULT_QUIET_HOURS.tcpaQuietHoursEnabled,
        quiet_hours_start: DEFAULT_QUIET_HOURS.quietHoursStart,
        quiet_hours_end: DEFAULT_QUIET_HOURS.quietHoursEnd,
        default_timezone: DEFAULT_QUIET_HOURS.defaultTimezone,
        enforce_on_sms: DEFAULT_QUIET_HOURS.enforceOnSms,
        enforce_on_calls: DEFAULT_QUIET_HOURS.enforceOnCalls,
        override_notes: null,
    };
}

export function defaultVoiceConfig(tenantId: string): VoiceReceptionistConfigData {
    return {
        tenant_id: tenantId,
        is_enabled: false,
        assistant_name: "Ava",
        greeting_text: "Hi! Thanks for calling. How can I help you today?",
        system_prompt: null,
        stt_provider: "deepgram",
        stt_model: "nova-2",
        tts_provider: "telnyx",
        tts_voice: "female",
        llm_model: "deepseek/deepseek-v4",
        enabled_tools: ["search_kb", "check_availability", "book_appointment", "create_task", "transfer_human"],
        transfer_phone: null,
        record_calls: true,
        transcribe_calls: true,
        sentiment_analysis_enabled: true,
        barge_in_enabled: true,
        max_call_duration_seconds: 600,
        fallback_to_voicemail: true,
    };
}

export class TelephonyService {
    // ── Calls & Reporting ─────────────────────────────────────
    static async getCalls(
        tenantId: string,
        options?: {
            direction?: string;
            status?: string;
            handledBy?: string;
            contactId?: string;
            search?: string;
            limit?: number;
        }
    ): Promise<CallLogItem[]> {
        const conditions = [eq(calls.tenantId, tenantId)];

        if (options?.direction && options.direction !== "all") {
            conditions.push(eq(calls.direction, options.direction));
        }
        if (options?.status && options.status !== "all") {
            conditions.push(eq(calls.status, options.status));
        }
        if (options?.handledBy && options.handledBy !== "all") {
            conditions.push(eq(calls.handledBy, options.handledBy));
        }
        if (options?.contactId) {
            conditions.push(eq(calls.contactId, options.contactId));
        }
        if (options?.search && options.search.trim()) {
            const pattern = `%${options.search.trim()}%`;
            const searchCond = or(
                ilike(calls.fromNumber, pattern),
                ilike(calls.toNumber, pattern),
                ilike(calls.notes, pattern),
                ilike(calls.aiSummary, pattern),
                ilike(contacts.firstName, pattern),
                ilike(contacts.lastName, pattern)
            );
            if (searchCond) conditions.push(searchCond);
        }

        const rows = await db
            .select({
                call: calls,
                contactFirstName: contacts.firstName,
                contactLastName: contacts.lastName,
            })
            .from(calls)
            .leftJoin(contacts, eq(calls.contactId, contacts.id))
            .where(and(...conditions))
            .orderBy(desc(calls.startedAt))
            .limit(Math.min(200, Math.max(1, options?.limit ?? 100)));

        return rows.map((r) => mapCallRow(r.call, r.contactFirstName, r.contactLastName));
    }

    static async getCallStats(tenantId: string): Promise<CallStats> {
        const rows = await db
            .select({
                direction: calls.direction,
                status: calls.status,
                durationSeconds: calls.durationSeconds,
                handledBy: calls.handledBy,
                recordingUrl: calls.recordingUrl,
            })
            .from(calls)
            .where(eq(calls.tenantId, tenantId))
            .orderBy(desc(calls.startedAt))
            .limit(2000);

        const total = rows.length;
        let inbound = 0;
        let outbound = 0;
        let answered = 0;
        let missed = 0;
        let voicemail = 0;
        let aiHandled = 0;
        let totalDurationSeconds = 0;
        let withRecordings = 0;

        for (const r of rows) {
            if (r.direction === "inbound") inbound++;
            else outbound++;
            if (r.status === "answered" || r.status === "completed") answered++;
            if (r.status === "missed" || r.status === "no_answer") missed++;
            if (r.status === "voicemail") voicemail++;
            if (r.handledBy === "ai") aiHandled++;
            totalDurationSeconds += r.durationSeconds ?? 0;
            if (r.recordingUrl) withRecordings++;
        }

        const avgDurationSeconds = answered > 0 ? Math.round(totalDurationSeconds / answered) : 0;
        const answerRate = total > 0 ? Math.round((answered / total) * 100) : 0;

        return {
            total,
            inbound,
            outbound,
            answered,
            missed,
            voicemail,
            aiHandled,
            answerRate,
            avgDurationSeconds,
            totalDurationSeconds,
            withRecordings,
        };
    }

    static async getActiveAiCalls(tenantId: string): Promise<CallLogItem[]> {
        const rows = await db
            .select({
                call: calls,
                contactFirstName: contacts.firstName,
                contactLastName: contacts.lastName,
            })
            .from(calls)
            .leftJoin(contacts, eq(calls.contactId, contacts.id))
            .where(
                and(
                    eq(calls.tenantId, tenantId),
                    eq(calls.handledBy, "ai"),
                    inArray(calls.status, ["initiated", "ringing", "answered"])
                )
            )
            .orderBy(desc(calls.startedAt))
            .limit(25);

        return rows.map((r) => mapCallRow(r.call, r.contactFirstName, r.contactLastName));
    }

    static async startOutboundCall(params: {
        tenantId: string;
        userId?: string | null;
        input: unknown;
    }): Promise<{ call: CallLogItem; simulated: boolean }> {
        const parsed = outboundCallSchema.safeParse(params.input);
        if (!parsed.success) {
            throw new Error(parsed.error.issues[0]?.message || "Invalid outbound call request");
        }
        const d = parsed.data;
        const contactId = d.contactId || null;
        const voicemailDropId = d.voicemailDropId || null;

        // Check contact DND
        if (contactId) {
            const [contact] = await db
                .select({
                    id: contacts.id,
                    tags: contacts.tags,
                    dndSms: contacts.dndSms,
                    dndEmail: contacts.dndEmail,
                    dndCall: contacts.dndCall,
                    dndAll: contacts.dndAll,
                })
                .from(contacts)
                .where(and(eq(contacts.id, contactId), eq(contacts.tenantId, params.tenantId)))
                .limit(1);

            if (!contact) {
                throw new Error("Contact not found or access denied");
            }
            if (isChannelBlocked(contact, "call")) {
                throw new Error("Cannot call contact: Call/All DND is enabled");
            }
        }

        // Check TCPA quiet hours
        const quietConfig = await this.getQuietHoursConfig(params.tenantId);
        const complianceCheck = evaluateOutboundCompliance({
            channel: "call",
            config: quietConfig,
            overrideQuietHours: d.overrideQuietHours,
        });
        if (!complianceCheck.allowed) {
            throw new Error(complianceCheck.reason || "Blocked by TCPA quiet hours");
        }

        const [tenant] = await db
            .select({ phoneNumber: tenants.phoneNumber })
            .from(tenants)
            .where(eq(tenants.id, params.tenantId))
            .limit(1);

        const fromNumber = tenant?.phoneNumber || "+15550000000";

        const dialResult = await initiateOutboundCall({
            from: fromNumber,
            to: d.toNumber,
            record: d.record,
            amd: d.amd,
            clientState: {
                tenant_id: params.tenantId,
                contact_id: contactId,
                voicemail_drop_id: voicemailDropId,
                direction: "outbound",
            },
        });

        const [inserted] = await db
            .insert(calls)
            .values({
                tenantId: params.tenantId,
                contactId,
                userId: params.userId || null,
                direction: "outbound",
                fromNumber,
                toNumber: d.toNumber,
                status: dialResult.simulated ? "initiated" : "ringing",
                callControlId: dialResult.callControlId || null,
                callLegId: dialResult.callLegId || null,
                callSessionId: dialResult.callSessionId || null,
                recordingId: dialResult.recordingId || null,
                voicemailDropId,
                handledBy: "human",
                aiMetadata: dialResult.simulated ? { simulated: true } : {},
            })
            .returning();

        if (contactId) {
            await db.insert(contactActivities).values({
                contactId,
                tenantId: params.tenantId,
                type: "call_log",
                content: `Outbound call initiated to ${d.toNumber}${dialResult.simulated ? " (simulated)" : ""}`,
                metadata: { call_id: inserted.id, simulated: dialResult.simulated },
                createdBy: params.userId || null,
            });
        }

        await db.insert(usageLogs).values({
            tenantId: params.tenantId,
            resourceType: "call",
            quantity: 1,
            metadata: { call_id: inserted.id, direction: "outbound", simulated: dialResult.simulated },
        });

        return {
            call: mapCallRow(inserted),
            simulated: dialResult.simulated,
        };
    }

    static async updateCall(tenantId: string, callId: string, input: unknown): Promise<CallLogItem> {
        const parsed = updateCallSchema.safeParse(input);
        if (!parsed.success) {
            throw new Error(parsed.error.issues[0]?.message || "Invalid call update");
        }
        const d = parsed.data;
        const [updated] = await db
            .update(calls)
            .set({
                ...(d.disposition !== undefined ? { disposition: d.disposition } : {}),
                ...(d.notes !== undefined ? { notes: d.notes } : {}),
                ...(d.status !== undefined ? { status: d.status } : {}),
                updatedAt: new Date(),
            })
            .where(and(eq(calls.id, callId), eq(calls.tenantId, tenantId)))
            .returning();

        if (!updated) throw new Error("Call not found or access denied");
        return mapCallRow(updated);
    }

    static async appendTranscriptSegment(
        callId: string,
        tenantId: string,
        segment: TranscriptSegment
    ): Promise<void> {
        const [existing] = await db
            .select({ transcriptSegments: calls.transcriptSegments })
            .from(calls)
            .where(and(eq(calls.id, callId), eq(calls.tenantId, tenantId)))
            .limit(1);
        if (!existing) return;

        const segments = Array.isArray(existing.transcriptSegments)
            ? [...(existing.transcriptSegments as TranscriptSegment[]), segment]
            : [segment];
        const transcript = segments.map((s) => `${s.speaker.toUpperCase()}: ${s.text}`).join("\n");

        await db
            .update(calls)
            .set({
                transcriptSegments: segments,
                transcript,
                updatedAt: new Date(),
            })
            .where(and(eq(calls.id, callId), eq(calls.tenantId, tenantId)));
    }

    // ── Voicemail Drops ───────────────────────────────────────
    static async getVoicemailDrops(tenantId: string): Promise<VoicemailDropItem[]> {
        const rows = await db
            .select()
            .from(voicemailDrops)
            .where(eq(voicemailDrops.tenantId, tenantId))
            .orderBy(desc(voicemailDrops.createdAt));
        return rows.map(mapVoicemailRow);
    }

    static async createVoicemailDrop(
        tenantId: string,
        userId: string,
        input: unknown
    ): Promise<VoicemailDropItem> {
        const parsed = voicemailDropSchema.safeParse(input);
        if (!parsed.success) {
            throw new Error(parsed.error.issues[0]?.message || "Invalid voicemail drop");
        }
        const d = parsed.data;
        const [inserted] = await db
            .insert(voicemailDrops)
            .values({
                tenantId,
                name: d.name,
                audioUrl: d.audioUrl || null,
                scriptText: d.scriptText || null,
                voice: d.voice,
                durationSeconds: d.durationSeconds,
                createdBy: userId,
            })
            .returning();
        return mapVoicemailRow(inserted);
    }

    static async deleteVoicemailDrop(tenantId: string, id: string): Promise<void> {
        const [deleted] = await db
            .delete(voicemailDrops)
            .where(and(eq(voicemailDrops.id, id), eq(voicemailDrops.tenantId, tenantId)))
            .returning({ id: voicemailDrops.id });
        if (!deleted) throw new Error("Voicemail drop not found");
    }

    // ── Power Dialer Queues ───────────────────────────────────
    static async getDialerQueues(tenantId: string): Promise<DialerQueueSummary[]> {
        const rows = await db
            .select()
            .from(dialerQueues)
            .where(eq(dialerQueues.tenantId, tenantId))
            .orderBy(desc(dialerQueues.createdAt));

        return rows.map((q) => ({
            id: q.id,
            tenant_id: q.tenantId,
            name: q.name,
            contact_view_id: q.contactViewId,
            filters: (q.filters || {}) as Record<string, unknown>,
            voicemail_drop_id: q.voicemailDropId,
            status: (q.status || "idle") as DialerQueueStatus,
            total_items: q.totalItems,
            completed_items: q.completedItems,
            created_at: q.createdAt.toISOString(),
            updated_at: q.updatedAt.toISOString(),
        }));
    }

    static async getDialerQueueItems(
        tenantId: string,
        queueId: string
    ): Promise<DialerQueueContactItem[]> {
        const rows = await db
            .select({
                item: dialerQueueItems,
                contact: contacts,
            })
            .from(dialerQueueItems)
            .innerJoin(contacts, eq(dialerQueueItems.contactId, contacts.id))
            .where(
                and(
                    eq(dialerQueueItems.queueId, queueId),
                    eq(dialerQueueItems.tenantId, tenantId)
                )
            )
            .orderBy(asc(dialerQueueItems.position));

        return rows.map(({ item, contact }) => ({
            id: item.id,
            queue_id: item.queueId,
            contact_id: item.contactId,
            position: item.position,
            status: (item.status || "pending") as DialerItemStatus,
            call_id: item.callId,
            disposition: item.disposition,
            notes: item.notes,
            attempted_at: item.attemptedAt ? item.attemptedAt.toISOString() : null,
            completed_at: item.completedAt ? item.completedAt.toISOString() : null,
            contact: {
                id: contact.id,
                first_name: contact.firstName,
                last_name: contact.lastName,
                phone: contact.phone,
                email: contact.email,
                tags: contact.tags || [],
                dnd_call: contact.dndCall,
                dnd_all: contact.dndAll,
            },
        }));
    }

    static async createDialerQueue(
        tenantId: string,
        userId: string,
        input: unknown
    ): Promise<DialerQueueSummary> {
        const parsed = dialerQueueSchema.safeParse(input);
        if (!parsed.success) {
            throw new Error(parsed.error.issues[0]?.message || "Invalid dialer queue");
        }
        const d = parsed.data;
        let filters: Record<string, unknown> = {};

        if (d.contactViewId) {
            const [view] = await db
                .select()
                .from(contactViews)
                .where(and(eq(contactViews.id, d.contactViewId), eq(contactViews.tenantId, tenantId)))
                .limit(1);
            if (!view) throw new Error("Smart List not found");
            filters = (view.filters || {}) as Record<string, unknown>;
        }

        const matched = await ContactService.getContactsForExport(tenantId, {
            search: typeof filters.search === "string" ? filters.search : undefined,
            tag: typeof filters.tag === "string" ? filters.tag : undefined,
            source: typeof filters.source === "string" ? filters.source : undefined,
            companyId: typeof filters.companyId === "string" ? filters.companyId : undefined,
            dnd: typeof filters.dnd === "string" ? (filters.dnd as GetContactsOptions["dnd"]) : undefined,
        });

        const callable = matched
            .filter((c) => Boolean(c.phone))
            .filter((c) => (d.skipDndContacts ? !c.dnd_call && !c.dnd_all : true))
            .slice(0, d.limit);

        if (callable.length === 0) {
            throw new Error("No callable contacts (with phone numbers and call DND off) match this list");
        }

        const [queue] = await db
            .insert(dialerQueues)
            .values({
                tenantId,
                name: d.name,
                contactViewId: d.contactViewId || null,
                filters,
                voicemailDropId: d.voicemailDropId || null,
                status: "idle",
                totalItems: callable.length,
                completedItems: 0,
                createdBy: userId,
            })
            .returning();

        await db.insert(dialerQueueItems).values(
            callable.map((c, idx) => ({
                queueId: queue.id,
                tenantId,
                contactId: c.id,
                position: idx,
                status: "pending",
            }))
        );

        return {
            id: queue.id,
            tenant_id: queue.tenantId,
            name: queue.name,
            contact_view_id: queue.contactViewId,
            filters: (queue.filters || {}) as Record<string, unknown>,
            voicemail_drop_id: queue.voicemailDropId,
            status: queue.status as DialerQueueStatus,
            total_items: queue.totalItems,
            completed_items: queue.completedItems,
            created_at: queue.createdAt.toISOString(),
            updated_at: queue.updatedAt.toISOString(),
        };
    }

    static async updateDialerQueueStatus(
        tenantId: string,
        queueId: string,
        status: DialerQueueStatus
    ): Promise<void> {
        const [updated] = await db
            .update(dialerQueues)
            .set({ status, updatedAt: new Date() })
            .where(and(eq(dialerQueues.id, queueId), eq(dialerQueues.tenantId, tenantId)))
            .returning({ id: dialerQueues.id });
        if (!updated) throw new Error("Dialer queue not found");
    }

    static async updateDialerQueueItem(
        tenantId: string,
        itemId: string,
        input: unknown
    ): Promise<void> {
        const parsed = dialerItemUpdateSchema.safeParse(input);
        if (!parsed.success) {
            throw new Error(parsed.error.issues[0]?.message || "Invalid queue item update");
        }
        const d = parsed.data;
        const isTerminal = d.status === "completed" || d.status === "skipped" || d.status === "failed";

        const [updated] = await db
            .update(dialerQueueItems)
            .set({
                status: d.status,
                ...(d.callId !== undefined ? { callId: d.callId } : {}),
                ...(d.disposition !== undefined ? { disposition: d.disposition } : {}),
                ...(d.notes !== undefined ? { notes: d.notes } : {}),
                ...(d.status === "dialing" ? { attemptedAt: new Date() } : {}),
                ...(isTerminal ? { completedAt: new Date() } : {}),
            })
            .where(and(eq(dialerQueueItems.id, itemId), eq(dialerQueueItems.tenantId, tenantId)))
            .returning({ queueId: dialerQueueItems.queueId });

        if (!updated) throw new Error("Queue item not found");

        const [counts] = await db
            .select({
                completed: sql<number>`count(*) filter (where ${dialerQueueItems.status} in ('completed', 'skipped', 'failed'))::int`,
                total: sql<number>`count(*)::int`,
            })
            .from(dialerQueueItems)
            .where(eq(dialerQueueItems.queueId, updated.queueId));

        const completedCount = counts?.completed ?? 0;
        const totalCount = counts?.total ?? 0;

        await db
            .update(dialerQueues)
            .set({
                completedItems: completedCount,
                totalItems: totalCount,
                ...(completedCount >= totalCount && totalCount > 0 ? { status: "completed" } : {}),
                updatedAt: new Date(),
            })
            .where(and(eq(dialerQueues.id, updated.queueId), eq(dialerQueues.tenantId, tenantId)));
    }

    static async deleteDialerQueue(tenantId: string, queueId: string): Promise<void> {
        await db
            .delete(dialerQueues)
            .where(and(eq(dialerQueues.id, queueId), eq(dialerQueues.tenantId, tenantId)));
    }

    // ── A2P 10DLC & TCPA Compliance ───────────────────────────
    static async getCompliance(tenantId: string): Promise<TelephonyComplianceData> {
        const [row] = await db
            .select()
            .from(telephonyCompliance)
            .where(eq(telephonyCompliance.tenantId, tenantId))
            .limit(1);

        if (!row) return defaultCompliance(tenantId);

        return {
            id: row.id,
            tenant_id: row.tenantId,
            brand_name: row.brandName,
            brand_ein: row.brandEin,
            brand_entity_type: row.brandEntityType,
            brand_vertical: row.brandVertical,
            telnyx_brand_id: row.telnyxBrandId,
            brand_status: (row.brandStatus || "unregistered") as TelephonyComplianceData["brand_status"],
            campaign_use_case: row.campaignUseCase,
            campaign_description: row.campaignDescription,
            sample_messages: Array.isArray(row.sampleMessages) ? (row.sampleMessages as string[]) : [],
            telnyx_campaign_id: row.telnyxCampaignId,
            campaign_status: (row.campaignStatus || "unregistered") as TelephonyComplianceData["campaign_status"],
            tcpa_quiet_hours_enabled: row.tcpaQuietHoursEnabled,
            quiet_hours_start: row.quietHoursStart,
            quiet_hours_end: row.quietHoursEnd,
            default_timezone: row.defaultTimezone,
            enforce_on_sms: row.enforceOnSms,
            enforce_on_calls: row.enforceOnCalls,
            override_notes: row.overrideNotes,
        };
    }

    static async getQuietHoursConfig(tenantId: string): Promise<QuietHoursConfig> {
        try {
            const compliance = await this.getCompliance(tenantId);
            return {
                tcpaQuietHoursEnabled: compliance.tcpa_quiet_hours_enabled,
                quietHoursStart: compliance.quiet_hours_start,
                quietHoursEnd: compliance.quiet_hours_end,
                defaultTimezone: compliance.default_timezone,
                enforceOnSms: compliance.enforce_on_sms,
                enforceOnCalls: compliance.enforce_on_calls,
            };
        } catch {
            return { ...DEFAULT_QUIET_HOURS, tcpaQuietHoursEnabled: false };
        }
    }

    static async saveCompliance(tenantId: string, input: unknown): Promise<TelephonyComplianceData> {
        const parsed = telephonyComplianceSchema.safeParse(input);
        if (!parsed.success) {
            throw new Error(parsed.error.issues[0]?.message || "Invalid compliance settings");
        }
        const d = parsed.data;
        const values = {
            tenantId,
            brandName: d.brandName || null,
            brandEin: d.brandEin || null,
            brandEntityType: d.brandEntityType,
            brandVertical: d.brandVertical,
            brandStatus: d.brandStatus,
            campaignUseCase: d.campaignUseCase,
            campaignDescription: d.campaignDescription || null,
            sampleMessages: d.sampleMessages,
            campaignStatus: d.campaignStatus,
            tcpaQuietHoursEnabled: d.tcpaQuietHoursEnabled,
            quietHoursStart: d.quietHoursStart,
            quietHoursEnd: d.quietHoursEnd,
            defaultTimezone: d.defaultTimezone,
            enforceOnSms: d.enforceOnSms,
            enforceOnCalls: d.enforceOnCalls,
            overrideNotes: d.overrideNotes || null,
            updatedAt: new Date(),
        };

        await db
            .insert(telephonyCompliance)
            .values(values)
            .onConflictDoUpdate({
                target: telephonyCompliance.tenantId,
                set: values,
            });

        return await this.getCompliance(tenantId);
    }

    static async submitBrandToTelnyx(tenantId: string): Promise<{
        compliance: TelephonyComplianceData;
        simulated: boolean;
    }> {
        const current = await this.getCompliance(tenantId);
        if (!current.brand_name || !current.brand_ein) {
            throw new Error("Brand Name and EIN are required before registering a 10DLC brand");
        }

        const [tenant] = await db
            .select({ name: tenants.name, phoneNumber: tenants.phoneNumber })
            .from(tenants)
            .where(eq(tenants.id, tenantId))
            .limit(1);

        const result = await submit10DlcBrand({
            displayName: current.brand_name,
            companyName: tenant?.name || current.brand_name,
            ein: current.brand_ein,
            entityType: current.brand_entity_type,
            vertical: current.brand_vertical,
            phone: tenant?.phoneNumber || undefined,
        });

        await db
            .insert(telephonyCompliance)
            .values({
                tenantId,
                telnyxBrandId: result.brandId || null,
                brandStatus: result.status,
                updatedAt: new Date(),
            })
            .onConflictDoUpdate({
                target: telephonyCompliance.tenantId,
                set: {
                    ...(result.brandId ? { telnyxBrandId: result.brandId } : {}),
                    brandStatus: result.status,
                    updatedAt: new Date(),
                },
            });

        return {
            compliance: await this.getCompliance(tenantId),
            simulated: result.simulated,
        };
    }

    static async syncBrandStatus(tenantId: string): Promise<TelephonyComplianceData> {
        const current = await this.getCompliance(tenantId);
        if (!current.telnyx_brand_id) return current;

        const nextStatus = await fetch10DlcBrandStatus(current.telnyx_brand_id);
        if (nextStatus) {
            await db
                .update(telephonyCompliance)
                .set({ brandStatus: nextStatus, updatedAt: new Date() })
                .where(eq(telephonyCompliance.tenantId, tenantId));
        }
        return await this.getCompliance(tenantId);
    }

    // ── IVR & Call Routing ────────────────────────────────────
    static async getIvrRoutes(tenantId: string): Promise<IvrRouteItem[]> {
        const rows = await db
            .select()
            .from(ivrRoutes)
            .where(eq(ivrRoutes.tenantId, tenantId))
            .orderBy(desc(ivrRoutes.createdAt));
        return rows.map(mapIvrRow);
    }

    static async upsertIvrRoute(
        tenantId: string,
        input: unknown,
        routeId?: string
    ): Promise<IvrRouteItem> {
        const parsed = ivrRouteSchema.safeParse(input);
        if (!parsed.success) {
            throw new Error(parsed.error.issues[0]?.message || "Invalid IVR route");
        }
        const d = parsed.data;
        const payload = {
            tenantId,
            name: d.name,
            phoneNumber: d.phoneNumber || null,
            greetingText: d.greetingText,
            greetingAudioUrl: d.greetingAudioUrl || null,
            timeoutSeconds: d.timeoutSeconds,
            menuOptions: d.menuOptions,
            ringGroupMembers: d.ringGroupMembers,
            ringStrategy: d.ringStrategy,
            fallbackAction: d.fallbackAction,
            fallbackTarget: d.fallbackTarget || null,
            businessHoursOnly: d.businessHoursOnly,
            businessHours: d.businessHours,
            afterHoursAction: d.afterHoursAction,
            afterHoursTarget: d.afterHoursTarget || null,
            isActive: d.isActive,
            updatedAt: new Date(),
        };

        if (routeId) {
            const [updated] = await db
                .update(ivrRoutes)
                .set(payload)
                .where(and(eq(ivrRoutes.id, routeId), eq(ivrRoutes.tenantId, tenantId)))
                .returning();
            if (!updated) throw new Error("IVR route not found");
            return mapIvrRow(updated);
        }

        const [inserted] = await db.insert(ivrRoutes).values(payload).returning();
        return mapIvrRow(inserted);
    }

    static async deleteIvrRoute(tenantId: string, routeId: string): Promise<void> {
        await db
            .delete(ivrRoutes)
            .where(and(eq(ivrRoutes.id, routeId), eq(ivrRoutes.tenantId, tenantId)));
    }

    // ── AI Voice Receptionist ─────────────────────────────────
    static async getVoiceConfig(tenantId: string): Promise<VoiceReceptionistConfigData> {
        const [row] = await db
            .select()
            .from(voiceReceptionistConfigs)
            .where(eq(voiceReceptionistConfigs.tenantId, tenantId))
            .limit(1);

        if (!row) return defaultVoiceConfig(tenantId);

        return {
            id: row.id,
            tenant_id: row.tenantId,
            is_enabled: row.isEnabled,
            assistant_name: row.assistantName,
            greeting_text: row.greetingText,
            system_prompt: row.systemPrompt,
            stt_provider: (row.sttProvider || "deepgram") as VoiceReceptionistConfigData["stt_provider"],
            stt_model: row.sttModel,
            tts_provider: (row.ttsProvider || "telnyx") as VoiceReceptionistConfigData["tts_provider"],
            tts_voice: row.ttsVoice,
            llm_model: row.llmModel,
            enabled_tools: Array.isArray(row.enabledTools) ? (row.enabledTools as VoiceToolId[]) : [],
            transfer_phone: row.transferPhone,
            record_calls: row.recordCalls,
            transcribe_calls: row.transcribeCalls,
            sentiment_analysis_enabled: row.sentimentAnalysisEnabled,
            barge_in_enabled: row.bargeInEnabled,
            max_call_duration_seconds: row.maxCallDurationSeconds,
            fallback_to_voicemail: row.fallbackToVoicemail,
        };
    }

    static async saveVoiceConfig(
        tenantId: string,
        input: unknown
    ): Promise<VoiceReceptionistConfigData> {
        const parsed = voiceReceptionistConfigSchema.safeParse(input);
        if (!parsed.success) {
            throw new Error(parsed.error.issues[0]?.message || "Invalid AI voice configuration");
        }
        const d = parsed.data;
        const values = {
            tenantId,
            isEnabled: d.isEnabled,
            assistantName: d.assistantName,
            greetingText: d.greetingText,
            systemPrompt: d.systemPrompt || null,
            sttProvider: d.sttProvider,
            sttModel: d.sttModel,
            ttsProvider: d.ttsProvider,
            ttsVoice: d.ttsVoice,
            llmModel: d.llmModel,
            enabledTools: d.enabledTools,
            transferPhone: d.transferPhone || null,
            recordCalls: d.recordCalls,
            transcribeCalls: d.transcribeCalls,
            sentimentAnalysisEnabled: d.sentimentAnalysisEnabled,
            bargeInEnabled: d.bargeInEnabled,
            maxCallDurationSeconds: d.maxCallDurationSeconds,
            fallbackToVoicemail: d.fallbackToVoicemail,
            updatedAt: new Date(),
        };

        await db
            .insert(voiceReceptionistConfigs)
            .values(values)
            .onConflictDoUpdate({
                target: voiceReceptionistConfigs.tenantId,
                set: values,
            });

        return await this.getVoiceConfig(tenantId);
    }
}
