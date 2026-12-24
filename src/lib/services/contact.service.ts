import {
    db,
    contacts,
    companies,
    contactActivities,
    contactViews,
    conversations,
    formSubmissions,
    opportunities,
    appointments,
    reviews,
    tasks,
    agentRuns,
    customFieldValues,
} from "@/lib/db";
import { eq, inArray, desc, asc, and, sql, count, ilike, or } from "drizzle-orm";
import { inngest } from "@/lib/inngest/client";
import { parse } from "csv-parse/sync";
import { contactSchema } from "@/lib/validations/contact";
import { computeDndChanges, findDuplicateGroups } from "@/lib/crm/contact-utils";
import type {
    Contact,
    CreateContactDTO,
    UpdateContactDTO,
    ContactView,
    GetContactsOptions,
    PaginatedContacts,
    DuplicateGroup,
} from "@/types/contact";

function mapContactRow(c: typeof contacts.$inferSelect, companyName?: string | null): Contact {
    return {
        id: c.id,
        tenant_id: c.tenantId,
        company_id: c.companyId,
        company_name: companyName ?? null,
        first_name: c.firstName,
        last_name: c.lastName,
        email: c.email,
        phone: c.phone,
        date_of_birth: c.dateOfBirth ? String(c.dateOfBirth) : null,
        dnd_sms: c.dndSms,
        dnd_email: c.dndEmail,
        dnd_call: c.dndCall,
        dnd_all: c.dndAll,
        dnd_settings: (c.dndSettings || {}) as Record<string, unknown>,
        tags: c.tags || [],
        source: c.source,
        notes: c.notes,
        created_at: c.createdAt.toISOString(),
        updated_at: c.updatedAt.toISOString(),
    };
}

function buildContactWhereClause(tenantId: string, options?: GetContactsOptions) {
    const conditions = [eq(contacts.tenantId, tenantId)];

    if (options?.search && options.search.trim()) {
        const pattern = `%${options.search.trim()}%`;
        const searchCondition = or(
            ilike(contacts.firstName, pattern),
            ilike(contacts.lastName, pattern),
            ilike(contacts.email, pattern),
            ilike(contacts.phone, pattern)
        );
        if (searchCondition) {
            conditions.push(searchCondition);
        }
    }

    if (options?.tag && options.tag.trim()) {
        conditions.push(sql`${options.tag.trim()} = ANY(${contacts.tags})`);
    }

    if (options?.source && options.source.trim() && options.source !== "all") {
        conditions.push(eq(contacts.source, options.source.trim()));
    }

    if (options?.companyId && options.companyId !== "all") {
        conditions.push(eq(contacts.companyId, options.companyId));
    }

    if (options?.dnd === "any") {
        const dndAny = or(
            eq(contacts.dndAll, true),
            eq(contacts.dndSms, true),
            eq(contacts.dndEmail, true),
            eq(contacts.dndCall, true)
        );
        if (dndAny) conditions.push(dndAny);
    } else if (options?.dnd === "sms") {
        const cond = or(eq(contacts.dndAll, true), eq(contacts.dndSms, true));
        if (cond) conditions.push(cond);
    } else if (options?.dnd === "email") {
        const cond = or(eq(contacts.dndAll, true), eq(contacts.dndEmail, true));
        if (cond) conditions.push(cond);
    } else if (options?.dnd === "call") {
        const cond = or(eq(contacts.dndAll, true), eq(contacts.dndCall, true));
        if (cond) conditions.push(cond);
    } else if (options?.dnd === "all") {
        conditions.push(eq(contacts.dndAll, true));
    } else if (options?.dnd === "none") {
        conditions.push(
            eq(contacts.dndAll, false),
            eq(contacts.dndSms, false),
            eq(contacts.dndEmail, false),
            eq(contacts.dndCall, false)
        );
    }

    return and(...conditions);
}

