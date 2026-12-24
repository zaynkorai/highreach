import { NextResponse } from "next/server";
import { inngest } from "@/lib/inngest/client";
import { db, tenants, contacts, conversations, messages, contactActivities, calls, ivrRoutes, voicemailDrops, usageLogs } from "@/lib/db";
import { eq, and, or, sql } from "drizzle-orm";
import {
    verifyTelnyxWebhookSignature,
    TelnyxWebhookVerificationError,
    OPT_OUT_KEYWORDS,
    OPT_IN_KEYWORDS,
    SMS_OPT_OUT_TAG,
} from "@/lib/telnyx";
import { decodeClientState } from "@/lib/telephony/voice-ai";
import { resolveDtmfOption, resolveIvrEntry, type IvrRouteConfig } from "@/lib/telephony/ivr";
import {
    answerCall,
    dropVoicemailOnCall,
    gatherDtmfWithSpeak,
    hangupCall,
    speakOnCall,
    startAiVoiceSession,
    transferCall,
} from "@/lib/telephony/telnyx-voice";
import { TelephonyService } from "@/lib/services/telephony.service";
import type { IvrMenuOption, RingGroupMember, RingStrategy } from "@/types/telephony";

async function findTenantByPhone(phone: string | undefined) {
    if (!phone) return null;
    const [tenant] = await db
        .select({ id: tenants.id, name: tenants.name })
        .from(tenants)
        .where(
            or(
                eq(tenants.phoneNumber, phone),
                eq(tenants.phoneNumber, phone.replace(/^\+1/, ""))
            )
        )
        .limit(1);
    return tenant || null;
}

function toIvrConfig(row: typeof ivrRoutes.$inferSelect): IvrRouteConfig {
    return {
        id: row.id,
        name: row.name,
        greetingText: row.greetingText,
        greetingAudioUrl: row.greetingAudioUrl,
        timeoutSeconds: row.timeoutSeconds,
        menuOptions: Array.isArray(row.menuOptions) ? (row.menuOptions as IvrMenuOption[]) : [],
        ringGroupMembers: Array.isArray(row.ringGroupMembers) ? (row.ringGroupMembers as RingGroupMember[]) : [],
        ringStrategy: (row.ringStrategy || "simultaneous") as RingStrategy,
        fallbackAction: (row.fallbackAction || "voicemail") as IvrRouteConfig["fallbackAction"],
        fallbackTarget: row.fallbackTarget,
        businessHoursOnly: row.businessHoursOnly,
        businessHours: (row.businessHours || {}) as IvrRouteConfig["businessHours"],
        afterHoursAction: (row.afterHoursAction || "voicemail") as IvrRouteConfig["afterHoursAction"],
        afterHoursTarget: row.afterHoursTarget,
        isActive: row.isActive,
    };
}

async function executeIvrResolution(params: {
    resolution: ReturnType<typeof resolveIvrEntry>;
    callControlId: string;
    callId: string;
    tenantId: string;
}) {
    const { resolution, callControlId, callId, tenantId } = params;
    switch (resolution.action) {
        case "forward":
            if (resolution.target) {
                await transferCall(callControlId, resolution.target).catch(() => {});
            }
            break;
        case "ring_group": {
            const first = resolution.ringTargets?.[0];
            if (first?.phone) {
                await transferCall(callControlId, first.phone).catch(() => {});
            }
            break;
        }
        case "ai_voice": {
            const voiceConfig = await TelephonyService.getVoiceConfig(tenantId);
            await db
                .update(calls)
                .set({ handledBy: "ai", updatedAt: new Date() })
                .where(eq(calls.id, callId));
            await startAiVoiceSession({ callControlId, config: voiceConfig, callId, tenantId }).catch(() => {});
            break;
        }
        case "voicemail":
            await db
                .update(calls)
                .set({ handledBy: "voicemail", status: "voicemail", updatedAt: new Date() })
                .where(eq(calls.id, callId));
            await speakOnCall(
                callControlId,
                "Please leave your name, number, and a brief message after the tone. We will return your call shortly."
            ).catch(() => {});
            break;
        case "hangup":
            await hangupCall(callControlId).catch(() => {});
            break;
    }
}

