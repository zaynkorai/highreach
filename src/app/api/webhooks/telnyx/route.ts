import { NextResponse } from "next/server";
import { inngest } from "@/lib/inngest/client";
import { db, tenants, contacts, conversations, messages, contactActivities } from "@/lib/db";
import { eq, and, or, sql } from "drizzle-orm";
import {
    verifyTelnyxWebhookSignature,
    TelnyxWebhookVerificationError,
    OPT_OUT_KEYWORDS,
    OPT_IN_KEYWORDS,
    SMS_OPT_OUT_TAG,
} from "@/lib/telnyx";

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

        // 3. Handle Missed Calls
        if (event_type === "call.hangup") {
            const { to, from, hangup_cause, direction } = payload;

            if (direction !== "incoming") {
                return NextResponse.json({ message: "Ignored outgoing call" });
            }

            if (hangup_cause === "normal_clearing") {
                return NextResponse.json({ message: "Call was answered (normal_clearing)" });
            }

            const [tenant] = await db
                .select({ id: tenants.id, name: tenants.name })
                .from(tenants)
                .where(
                    or(
                        eq(tenants.phoneNumber, to),
                        eq(tenants.phoneNumber, to?.replace("+1", ""))
                    )
                )
                .limit(1);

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