export class ContactService {
    static async createContact(tenantId: string, data: CreateContactDTO): Promise<Contact> {
        const validatedFields = contactSchema.safeParse({
            firstName: data.first_name,
            lastName: data.last_name || "",
            email: data.email || "",
            phone: data.phone || "",
            tags: data.tags || [],
            source: data.source || "manual",
            companyId: data.company_id || null,
            dateOfBirth: data.date_of_birth || null,
            dndSms: data.dnd_sms ?? false,
            dndEmail: data.dnd_email ?? false,
            dndCall: data.dnd_call ?? false,
            dndAll: data.dnd_all ?? false,
            notes: data.notes ?? null,
        });

        if (!validatedFields.success) {
            throw new Error(`Validation failed: ${JSON.stringify(validatedFields.error.flatten())}`);
        }

        const v = validatedFields.data;
        const [inserted] = await db
            .insert(contacts)
            .values({
                tenantId,
                companyId: v.companyId || null,
                firstName: v.firstName,
                lastName: v.lastName || null,
                email: v.email || null,
                phone: v.phone || null,
                dateOfBirth: v.dateOfBirth || null,
                dndSms: v.dndSms ?? false,
                dndEmail: v.dndEmail ?? false,
                dndCall: v.dndCall ?? false,
                dndAll: v.dndAll ?? false,
                source: v.source || "manual",
                tags: v.tags || [],
                notes: v.notes ?? null,
            })
            .returning();

        if (inserted) {
            try {
                await inngest.send({
                    name: "contact.created",
                    data: {
                        contact_id: inserted.id,
                        tenant_id: tenantId,
                        source: inserted.source || "manual",
                    },
                });
            } catch (err) {
                console.warn("Inngest send error:", err);
            }
        }

        return mapContactRow(inserted);
    }

    static async updateContact(tenantId: string, contactId: string, data: UpdateContactDTO) {
        const validatedFields = contactSchema.safeParse({
            firstName: data.first_name,
            lastName: data.last_name || "",
            email: data.email || "",
            phone: data.phone || "",
            tags: data.tags || [],
            source: data.source || "manual",
            companyId: data.company_id || null,
            dateOfBirth: data.date_of_birth || null,
            dndSms: data.dnd_sms,
            dndEmail: data.dnd_email,
            dndCall: data.dnd_call,
            dndAll: data.dnd_all,
            notes: data.notes,
        });

        if (!validatedFields.success) {
            throw new Error(`Validation failed: ${JSON.stringify(validatedFields.error.flatten())}`);
        }

        const [existing] = await db
            .select({
                tags: contacts.tags,
                dndSms: contacts.dndSms,
                dndEmail: contacts.dndEmail,
                dndCall: contacts.dndCall,
                dndAll: contacts.dndAll,
            })
            .from(contacts)
            .where(and(eq(contacts.id, contactId), eq(contacts.tenantId, tenantId)))
            .limit(1);

        if (!existing) {
            throw new Error("Contact not found or access denied");
        }

        const v = validatedFields.data;
        const nextDnd = {
            dndSms: v.dndSms ?? existing.dndSms,
            dndEmail: v.dndEmail ?? existing.dndEmail,
            dndCall: v.dndCall ?? existing.dndCall,
            dndAll: v.dndAll ?? existing.dndAll,
        };

        const [updated] = await db
            .update(contacts)
            .set({
                firstName: v.firstName,
                lastName: v.lastName || null,
                email: v.email || null,
                phone: v.phone || null,
                companyId: data.company_id !== undefined ? v.companyId || null : undefined,
                dateOfBirth: data.date_of_birth !== undefined ? v.dateOfBirth || null : undefined,
                dndSms: nextDnd.dndSms,
                dndEmail: nextDnd.dndEmail,
                dndCall: nextDnd.dndCall,
                dndAll: nextDnd.dndAll,
                notes: data.notes !== undefined ? v.notes ?? null : undefined,
                tags: v.tags,
                source: v.source,
                updatedAt: new Date(),
            })
            .where(and(eq(contacts.id, contactId), eq(contacts.tenantId, tenantId)))
            .returning();

        if (!updated) {
            throw new Error("Contact not found or access denied");
        }

        // Emit tag added/removed events
        if (v.tags) {
            const oldTags: string[] = existing.tags || [];
            const newTags: string[] = v.tags || [];
            const added = newTags.filter((t) => !oldTags.includes(t));
            const removed = oldTags.filter((t) => !newTags.includes(t));

            for (const tag of added) {
                await inngest
                    .send({
                        name: "contact.tag_added",
                        data: { contact_id: updated.id, tenant_id: tenantId, tag },
                    })
                    .catch((err) => console.warn("Inngest send error in tag_added:", err));
            }

            for (const tag of removed) {
                await inngest
                    .send({
                        name: "contact.tag_removed",
                        data: { contact_id: updated.id, tenant_id: tenantId, tag },
                    })
                    .catch((err) => console.warn("Inngest send error in tag_removed:", err));
            }
        }

        // Emit per-channel DND change events
        const dndChanges = computeDndChanges(existing, nextDnd);
        for (const change of dndChanges) {
            await inngest
                .send({
                    name: "contact.dnd_changed",
                    data: {
                        contact_id: updated.id,
                        tenant_id: tenantId,
                        channel: change.channel,
                        enabled: change.enabled,
                        source: "manual_update",
                    },
                })
                .catch((err) => console.warn("Inngest send error in dnd_changed:", err));
        }

        return mapContactRow(updated);
    }

