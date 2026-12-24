import { redirect } from "next/navigation";
import { getSessionWithRole } from "@/lib/auth/session";
import { CompanyService } from "@/lib/services/company.service";
import { CompaniesClient } from "./components/companies-client";

export default async function CompaniesPage() {
    const session = await getSessionWithRole();
    if (!session) redirect("/login");

    const companies = await CompanyService.listCompanies(session.tenantId);
    return <CompaniesClient initialCompanies={companies} />;
}
