import { NextResponse } from "next/server";
import { getSessionWithRole } from "@/lib/auth/session";
import { hasPermission } from "@/lib/rbac/permissions";
import { ContactService } from "@/lib/services/contact.service";
import { contactsToCsv } from "@/lib/crm/contact-utils";
import type { GetContactsOptions } from "@/types/contact";

export async function GET(req: Request) {
    const session = await getSessionWithRole();
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!hasPermission(session.role, "contacts.read")) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const dndParam = searchParams.get("dnd");
    const validDnd = ["any", "sms", "email", "call", "all", "none"];

    const options: GetContactsOptions = {
        search: searchParams.get("q") || undefined,
        tag: searchParams.get("tag") || undefined,
        source: searchParams.get("source") || undefined,
        companyId: searchParams.get("companyId") || undefined,
        dnd: dndParam && validDnd.includes(dndParam) ? (dndParam as GetContactsOptions["dnd"]) : undefined,
    };

    const list = await ContactService.getContactsForExport(session.tenantId, options);
    const csv = contactsToCsv(list);
    const dateStamp = new Date().toISOString().slice(0, 10);

    return new NextResponse(csv, {
        status: 200,
        headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="contacts-${dateStamp}.csv"`,
            "Cache-Control": "no-store",
        },
    });
}