    static async deleteContact(tenantId: string, contactId: string) {
        const [deleted] = await db
            .delete(contacts)
            .where(and(eq(contacts.id, contactId), eq(contacts.tenantId, tenantId)))
            .returning({ id: contacts.id });

        if (!deleted) {
            throw new Error("Contact not found or access denied");
        }
        return deleted;
    }

    static async bulkDeleteContacts(tenantId: string, ids: string[]) {
        if (!ids.length) return { count: 0 };
        const deleted = await db
            .delete(contacts)
            .where(and(inArray(contacts.id, ids), eq(contacts.tenantId, tenantId)))
            .returning({ id: contacts.id });
        return { count: deleted.length };
    }

    static async bulkAddTags(tenantId: string, ids: string[], tags: string[]) {
        if (!ids.length || !tags.length) return;

        const tagArray = sql`ARRAY[${sql.join(tags.map((t) => sql`${t}`), sql`, `)}]::text[]`;

        await db
            .update(contacts)
            .set({
                tags: sql`ARRAY(SELECT DISTINCT unnest(array_cat(COALESCE(${contacts.tags}, ARRAY[]::text[]), ${tagArray})))`,
                updatedAt: new Date(),
            })
            .where(and(inArray(contacts.id, ids), eq(contacts.tenantId, tenantId)));

        for (const id of ids) {
            for (const tag of tags) {
                await inngest
                    .send({
                        name: "contact.tag_added",
                        data: { contact_id: id, tenant_id: tenantId, tag },
                    })
                    .catch((err) => console.warn("Inngest send error in bulk tag_added:", err));
            }
        }
    }

    static async getContactActivities(tenantId: string, contactId: string) {
        return await db
            .select()
            .from(contactActivities)
            .where(and(eq(contactActivities.contactId, contactId), eq(contactActivities.tenantId, tenantId)))
            .orderBy(desc(contactActivities.createdAt));
    }

    static async createContactActivity(
        tenantId: string,
        contactId: string,
        userId: string,
        type: "note" | "call_log" | "sms" | "email" | "system",
        content: string
    ) {
        const [contact] = await db
            .select({ id: contacts.id })
            .from(contacts)
            .where(and(eq(contacts.id, contactId), eq(contacts.tenantId, tenantId)))
            .limit(1);

        if (!contact) {
            throw new Error("Contact not found or access denied");
        }

        await db.insert(contactActivities).values({
            contactId,
            tenantId,
            type,
            content,
            createdBy: userId,
        });
    }

    static async getContacts(
        tenantId: string,
        options?: GetContactsOptions
    ): Promise<PaginatedContacts> {
        const page = Math.max(1, options?.page ?? 1);
        const limit = Math.min(100, Math.max(1, options?.limit ?? 25));
        const offset = (page - 1) * limit;

        const whereClause = buildContactWhereClause(tenantId, options);

        const [countResult] = await db
            .select({ total: count() })
            .from(contacts)
            .where(whereClause);

        const total = Number(countResult?.total ?? 0);

        const orderByClause =
            options?.sortBy === "name"
                ? options.sortOrder === "desc"
                    ? desc(contacts.firstName)
                    : asc(contacts.firstName)
                : options?.sortBy === "email"
                ? options.sortOrder === "desc"
                    ? desc(contacts.email)
                    : asc(contacts.email)
                : options?.sortBy === "source"
                ? options.sortOrder === "desc"
                    ? desc(contacts.source)
                    : asc(contacts.source)
                : options?.sortOrder === "asc"
                ? asc(contacts.createdAt)
                : desc(contacts.createdAt);

        const rows = await db
            .select({
                contact: contacts,
                companyName: companies.name,
            })
            .from(contacts)
            .leftJoin(companies, and(eq(contacts.companyId, companies.id), eq(companies.tenantId, tenantId)))
            .where(whereClause)
            .orderBy(orderByClause)
            .limit(limit)
            .offset(offset);

        return {
            contacts: rows.map((r) => mapContactRow(r.contact, r.companyName)),
            total,
            page,
            pageSize: limit,
            totalPages: Math.max(1, Math.ceil(total / limit)),
        };
    }

    static async getContactsForExport(
        tenantId: string,
        options?: GetContactsOptions
    ): Promise<Contact[]> {
        const whereClause = buildContactWhereClause(tenantId, options);
        const rows = await db
            .select({
                contact: contacts,
                companyName: companies.name,
            })
            .from(contacts)
            .leftJoin(companies, and(eq(contacts.companyId, companies.id), eq(companies.tenantId, tenantId)))
            .where(whereClause)
            .orderBy(desc(contacts.createdAt))
            .limit(10000);

        return rows.map((r) => mapContactRow(r.contact, r.companyName));
    }

