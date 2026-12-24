"use server";

import { revalidatePath } from "next/cache";
import { withPermission } from "@/lib/actions/action-handler";
import { CustomFieldService } from "@/lib/services/custom-field.service";
import type { CustomFieldEntityType } from "@/types/crm";

function revalidateCustomFields() {
    revalidatePath("/dashboard/settings/custom-fields");
    revalidatePath("/dashboard/pipelines/contacts");
    revalidatePath("/dashboard/pipelines");
}

export async function listCustomFieldDefs(entityType?: CustomFieldEntityType) {
    return await withPermission("contacts.read", async (session) => {
        return await CustomFieldService.listDefinitions(session.tenantId, entityType);
    });
}

export async function createCustomFieldDef(data: Record<string, unknown>) {
    return await withPermission("settings.write", async (session) => {
        const created = await CustomFieldService.createDefinition(session.tenantId, data);
        revalidateCustomFields();
        return created;
    });
}

export async function deleteCustomFieldDef(id: string) {
    return await withPermission("settings.write", async (session) => {
        await CustomFieldService.deleteDefinition(session.tenantId, id);
        revalidateCustomFields();
        return { deleted: true };
    });
}

export async function getCustomFieldValues(entityType: CustomFieldEntityType, entityId: string) {
    return await withPermission("contacts.read", async (session) => {
        return await CustomFieldService.getEntityValues(session.tenantId, entityType, entityId);
    });
}

export async function saveCustomFieldValues(
    entityType: CustomFieldEntityType,
    entityId: string,
    values: Record<string, string | null | undefined>
) {
    return await withPermission("contacts.write", async (session) => {
        await CustomFieldService.saveEntityValues(session.tenantId, entityType, entityId, values);
        return { saved: true };
    });
}
