import { telnyx, sendTelnyxSms } from "@/lib/telnyx";
import { isChannelBlocked } from "@/lib/crm/contact-utils";
import { evaluateOutboundCompliance } from "@/lib/telephony/tcpa";
import { formatTemplate } from "../utils/helpers";
import { WorkflowNode } from "../types";
import { db } from "@/lib/db";
import { tenants, contacts, contactActivities, usageLogs, telephonyCompliance } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

export async function handleSendSms(
    node: WorkflowNode,
    config: Record<string, any>,
    triggerData: Record<string, any>,
    tenantId: string
) {
    let to = triggerData.contact?.phone || triggerData.phone || triggerData.from_number;
    const contactId = triggerData.contact?.id || triggerData.contact_id || triggerData.id;

    if (contactId) {
        const [found] = await db
            .select({
                phone: contacts.phone,
                id: contacts.id,
                tags: contacts.tags,
                dndSms: contacts.dndSms,
                dndAll: contacts.dndAll,
            })
            .from(contacts)
            .where(and(eq(contacts.id, contactId), eq(contacts.tenantId, tenantId)))
            .limit(1);
        if (found) {
            if (isChannelBlocked(found, "sms")) {
                console.log(`[SMS Skipped] Contact ${contactId} has SMS/All DND enabled.`);
                return;
            }
            if (!to && found.phone) {
                to = found.phone;
            }
        }
    }

    if (!to) {
        throw new Error("No phone number found for SMS destination");
    }

    // Enforce TCPA quiet hours for automated outbound SMS
    const [compliance] = await db
        .select()
        .from(telephonyCompliance)
        .where(eq(telephonyCompliance.tenantId, tenantId))
        .limit(1);
    if (compliance) {
        const check = evaluateOutboundCompliance({
            channel: "sms",
            config: {
                tcpaQuietHoursEnabled: compliance.tcpaQuietHoursEnabled,
                quietHoursStart: compliance.quietHoursStart,
                quietHoursEnd: compliance.quietHoursEnd,
                defaultTimezone: compliance.defaultTimezone,
                enforceOnSms: compliance.enforceOnSms,
                enforceOnCalls: compliance.enforceOnCalls,
            },
        });
        if (!check.allowed) {
            console.log(`[SMS Skipped] ${check.reason}`);
            return;
        }
    }

    const [tenant] = await db
        .select({ phoneNumber: tenants.phoneNumber })
        .from(tenants)
        .where(eq(tenants.id, tenantId))
        .limit(1);

    const fromPhone = tenant?.phoneNumber || "+15550000000";
    const message = formatTemplate(config.template || config.message || "", triggerData);

    let providerId: string | undefined;

    if (telnyx && tenant?.phoneNumber) {
        try {
            const smsRes = await sendTelnyxSms({
                from: fromPhone,
                to,
                text: message,
            });
            providerId = smsRes.id;
        } catch (err: any) {
            console.warn("Telnyx send error in workflow action:", err.message);
        }
    } else {
        console.log(`[Simulated SMS] From: ${fromPhone} To: ${to} Message: ${message}`);
    }

    if (contactId) {
        await db.insert(contactActivities).values({
            contactId,
            tenantId,
            type: "sms_sent",
            content: message,
            metadata: {
                provider: providerId ? "telnyx" : "simulated",
                provider_id: providerId,
                workflow_node_id: node.id
            }
        });
    }

    await db.insert(usageLogs).values({
        tenantId,
        resourceType: "sms",
        quantity: 1,
        metadata: { to, node_id: node.id, simulated: !providerId }
    });
}
