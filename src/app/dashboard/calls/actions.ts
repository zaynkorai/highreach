"use server";

import { revalidatePath } from "next/cache";
import { withPermission } from "@/lib/actions/action-handler";
import { TelephonyService } from "@/lib/services/telephony.service";
import { ContactService } from "@/lib/services/contact.service";
import type { DialerQueueStatus } from "@/types/telephony";

export async function listCallsAction(filters?: {
    direction?: string;
    status?: string;
    handledBy?: string;
    search?: string;
}) {
    return await withPermission("conversations.read", async (session) => {
        const [calls, stats] = await Promise.all([
            TelephonyService.getCalls(session.tenantId, filters),
            TelephonyService.getCallStats(session.tenantId),
        ]);
        return { calls, stats };
    });
}

export async function startOutboundCallAction(input: unknown) {
    return await withPermission("conversations.write", async (session) => {
        const result = await TelephonyService.startOutboundCall({
            tenantId: session.tenantId,
            userId: session.user.id,
            input,
        });
        revalidatePath("/dashboard/calls");
        return result;
    });
}

export async function updateCallAction(callId: string, input: unknown) {
    return await withPermission("conversations.write", async (session) => {
        const updated = await TelephonyService.updateCall(session.tenantId, callId, input);
        revalidatePath("/dashboard/calls");
        return updated;
    });
}

export async function listVoicemailDropsAction() {
    return await withPermission("conversations.read", async (session) => {
        return await TelephonyService.getVoicemailDrops(session.tenantId);
    });
}

export async function createVoicemailDropAction(input: unknown) {
    return await withPermission("conversations.write", async (session) => {
        const drop = await TelephonyService.createVoicemailDrop(session.tenantId, session.user.id, input);
        revalidatePath("/dashboard/calls");
        return drop;
    });
}

export async function deleteVoicemailDropAction(id: string) {
    return await withPermission("conversations.write", async (session) => {
        await TelephonyService.deleteVoicemailDrop(session.tenantId, id);
        revalidatePath("/dashboard/calls");
        return { deleted: true };
    });
}

export async function listDialerQueuesAction() {
    return await withPermission("conversations.read", async (session) => {
        const [queues, views] = await Promise.all([
            TelephonyService.getDialerQueues(session.tenantId),
            ContactService.getContactViews(session.tenantId),
        ]);
        return { queues, views };
    });
}

export async function getDialerQueueItemsAction(queueId: string) {
    return await withPermission("conversations.read", async (session) => {
        return await TelephonyService.getDialerQueueItems(session.tenantId, queueId);
    });
}

export async function createDialerQueueAction(input: unknown) {
    return await withPermission("conversations.write", async (session) => {
        const queue = await TelephonyService.createDialerQueue(session.tenantId, session.user.id, input);
        revalidatePath("/dashboard/calls");
        return queue;
    });
}

export async function updateDialerQueueStatusAction(queueId: string, status: DialerQueueStatus) {
    return await withPermission("conversations.write", async (session) => {
        await TelephonyService.updateDialerQueueStatus(session.tenantId, queueId, status);
        revalidatePath("/dashboard/calls");
        return { status };
    });
}

export async function updateDialerQueueItemAction(itemId: string, input: unknown) {
    return await withPermission("conversations.write", async (session) => {
        await TelephonyService.updateDialerQueueItem(session.tenantId, itemId, input);
        revalidatePath("/dashboard/calls");
        return { updated: true };
    });
}

export async function deleteDialerQueueAction(queueId: string) {
    return await withPermission("conversations.write", async (session) => {
        await TelephonyService.deleteDialerQueue(session.tenantId, queueId);
        revalidatePath("/dashboard/calls");
        return { deleted: true };
    });
}

export async function getComplianceAction() {
    return await withPermission("settings.read", async (session) => {
        return await TelephonyService.getCompliance(session.tenantId);
    });
}

export async function saveComplianceAction(input: unknown) {
    return await withPermission("settings.write", async (session) => {
        const saved = await TelephonyService.saveCompliance(session.tenantId, input);
        revalidatePath("/dashboard/calls");
        return saved;
    });
}

export async function submitBrandAction() {
    return await withPermission("settings.write", async (session) => {
        const result = await TelephonyService.submitBrandToTelnyx(session.tenantId);
        revalidatePath("/dashboard/calls");
        return result;
    });
}

export async function syncBrandStatusAction() {
    return await withPermission("settings.write", async (session) => {
        const result = await TelephonyService.syncBrandStatus(session.tenantId);
        revalidatePath("/dashboard/calls");
        return result;
    });
}

export async function listIvrRoutesAction() {
    return await withPermission("settings.read", async (session) => {
        return await TelephonyService.getIvrRoutes(session.tenantId);
    });
}

export async function saveIvrRouteAction(input: unknown, routeId?: string) {
    return await withPermission("settings.write", async (session) => {
        const route = await TelephonyService.upsertIvrRoute(session.tenantId, input, routeId);
        revalidatePath("/dashboard/calls");
        return route;
    });
}

export async function deleteIvrRouteAction(routeId: string) {
    return await withPermission("settings.write", async (session) => {
        await TelephonyService.deleteIvrRoute(session.tenantId, routeId);
        revalidatePath("/dashboard/calls");
        return { deleted: true };
    });
}

export async function getVoiceConfigAction() {
    return await withPermission("ai.manage", async (session) => {
        const [config, activeCalls] = await Promise.all([
            TelephonyService.getVoiceConfig(session.tenantId),
            TelephonyService.getActiveAiCalls(session.tenantId),
        ]);
        return { config, activeCalls };
    });
}

export async function saveVoiceConfigAction(input: unknown) {
    return await withPermission("ai.manage", async (session) => {
        const config = await TelephonyService.saveVoiceConfig(session.tenantId, input);
        revalidatePath("/dashboard/calls");
        return config;
    });
}