    static async findDuplicates(tenantId: string): Promise<DuplicateGroup[]> {
        const rows = await db
            .select({
                contact: contacts,
                companyName: companies.name,
            })
            .from(contacts)
            .leftJoin(companies, and(eq(contacts.companyId, companies.id), eq(companies.tenantId, tenantId)))
            .where(eq(contacts.tenantId, tenantId))
            .orderBy(asc(contacts.createdAt))
            .limit(5000);

        const mapped = rows.map((r) => mapContactRow(r.contact, r.companyName));
        return findDuplicateGroups(mapped);
    }

    static async mergeContacts(
        tenantId: string,
        userId: string,
        primaryId: string,
        secondaryId: string
    ): Promise<Contact> {
        if (primaryId === secondaryId) {
            throw new Error("Cannot merge a contact with itself");
        }

        return await db.transaction(async (tx) => {
            const [primary] = await tx
                .select()
                .from(contacts)
                .where(and(eq(contacts.id, primaryId), eq(contacts.tenantId, tenantId)))
                .limit(1);

            const [secondary] = await tx
                .select()
                .from(contacts)
                .where(and(eq(contacts.id, secondaryId), eq(contacts.tenantId, tenantId)))
                .limit(1);

            if (!primary || !secondary) {
                throw new Error("One or both contacts not found");
            }

            // Re-point dependent records to the primary contact
            await tx.update(contactActivities).set({ contactId: primaryId }).where(and(eq(contactActivities.contactId, secondaryId), eq(contactActivities.tenantId, tenantId)));
            await tx.update(conversations).set({ contactId: primaryId }).where(and(eq(conversations.contactId, secondaryId), eq(conversations.tenantId, tenantId)));
            await tx.update(formSubmissions).set({ contactId: primaryId }).where(and(eq(formSubmissions.contactId, secondaryId), eq(formSubmissions.tenantId, tenantId)));
            await tx.update(opportunities).set({ contactId: primaryId }).where(and(eq(opportunities.contactId, secondaryId), eq(opportunities.tenantId, tenantId)));
            await tx.update(appointments).set({ contactId: primaryId }).where(and(eq(appointments.contactId, secondaryId), eq(appointments.tenantId, tenantId)));
            await tx.update(reviews).set({ contactId: primaryId }).where(and(eq(reviews.contactId, secondaryId), eq(reviews.tenantId, tenantId)));
            await tx.update(tasks).set({ contactId: primaryId }).where(and(eq(tasks.contactId, secondaryId), eq(tasks.tenantId, tenantId)));
            await tx.update(agentRuns).set({ contactId: primaryId }).where(and(eq(agentRuns.contactId, secondaryId), eq(agentRuns.tenantId, tenantId)));

            // Preserve custom field values from secondary when primary has none
            const primaryFields = await tx
                .select({ fieldDefinitionId: customFieldValues.fieldDefinitionId })
                .from(customFieldValues)
                .where(and(eq(customFieldValues.tenantId, tenantId), eq(customFieldValues.entityType, "contact"), eq(customFieldValues.entityId, primaryId)));
            const existingDefIds = new Set(primaryFields.map((f) => f.fieldDefinitionId));

            const secondaryFields = await tx
                .select()
                .from(customFieldValues)
                .where(and(eq(customFieldValues.tenantId, tenantId), eq(customFieldValues.entityType, "contact"), eq(customFieldValues.entityId, secondaryId)));
            for (const sf of secondaryFields) {
                if (!existingDefIds.has(sf.fieldDefinitionId) && sf.value) {
                    await tx.insert(customFieldValues).values({
                        tenantId,
                        fieldDefinitionId: sf.fieldDefinitionId,
                        entityType: "contact",
                        entityId: primaryId,
                        value: sf.value,
                    }).onConflictDoNothing();
                }
            }
            await tx.delete(customFieldValues).where(and(eq(customFieldValues.tenantId, tenantId), eq(customFieldValues.entityType, "contact"), eq(customFieldValues.entityId, secondaryId)));

            // Merge scalar fields; OR DND flags so opt-outs are never dropped
            const mergedTags = Array.from(new Set([...(primary.tags || []), ...(secondary.tags || [])]));
            const mergedNotes = [primary.notes, secondary.notes].filter(Boolean).join("\n\n") || null;

            const [merged] = await tx
                .update(contacts)
                .set({
                    lastName: primary.lastName || secondary.lastName || null,
                    email: primary.email || secondary.email || null,
                    phone: primary.phone || secondary.phone || null,
                    companyId: primary.companyId || secondary.companyId || null,
                    dateOfBirth: primary.dateOfBirth || secondary.dateOfBirth || null,
                    dndSms: primary.dndSms || secondary.dndSms,
                    dndEmail: primary.dndEmail || secondary.dndEmail,
                    dndCall: primary.dndCall || secondary.dndCall,
                    dndAll: primary.dndAll || secondary.dndAll,
                    tags: mergedTags,
                    notes: mergedNotes,
                    updatedAt: new Date(),
                })
                .where(and(eq(contacts.id, primaryId), eq(contacts.tenantId, tenantId)))
                .returning();

            await tx.insert(contactActivities).values({
                contactId: primaryId,
                tenantId,
                type: "system",
                content: `Merged duplicate contact ${secondary.firstName}${secondary.lastName ? ` ${secondary.lastName}` : ""} (${secondary.email || secondary.phone || secondary.id})`,
                metadata: { merged_from_id: secondaryId },
                createdBy: userId,
            });

            await tx.delete(contacts).where(and(eq(contacts.id, secondaryId), eq(contacts.tenantId, tenantId)));

            return mapContactRow(merged);
        });
    }

