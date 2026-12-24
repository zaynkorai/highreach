import { db, contacts, contactActivities, voicemailDrops } from "@/lib/db";
import { and, eq } from "drizzle-orm";
import { formatTemplate } from "../utils/helpers";
import type { WorkflowNode } from "../types";
import { TelephonyService } from "@/lib/services/telephony.service";
import { isChannelBlocked } from "@/lib/crm/contact-utils";

export async function handleMakeCall(
    node: WorkflowNode,
    config: Record<string, unknown>,
    triggerData: Record<string, unknown>,
    tenantId: string
) {
    const contactObj = triggerData.contact as Record<string, unknown> | undefined;
    const contactId = (contactObj?.id || triggerData.contact_id || triggerData.id) as string | undefined;
    let toNumber = (contactObj?.phone || triggerData.phone || triggerData.from_number) as string | undefined;

    if (contactId) {
        const [contact] = await db
            .select({
                id: contacts.id,
                phone: contacts.phone,
                tags: contacts.tags,
                dndSms: contacts.dndSms,
                dndEmail: contacts.dndEmail,
                dndCall: contacts.dndCall,
                dndAll: contacts.dndAll,
            })
            .from(contacts)
            .where(and(eq(contacts.id, contactId), eq(contacts.tenantId, tenantId)))
            .limit(1);

        if (contact) {
            if (isChannelBlocked(contact, "call")) {
                console.log(`[Call Skipped] Contact ${contactId} has Call/All DND enabled.`);
                return;
            }
            if (!toNumber && contact.phone) toNumber = contact.phone;
        }
    }

    if (!toNumber) {
        throw new Error("No phone number found for make_call action");
    }

    await TelephonyService.startOutboundCall({
        tenantId,
        input: {
            toNumber,
            contactId: contactId || null,
            voicemailDropId: typeof config.voicemailDropId === "string" ? config.voicemailDropId : null,
            record: config.record !== false,
            amd: true,
        },
    });
}

export async function handleSendVoicemail(
    node: WorkflowNode,
    config: Record<string, unknown>,
    triggerData: Record<string, unknown>,
    tenantId: string
) {
    const contactObj = triggerData.contact as Record<string, unknown> | undefined;
    const contactId = (contactObj?.id || triggerData.contact_id || triggerData.id) as string | undefined;
    let toNumber = (contactObj?.phone || triggerData.phone || triggerData.from_number) as string | undefined;

    if (contactId) {
        const [contact] = await db
            .select({
                id: contacts.id,
                phone: contacts.phone,
                tags: contacts.tags,
                dndSms: contacts.dndSms,
                dndEmail: contacts.dndEmail,
                dndCall: contacts.dndCall,
                dndAll: contacts.dndAll,
            })
            .from(contacts)
            .where(and(eq(contacts.id, contactId), eq(contacts.tenantId, tenantId)))
            .limit(1);

        if (contact) {
            if (isChannelBlocked(contact, "call")) {
                console.log(`[Voicemail Skipped] Contact ${contactId} has Call/All DND enabled.`);
                return;
            }
            if (!toNumber && contact.phone) toNumber = contact.phone;
        }
    }

    if (!toNumber) {
        throw new Error("No phone number found for send_voicemail action");
    }

    let voicemailDropId = typeof config.voicemailDropId === "string" ? config.voicemailDropId : null;
    const scriptText = formatTemplate(String(config.template || config.script || ""), triggerData);

    // Create ad-hoc voicemail drop if inline script provided without saved preset
    if (!voicemailDropId && scriptText.trim()) {
        const [drop] = await db
            .insert(voicemailDrops)
            .values({
                tenantId,
                name: `Workflow drop (${node.id})`,
                scriptText: scriptText.trim(),
                voice: "female",
            })
            .returning({ id: voicemailDrops.id });
        voicemailDropId = drop?.id || null;
    }

    await TelephonyService.startOutboundCall({
        tenantId,
        input: {
            toNumber,
            contactId: contactId || null,
            voicemailDropId,
            record: false,
            amd: true,
        },
    });

    if (contactId) {
        await db.insert(contactActivities).values({
            contactId,
            tenantId,
            type: "call_log",
            content: `Voicemail drop queued for ${toNumber}${scriptText ? `: "${scriptText.slice(0, 120)}"` : ""}`,
            metadata: { workflow_node_id: node.id, voicemail_drop_id: voicemailDropId },
        });
    }
}
