import { db, companies, contacts } from "@/lib/db";
import { and, asc, eq, ilike, or, sql } from "drizzle-orm";
import { companySchema } from "@/lib/validations/crm";
import type { CompanyRecord } from "@/types/crm";

export class CompanyService {
    static async listCompanies(tenantId: string, search?: string): Promise<CompanyRecord[]> {
        const conditions = [eq(companies.tenantId, tenantId)];
        if (search && search.trim()) {
            const pattern = `%${search.trim()}%`;
            const searchCond = or(
                ilike(companies.name, pattern),
                ilike(companies.domain, pattern),
                ilike(companies.industry, pattern),
                ilike(companies.email, pattern)
            );
            if (searchCond) conditions.push(searchCond);
        }

        const rows = await db
            .select({
                company: companies,
                contactsCount: sql<number>`count(${contacts.id})::int`,
            })
            .from(companies)
            .leftJoin(contacts, and(eq(contacts.companyId, companies.id), eq(contacts.tenantId, tenantId)))
            .where(and(...conditions))
            .groupBy(companies.id)
            .orderBy(asc(companies.name));

        return rows.map(({ company: c, contactsCount }) => ({
            id: c.id,
            tenant_id: c.tenantId,
            name: c.name,
            domain: c.domain,
            website: c.website,
            industry: c.industry,
            phone: c.phone,
            email: c.email,
            address: c.address,
            notes: c.notes,
            contacts_count: Number(contactsCount || 0),
            created_at: c.createdAt.toISOString(),
            updated_at: c.updatedAt.toISOString(),
        }));
    }

    static async getCompanyOptions(tenantId: string): Promise<Array<{ id: string; name: string }>> {
        return await db
            .select({ id: companies.id, name: companies.name })
            .from(companies)
            .where(eq(companies.tenantId, tenantId))
            .orderBy(asc(companies.name));
    }

    static async getCompanyContacts(tenantId: string, companyId: string) {
        return await db
            .select({
                id: contacts.id,
                firstName: contacts.firstName,
                lastName: contacts.lastName,
                email: contacts.email,
                phone: contacts.phone,
            })
            .from(contacts)
            .where(and(eq(contacts.tenantId, tenantId), eq(contacts.companyId, companyId)))
            .orderBy(asc(contacts.firstName));
    }

    static async createCompany(tenantId: string, input: unknown): Promise<CompanyRecord> {
        const parsed = companySchema.safeParse(input);
        if (!parsed.success) {
            throw new Error(parsed.error.issues[0]?.message || "Invalid company data");
        }
        const d = parsed.data;
        const [inserted] = await db
            .insert(companies)
            .values({
                tenantId,
                name: d.name,
                domain: d.domain || null,
                website: d.website || null,
                industry: d.industry || null,
                phone: d.phone || null,
                email: d.email || null,
                address: d.address || null,
                notes: d.notes || null,
            })
            .returning();

        return {
            id: inserted.id,
            tenant_id: inserted.tenantId,
            name: inserted.name,
            domain: inserted.domain,
            website: inserted.website,
            industry: inserted.industry,
            phone: inserted.phone,
            email: inserted.email,
            address: inserted.address,
            notes: inserted.notes,
            contacts_count: 0,
            created_at: inserted.createdAt.toISOString(),
            updated_at: inserted.updatedAt.toISOString(),
        };
    }

    static async updateCompany(tenantId: string, companyId: string, input: unknown): Promise<CompanyRecord> {
        const parsed = companySchema.safeParse(input);
        if (!parsed.success) {
            throw new Error(parsed.error.issues[0]?.message || "Invalid company data");
        }
        const d = parsed.data;
        const [updated] = await db
            .update(companies)
            .set({
                name: d.name,
                domain: d.domain || null,
                website: d.website || null,
                industry: d.industry || null,
                phone: d.phone || null,
                email: d.email || null,
                address: d.address || null,
                notes: d.notes || null,
                updatedAt: new Date(),
            })
            .where(and(eq(companies.id, companyId), eq(companies.tenantId, tenantId)))
            .returning();

        if (!updated) throw new Error("Company not found or access denied");

        return {
            id: updated.id,
            tenant_id: updated.tenantId,
            name: updated.name,
            domain: updated.domain,
            website: updated.website,
            industry: updated.industry,
            phone: updated.phone,
            email: updated.email,
            address: updated.address,
            notes: updated.notes,
            created_at: updated.createdAt.toISOString(),
            updated_at: updated.updatedAt.toISOString(),
        };
    }

    static async deleteCompany(tenantId: string, companyId: string): Promise<void> {
        const [deleted] = await db
            .delete(companies)
            .where(and(eq(companies.id, companyId), eq(companies.tenantId, tenantId)))
            .returning({ id: companies.id });
        if (!deleted) throw new Error("Company not found or access denied");
    }
}