    static async getContactViews(tenantId: string): Promise<ContactView[]> {
        const views = await db
            .select()
            .from(contactViews)
            .where(eq(contactViews.tenantId, tenantId))
            .orderBy(asc(contactViews.createdAt));

        return views.map((v) => ({
            id: v.id,
            tenant_id: v.tenantId,
            name: v.name,
            filters: (v.filters || {}) as ContactView["filters"],
            created_at: v.createdAt.toISOString(),
        }));
    }

    static async saveContactView(tenantId: string, userId: string, name: string, filters: unknown): Promise<ContactView> {
        const [inserted] = await db
            .insert(contactViews)
            .values({
                tenantId,
                name,
                filters: (filters || {}) as Record<string, unknown>,
                createdBy: userId,
            })
            .returning();

        return {
            id: inserted.id,
            tenant_id: inserted.tenantId,
            name: inserted.name,
            filters: (inserted.filters || {}) as ContactView["filters"],
            created_at: inserted.createdAt.toISOString(),
        };
    }

    static async deleteContactView(tenantId: string, id: string) {
        await db
            .delete(contactViews)
            .where(and(eq(contactViews.id, id), eq(contactViews.tenantId, tenantId)));
    }

    static async parseAndImportCsv(tenantId: string, csvContent: string) {
        const rawData = parse(csvContent, {
            columns: true,
            skip_empty_lines: true,
            trim: true,
        });

        if (!rawData || (rawData as unknown[]).length === 0) {
            throw new Error("No records found in CSV");
        }

        const failedRows: Array<{ row: number; data: unknown; errors: Record<string, string[] | undefined> }> = [];
        const contactsToInsert: Array<typeof contacts.$inferInsert> = [];

        const rows = rawData as Array<Record<string, string>>;
        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const mappedData = {
                firstName: row["firstName"] || row["First Name"] || row["first name"] || row["first_name"] || row["Name"] || row["name"],
                lastName: row["lastName"] || row["Last Name"] || row["last name"] || row["last_name"] || "",
                email: row["email"] || row["Email"] || row["E-mail"] || "",
                phone: row["phone"] || row["Phone"] || row["Phone Number"] || row["phone_number"] || "",
                dateOfBirth: row["dateOfBirth"] || row["Date of Birth"] || row["date_of_birth"] || row["Birthday"] || row["birthday"] || "",
            };

            const validatedFields = contactSchema.safeParse(mappedData);
            if (validatedFields.success) {
                contactsToInsert.push({
                    tenantId,
                    firstName: validatedFields.data.firstName,
                    lastName: validatedFields.data.lastName || null,
                    email: validatedFields.data.email || null,
                    phone: validatedFields.data.phone || null,
                    dateOfBirth: validatedFields.data.dateOfBirth || null,
                    source: "import",
                    tags: [],
                });
            } else {
                failedRows.push({
                    row: i + 1,
                    data: mappedData,
                    errors: validatedFields.error.flatten().fieldErrors,
                });
            }
        }

        if (contactsToInsert.length > 0) {
            await db.insert(contacts).values(contactsToInsert);
        }

        return {
            successCount: contactsToInsert.length,
            failedCount: failedRows.length,
            details: failedRows.length > 0 ? failedRows : undefined,
        };
    }
}
