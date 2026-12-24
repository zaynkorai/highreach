import { db, customFieldDefinitions, customFieldValues } from "@/lib/db";
import { and, asc, eq } from "drizzle-orm";
import { customFieldDefinitionSchema } from "@/lib/validations/crm";
import type { CustomFieldDef, CustomFieldEntityType, CustomFieldType } from "@/types/crm";

function mapDef(row: typeof customFieldDefinitions.$inferSelect): CustomFieldDef {
    return {
        id: row.id,
        tenant_id: row.tenantId,
        entity_type: row.entityType as CustomFieldEntityType,
        field_key: row.fieldKey,
        label: row.label,
        field_type: row.fieldType as CustomFieldType,
        options: Array.isArray(row.options) ? (row.options as string[]) : [],
        is_required: row.isRequired,
        order_index: row.orderIndex,
        created_at: row.createdAt.toISOString(),
        updated_at: row.updatedAt.toISOString(),
    };
}

export class CustomFieldService {
    static async listDefinitions(
        tenantId: string,
        entityType?: CustomFieldEntityType
    ): Promise<CustomFieldDef[]> {
        const conditions = [eq(customFieldDefinitions.tenantId, tenantId)];
        if (entityType) {
            conditions.push(eq(customFieldDefinitions.entityType, entityType));
        }

        const rows = await db
            .select()
            .from(customFieldDefinitions)
            .where(and(...conditions))
            .orderBy(asc(customFieldDefinitions.entityType), asc(customFieldDefinitions.orderIndex), asc(customFieldDefinitions.label));

        return rows.map(mapDef);
    }

    static async createDefinition(tenantId: string, input: unknown): Promise<CustomFieldDef> {
        const parsed = customFieldDefinitionSchema.safeParse(input);
        if (!parsed.success) {
            throw new Error(parsed.error.issues[0]?.message || "Invalid custom field definition");
        }
        const d = parsed.data;
        const [inserted] = await db
            .insert(customFieldDefinitions)
            .values({
                tenantId,
                entityType: d.entityType,
                fieldKey: d.fieldKey,
                label: d.label,
                fieldType: d.fieldType,
                options: d.fieldType === "select" ? d.options : [],
                isRequired: d.isRequired,
                orderIndex: d.orderIndex,
            })
            .returning();

        return mapDef(inserted);
    }

    static async updateDefinition(
        tenantId: string,
        id: string,
        input: Partial<{ label: string; options: string[]; isRequired: boolean; orderIndex: number }>
    ): Promise<CustomFieldDef> {
        const [updated] = await db
            .update(customFieldDefinitions)
            .set({
                ...(input.label !== undefined ? { label: input.label.trim() } : {}),
                ...(input.options !== undefined ? { options: input.options } : {}),
                ...(input.isRequired !== undefined ? { isRequired: input.isRequired } : {}),
                ...(input.orderIndex !== undefined ? { orderIndex: input.orderIndex } : {}),
                updatedAt: new Date(),
            })
            .where(and(eq(customFieldDefinitions.id, id), eq(customFieldDefinitions.tenantId, tenantId)))
            .returning();

        if (!updated) throw new Error("Custom field not found or access denied");
        return mapDef(updated);
    }

    static async deleteDefinition(tenantId: string, id: string): Promise<void> {
        const [deleted] = await db
            .delete(customFieldDefinitions)
            .where(and(eq(customFieldDefinitions.id, id), eq(customFieldDefinitions.tenantId, tenantId)))
            .returning({ id: customFieldDefinitions.id });
        if (!deleted) throw new Error("Custom field not found or access denied");
    }

    static async getEntityValues(
        tenantId: string,
        entityType: CustomFieldEntityType,
        entityId: string
    ): Promise<Record<string, string>> {
        const rows = await db
            .select({
                fieldDefinitionId: customFieldValues.fieldDefinitionId,
                value: customFieldValues.value,
            })
            .from(customFieldValues)
            .where(
                and(
                    eq(customFieldValues.tenantId, tenantId),
                    eq(customFieldValues.entityType, entityType),
                    eq(customFieldValues.entityId, entityId)
                )
            );

        const map: Record<string, string> = {};
        for (const r of rows) {
            map[r.fieldDefinitionId] = r.value ?? "";
        }
        return map;
    }

    static async saveEntityValues(
        tenantId: string,
        entityType: CustomFieldEntityType,
        entityId: string,
        values: Record<string, string | null | undefined>
    ): Promise<void> {
        const entries = Object.entries(values);
        if (entries.length === 0) return;

        // Restrict updates strictly to definitions belonging to this tenant and entityType
        const defs = await this.listDefinitions(tenantId, entityType);
        const validIds = new Set(defs.map((d) => d.id));

        for (const [defId, rawVal] of entries) {
            if (!validIds.has(defId)) continue;
            const value = rawVal === null || rawVal === undefined ? "" : String(rawVal);

            await db
                .insert(customFieldValues)
                .values({
                    tenantId,
                    fieldDefinitionId: defId,
                    entityType,
                    entityId,
                    value,
                })
                .onConflictDoUpdate({
                    target: [customFieldValues.fieldDefinitionId, customFieldValues.entityId],
                    set: {
                        value,
                        updatedAt: new Date(),
                    },
                });
        }
    }
}
