"use server";

import { revalidatePath } from "next/cache";
import { withPermission } from "@/lib/actions/action-handler";
import { CompanyService } from "@/lib/services/company.service";

function revalidateCompanies() {
    revalidatePath("/dashboard/pipelines/companies");
    revalidatePath("/dashboard/pipelines/contacts");
}

export async function listCompanyOptions() {
    return await withPermission("contacts.read", async (session) => {
        return await CompanyService.getCompanyOptions(session.tenantId);
    });
}

export async function getCompanyContacts(companyId: string) {
    return await withPermission("contacts.read", async (session) => {
        return await CompanyService.getCompanyContacts(session.tenantId, companyId);
    });
}

export async function createCompany(data: Record<string, unknown>) {
    return await withPermission("contacts.write", async (session) => {
        const company = await CompanyService.createCompany(session.tenantId, data);
        revalidateCompanies();
        return company;
    });
}

export async function updateCompany(id: string, data: Record<string, unknown>) {
    return await withPermission("contacts.write", async (session) => {
        const company = await CompanyService.updateCompany(session.tenantId, id, data);
        revalidateCompanies();
        return company;
    });
}

export async function deleteCompany(id: string) {
    return await withPermission("contacts.delete", async (session) => {
        await CompanyService.deleteCompany(session.tenantId, id);
        revalidateCompanies();
        return { deleted: true };
    });
}