interface TelnyxMediaItem {
    url?: string;
    content_type?: string;
    size?: number;
}

export async function POST(req: Request) {
    try {
        const rawBody = await req.text();

        try {
            verifyTelnyxWebhookSignature(rawBody, req.headers);
        } catch (err) {
            if (err instanceof TelnyxWebhookVerificationError) {
                console.warn("Telnyx webhook signature verification failed:", err.message);
                return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
            }
            throw err;
        }

        const body = JSON.parse(rawBody);
        const { data } = body;
        if (!data) {
            return NextResponse.json({ error: "Missing webhook data" }, { status: 400 });
        }

        const { event_type, payload } = data;

        // 1. Handle Inbound Messages (SMS & MMS + STOP/START opt-out)
        if (event_type === "message.received") {
            const { id: telnyxMessageId, from, to, text, direction, media } = payload;

            const toNumber = to?.[0]?.phone_number;
            const fromNumber = from?.phone_number;

            if (direction !== "inbound") {
                return NextResponse.json({ message: "Ignored outbound message" });
            }

            // A. Find Tenant by phone
            const [tenant] = await db
                .select({ id: tenants.id, name: tenants.name })
                .from(tenants)
                .where(
                    or(
                        eq(tenants.phoneNumber, toNumber),
                        eq(tenants.phoneNumber, toNumber?.replace("+1", ""))
                    )
                )
                .limit(1);

            if (!tenant) {
                console.error(`No tenant found for number ${toNumber}`);
                return NextResponse.json({ message: "No tenant found" }, { status: 200 });
            }

            // B. Find or Create Contact
            let contactId: string;
            let contactTags: string[] = [];
            let contactDndSms = false;
            const [existingContact] = await db
                .select({ id: contacts.id, tags: contacts.tags, dndSms: contacts.dndSms })
                .from(contacts)
                .where(
                    and(
                        eq(contacts.phone, fromNumber),
                        eq(contacts.tenantId, tenant.id)
                    )
                )
                .limit(1);

            if (existingContact) {
                contactId = existingContact.id;
                contactTags = existingContact.tags ?? [];
                contactDndSms = Boolean(existingContact.dndSms);
            } else {
                const [newContact] = await db
                    .insert(contacts)
                    .values({
                        tenantId: tenant.id,
                        phone: fromNumber,
                        firstName: "Unknown",
                        lastName: "Sender",
                        source: "Inbound SMS",
                        tags: [],
                    })
                    .returning();
                contactId = newContact.id;
            }

            // B2. TCPA / 10DLC Opt-Out & Opt-In Keyword Handling
            const normalizedKeyword = (text || "").trim().toUpperCase();
            if (OPT_OUT_KEYWORDS.has(normalizedKeyword)) {
                if (!contactDndSms || !contactTags.includes(SMS_OPT_OUT_TAG)) {
                    const updatedTags = contactTags.includes(SMS_OPT_OUT_TAG)
                        ? contactTags
                        : [...contactTags, SMS_OPT_OUT_TAG];
                    await db
                        .update(contacts)
                        .set({ tags: updatedTags, dndSms: true, updatedAt: new Date() })
                        .where(eq(contacts.id, contactId));
                    await db.insert(contactActivities).values({
                        contactId,
                        tenantId: tenant.id,
                        type: "system",
                        content: `Contact opted out of SMS via "${normalizedKeyword}"`,
                        metadata: { event: "sms_opt_out", keyword: normalizedKeyword },
                    });
                    await inngest.send({
                        name: "contact.dnd_changed",
                        data: {
                            contact_id: contactId,
                            tenant_id: tenant.id,
                            channel: "sms",
                            enabled: true,
                            source: "telnyx_keyword",
                        },
                    }).catch(() => {});
                }
            } else if (OPT_IN_KEYWORDS.has(normalizedKeyword)) {
                if (contactDndSms || contactTags.includes(SMS_OPT_OUT_TAG)) {
                    const updatedTags = contactTags.filter((t) => t !== SMS_OPT_OUT_TAG);
                    await db
                        .update(contacts)
                        .set({ tags: updatedTags, dndSms: false, updatedAt: new Date() })
                        .where(eq(contacts.id, contactId));
                    await db.insert(contactActivities).values({
                        contactId,
                        tenantId: tenant.id,
                        type: "system",
                        content: `Contact opted back into SMS via "${normalizedKeyword}"`,
                        metadata: { event: "sms_opt_in", keyword: normalizedKeyword },
                    });
                    await inngest.send({
                        name: "contact.dnd_changed",
                        data: {
                            contact_id: contactId,
                            tenant_id: tenant.id,
                            channel: "sms",
                            enabled: false,
                            source: "telnyx_keyword",
                        },
                    }).catch(() => {});
                }
            }

            // C. Find or Create Conversation
            let conversationId: string;
            const [existingConv] = await db
                .select({ id: conversations.id })
                .from(conversations)
                .where(
                    and(
                        eq(conversations.contactId, contactId),
                        eq(conversations.tenantId, tenant.id)
                    )
                )
                .limit(1);

            if (existingConv) {
                conversationId = existingConv.id;
            } else {
                const [newConv] = await db
                    .insert(conversations)
                    .values({
                        tenantId: tenant.id,
                        contactId,
                        status: "open",
                    })
                    .returning();
                conversationId = newConv.id;
            }

            // D. Parse MMS media attachments
            const parsedMedia: Array<{ url: string; content_type?: string; size?: number }> =
                Array.isArray(media)
                    ? (media as TelnyxMediaItem[])
                          .filter((m) => Boolean(m?.url))
                          .map((m) => ({
                              url: m.url!,
                              ...(m.content_type ? { content_type: m.content_type } : {}),
                              ...(typeof m.size === "number" ? { size: m.size } : {}),
                          }))
                    : [];

            const messageContent =
                text?.trim() || (parsedMedia.length > 0 ? `[${parsedMedia.length} MMS attachment(s)]` : "");

            // E. Insert Message
            await db.insert(messages).values({
                tenantId: tenant.id,
                conversationId,
                direction: "inbound",
                channel: "sms",
                content: messageContent,
                metadata: {
                    provider: "telnyx",
                    telnyx_id: telnyxMessageId,
                    ...(parsedMedia.length > 0 ? { media: parsedMedia } : {}),
                },
            });

            // F. Update Conversation Metadata
            await db
                .update(conversations)
                .set({
                    lastMessageAt: new Date(),
                    lastMessagePreview: messageContent ? messageContent.slice(0, 120) : "New SMS",
                    unreadCount: sql`COALESCE(${conversations.unreadCount}, 0) + 1`,
                    status: "open",
                    updatedAt: new Date(),
                })
                .where(eq(conversations.id, conversationId));

            return NextResponse.json({ success: true });
        }

        // 2. Handle Delivery Receipts (message.sent / message.finalized)
        if (event_type === "message.sent" || event_type === "message.finalized") {
            const telnyxMessageId = payload?.id;
            if (!telnyxMessageId) {
                return NextResponse.json({ message: "Missing message id" });
            }

            const deliveryStatus =
                payload?.to?.[0]?.status ||
                payload?.status ||
                (event_type === "message.sent" ? "sent" : "finalized");

            const patch: Record<string, unknown> = {
                delivery_status: deliveryStatus,
                delivery_updated_at: new Date().toISOString(),
            };

            if (Array.isArray(payload?.errors) && payload.errors.length > 0) {
                patch.delivery_errors = payload.errors;
            }

            await db
                .update(messages)
                .set({
                    metadata: sql`COALESCE(${messages.metadata}, '{}'::jsonb) || ${JSON.stringify(patch)}::jsonb`,
                })
                .where(sql`${messages.metadata}->>'telnyx_id' = ${telnyxMessageId}`);

            return NextResponse.json({ success: true, delivery_status: deliveryStatus });
        }

        // 3. Handle Call Lifecycle Events
        if (event_type === "call.initiated") {
            const { to, from, direction, call_control_id, call_leg_id, call_session_id, client_state } = payload;
            const state = decodeClientState<{ tenant_id?: string; contact_id?: string; voicemail_drop_id?: string }>(client_state);
            const lookupPhone = direction === "incoming" ? to : from;
            const tenant = state?.tenant_id
                ? { id: state.tenant_id, name: "" }
                : await findTenantByPhone(lookupPhone);

            if (!tenant) {
                return NextResponse.json({ message: "No tenant found for call" }, { status: 200 });
            }

            const [existing] = call_control_id
                ? await db.select({ id: calls.id }).from(calls).where(eq(calls.callControlId, call_control_id)).limit(1)
                : [];

            if (!existing) {
                let contactId: string | null = state?.contact_id || null;
                if (!contactId && from && direction === "incoming") {
                    const [c] = await db
                        .select({ id: contacts.id })
                        .from(contacts)
                        .where(and(eq(contacts.phone, from), eq(contacts.tenantId, tenant.id)))
                        .limit(1);
                    contactId = c?.id || null;
                }

                const [inserted] = await db
                    .insert(calls)
                    .values({
                        tenantId: tenant.id,
                        contactId,
                        direction: direction === "incoming" ? "inbound" : "outbound",
                        fromNumber: from || "unknown",
                        toNumber: to || "unknown",
                        status: "ringing",
                        callControlId: call_control_id || null,
                        callLegId: call_leg_id || null,
                        callSessionId: call_session_id || null,
                        voicemailDropId: state?.voicemail_drop_id || null,
                        handledBy: "human",
                    })
                    .returning({ id: calls.id });

                if (direction === "incoming" && call_control_id && inserted) {
                    const [ivr] = await db
                        .select()
                        .from(ivrRoutes)
                        .where(and(eq(ivrRoutes.tenantId, tenant.id), eq(ivrRoutes.isActive, true)))
                        .limit(1);
                    const voiceConfig = await TelephonyService.getVoiceConfig(tenant.id);
                    if (ivr || voiceConfig.is_enabled) {
                        await answerCall(call_control_id, {
                            tenant_id: tenant.id,
                            call_id: inserted.id,
                            ivr_route_id: ivr?.id || null,
                        }).catch(() => {});
                    }
                }
            }

            return NextResponse.json({ success: true });
        }

        if (event_type === "call.answered") {
            const { call_control_id, direction, client_state } = payload;
            const state = decodeClientState<{ tenant_id?: string; call_id?: string; ivr_route_id?: string; mode?: string }>(client_state);

            if (call_control_id) {
                const [callRow] = await db
                    .update(calls)
                    .set({ status: "answered", answeredAt: new Date(), updatedAt: new Date() })
                    .where(eq(calls.callControlId, call_control_id))
                    .returning();

                if (callRow && direction === "incoming" && !state?.mode) {
                    const [ivr] = state?.ivr_route_id
                        ? await db
                              .select()
                              .from(ivrRoutes)
                              .where(and(eq(ivrRoutes.id, state.ivr_route_id), eq(ivrRoutes.tenantId, callRow.tenantId)))
                              .limit(1)
                        : [];

                    if (ivr) {
                        const ivrConfig = toIvrConfig(ivr);
                        const resolution = resolveIvrEntry(ivrConfig);
                        await db
                            .update(calls)
                            .set({ handledBy: resolution.action === "ai_voice" ? "ai" : "ivr", updatedAt: new Date() })
                            .where(eq(calls.id, callRow.id));

                        if (resolution.action === "gather") {
                            await gatherDtmfWithSpeak({
                                callControlId: call_control_id,
                                greetingText: ivrConfig.greetingText,
                                timeoutSeconds: ivrConfig.timeoutSeconds,
                                menuOptions: ivrConfig.menuOptions,
                                clientState: {
                                    tenant_id: callRow.tenantId,
                                    call_id: callRow.id,
                                    ivr_route_id: ivr.id,
                                    mode: "ivr_gather",
                                },
                            }).catch(() => {});
                        } else {
                            await executeIvrResolution({
                                resolution,
                                callControlId: call_control_id,
                                callId: callRow.id,
                                tenantId: callRow.tenantId,
                            });
                        }
                    } else {
                        const voiceConfig = await TelephonyService.getVoiceConfig(callRow.tenantId);
                        if (voiceConfig.is_enabled) {
                            await db
                                .update(calls)
                                .set({ handledBy: "ai", updatedAt: new Date() })
                                .where(eq(calls.id, callRow.id));
                            await startAiVoiceSession({
                                callControlId: call_control_id,
                                config: voiceConfig,
                                callId: callRow.id,
                                tenantId: callRow.tenantId,
                            }).catch(() => {});
                        }
                    }
                }
            }

            return NextResponse.json({ success: true });
        }

        if (event_type === "call.gather.ended" || event_type === "call.dtmf.received") {
            const { call_control_id, digits, digit, client_state } = payload;
            const pressed = String(digits || digit || "");
            const state = decodeClientState<{ tenant_id?: string; call_id?: string; ivr_route_id?: string }>(client_state);

            if (call_control_id && state?.ivr_route_id && state?.call_id && state?.tenant_id) {
                const [ivr] = await db
                    .select()
                    .from(ivrRoutes)
                    .where(and(eq(ivrRoutes.id, state.ivr_route_id), eq(ivrRoutes.tenantId, state.tenant_id)))
                    .limit(1);
                if (ivr) {
                    const resolution = resolveDtmfOption(toIvrConfig(ivr), pressed);
                    await executeIvrResolution({
                        resolution,
                        callControlId: call_control_id,
                        callId: state.call_id,
                        tenantId: state.tenant_id,
                    });
                }
            }

            return NextResponse.json({ success: true });
        }

        if (event_type === "call.machine.greeting.ended" || event_type === "call.machine.detection.ended") {
            const { call_control_id, result, client_state } = payload;
            const state = decodeClientState<{ tenant_id?: string; voicemail_drop_id?: string }>(client_state);
            const isMachine = result === "machine" || event_type === "call.machine.greeting.ended";

            if (isMachine && call_control_id && state?.voicemail_drop_id && state?.tenant_id) {
                const [drop] = await db
                    .select()
                    .from(voicemailDrops)
                    .where(and(eq(voicemailDrops.id, state.voicemail_drop_id), eq(voicemailDrops.tenantId, state.tenant_id)))
                    .limit(1);
                if (drop) {
                    await dropVoicemailOnCall(call_control_id, {
                        audioUrl: drop.audioUrl,
                        scriptText: drop.scriptText,
                        voice: drop.voice,
                    }).catch(() => {});
                    await db
                        .update(calls)
                        .set({ status: "voicemail", disposition: "left_voicemail", updatedAt: new Date() })
                        .where(eq(calls.callControlId, call_control_id));
                }
            }

            return NextResponse.json({ success: true });
        }

        if (event_type === "call.recording.saved") {
            const { call_control_id, recording_id, recording_urls } = payload;
            const url = recording_urls?.mp3 || recording_urls?.wav || null;
            if (call_control_id && (url || recording_id)) {
                await db
                    .update(calls)
                    .set({
                        ...(recording_id ? { recordingId: recording_id } : {}),
                        ...(url ? { recordingUrl: url } : {}),
                        updatedAt: new Date(),
                    })
                    .where(eq(calls.callControlId, call_control_id));
            }
            return NextResponse.json({ success: true });
        }

        if (event_type === "call.transcription") {
            const { call_control_id, transcription_data } = payload;
            const transcriptText = transcription_data?.transcript?.trim();
            const isFinal = transcription_data?.is_final !== false;

            if (call_control_id && transcriptText && isFinal) {
                const [callRow] = await db
                    .select({ id: calls.id, tenantId: calls.tenantId })
                    .from(calls)
                    .where(eq(calls.callControlId, call_control_id))
                    .limit(1);
                if (callRow) {
                    await TelephonyService.appendTranscriptSegment(callRow.id, callRow.tenantId, {
                        speaker: transcription_data?.track === "outbound" ? "agent" : "caller",
                        text: transcriptText,
                        timestamp: new Date().toISOString(),
                        confidence: typeof transcription_data?.confidence === "number" ? transcription_data.confidence : undefined,
                    });
                }
            }
            return NextResponse.json({ success: true });
        }

        if (event_type === "call.hangup") {
            const { to, from, hangup_cause, direction, call_control_id, start_time, end_time } = payload;
            const lookupPhone = direction === "incoming" ? to : from;
            const tenant = await findTenantByPhone(lookupPhone);

            const durationSeconds =
                start_time && end_time
                    ? Math.max(0, Math.round((new Date(end_time).getTime() - new Date(start_time).getTime()) / 1000))
                    : 0;

            const isAnswered = hangup_cause === "normal_clearing";
            const finalStatus = isAnswered ? "completed" : direction === "incoming" ? "missed" : "no_answer";

            let callRow: typeof calls.$inferSelect | undefined;
            if (call_control_id) {
                const [updated] = await db
                    .update(calls)
                    .set({
                        status: finalStatus,
                        hangupCause: hangup_cause || null,
                        durationSeconds,
                        endedAt: new Date(),
                        updatedAt: new Date(),
                    })
                    .where(eq(calls.callControlId, call_control_id))
                    .returning();
                callRow = updated;
            }

            if (!callRow && tenant) {
                const [inserted] = await db
                    .insert(calls)
                    .values({
                        tenantId: tenant.id,
                        direction: direction === "incoming" ? "inbound" : "outbound",
                        fromNumber: from || "unknown",
                        toNumber: to || "unknown",
                        status: finalStatus,
                        hangupCause: hangup_cause || null,
                        durationSeconds,
                        callControlId: call_control_id || null,
                        endedAt: new Date(),
                    })
                    .returning();
                callRow = inserted;
            }

            if (tenant) {
                await db.insert(usageLogs).values({
                    tenantId: tenant.id,
                    resourceType: "call",
                    quantity: 1,
                    metadata: { direction, duration_seconds: durationSeconds, status: finalStatus },
                });
            }

            if (callRow && isAnswered) {
                try {
                    await inngest.send({
                        name: "call.completed",
                        data: {
                            call_id: callRow.id,
                            call_control_id,
                            from_number: from,
                            to_number: to,
                            tenant_id: callRow.tenantId,
                            direction,
                            duration_seconds: durationSeconds,
                            contact_id: callRow.contactId || undefined,
                        },
                    });
                } catch (err) {
                    console.warn("Inngest call.completed error:", err);
                }
                return NextResponse.json({ success: true, status: "completed" });
            }

            if (direction !== "incoming") {
                return NextResponse.json({ message: "Logged outgoing unanswered call" });
            }

            if (!tenant) {
                console.error(`No tenant found for number ${to}`);
                return NextResponse.json({ message: "No tenant found" }, { status: 200 });
            }

            try {
                await inngest.send({
                    name: "call.missed",
                    data: {
                        call_control_id: payload.call_control_id,
                        from_number: from,
                        to_number: to,
                        tenant_id: tenant.id,
                        direction: direction,
                    },
                });
            } catch (err) {
                console.warn("Inngest send error:", err);
            }

            return NextResponse.json({ success: true });
        }

        return NextResponse.json({ message: "Ignored event type" });
    } catch (error) {
        console.error("Webhook processing error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
