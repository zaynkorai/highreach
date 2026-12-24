import { NextResponse } from "next/server";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { getSessionWithRole } from "@/lib/auth/session";
import { hasPermission } from "@/lib/rbac/permissions";
import {
    db,
    contacts,
    companies,
    opportunities,
    conversations,
    appointments,
    tasks,
} from "@/lib/db";
import type { GlobalSearchResult } from "@/types/crm";

export async function GET(req: Request) {
    const session = await getSessionWithRole();
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const query = (searchParams.get("q") || "").trim();
    if (query.length < 2) {
        return NextResponse.json({ results: [] });
    }

    const pattern = `%${query}%`;
    const tenantId = session.tenantId;
    const results: GlobalSearchResult[] = [];

    const queries: Array<Promise<void>> = [];

    if (hasPermission(session.role, "contacts.read")) {
        queries.push(
            db
                .select({
                    id: contacts.id,
                    firstName: contacts.firstName,
                    lastName: contacts.lastName,
                    email: contacts.email,
                    phone: contacts.phone,
                })
                .from(contacts)
                .where(
                    and(
                        eq(contacts.tenantId, tenantId),
                        or(
                            ilike(contacts.firstName, pattern),
                            ilike(contacts.lastName, pattern),
                            ilike(contacts.email, pattern),
                            ilike(contacts.phone, pattern)
                        )
                    )
                )
                .limit(5)
                .then((rows) => {
                    for (const c of rows) {
                        const name = `${c.firstName}${c.lastName ? ` ${c.lastName}` : ""}`;
                        results.push({
                            id: `contact-${c.id}`,
                            type: "contact",
                            title: name,
                            subtitle: c.email || c.phone || "Contact",
                            href: `/dashboard/pipelines/contacts?q=${encodeURIComponent(c.email || c.firstName)}`,
                        });
                    }
                })
        );

        queries.push(
            db
                .select({
                    id: companies.id,
                    name: companies.name,
                    domain: companies.domain,
                    industry: companies.industry,
                })
                .from(companies)
                .where(
                    and(
                        eq(companies.tenantId, tenantId),
                        or(ilike(companies.name, pattern), ilike(companies.domain, pattern))
                    )
                )
                .limit(4)
                .then((rows) => {
                    for (const co of rows) {
                        results.push({
                            id: `company-${co.id}`,
                            type: "company",
                            title: co.name,
                            subtitle: co.domain || co.industry || "Company",
                            href: "/dashboard/pipelines/companies",
                        });
                    }
                })
        );

        queries.push(
            db
                .select({
                    id: tasks.id,
                    title: tasks.title,
                    status: tasks.status,
                    priority: tasks.priority,
                })
                .from(tasks)
                .where(
                    and(
                        eq(tasks.tenantId, tenantId),
                        or(ilike(tasks.title, pattern), ilike(tasks.description, pattern))
                    )
                )
                .orderBy(desc(tasks.createdAt))
                .limit(4)
                .then((rows) => {
                    for (const t of rows) {
                        results.push({
                            id: `task-${t.id}`,
                            type: "task",
                            title: t.title,
                            subtitle: `${t.priority} · ${t.status.replace("_", " ")}`,
                            href: "/dashboard/tasks",
                        });
                    }
                })
        );
    }

    if (hasPermission(session.role, "pipelines.read")) {
        queries.push(
            db
                .select({
                    id: opportunities.id,
                    title: opportunities.title,
                    value: opportunities.value,
                    status: opportunities.status,
                })
                .from(opportunities)
                .where(and(eq(opportunities.tenantId, tenantId), ilike(opportunities.title, pattern)))
                .orderBy(desc(opportunities.createdAt))
                .limit(5)
                .then((rows) => {
                    for (const o of rows) {
                        results.push({
                            id: `deal-${o.id}`,
                            type: "deal",
                            title: o.title,
                            subtitle: `$${Number(o.value || 0).toLocaleString()} · ${o.status}`,
                            href: "/dashboard/pipelines",
                        });
                    }
                })
        );
    }

    if (hasPermission(session.role, "conversations.read")) {
        queries.push(
            db
                .select({
                    id: conversations.id,
                    preview: conversations.lastMessagePreview,
                    firstName: contacts.firstName,
                    lastName: contacts.lastName,
                    channel: conversations.channel,
                })
                .from(conversations)
                .innerJoin(contacts, eq(conversations.contactId, contacts.id))
                .where(
                    and(
                        eq(conversations.tenantId, tenantId),
                        or(
                            ilike(conversations.lastMessagePreview, pattern),
                            ilike(contacts.firstName, pattern),
                            ilike(contacts.lastName, pattern)
                        )
                    )
                )
                .orderBy(desc(conversations.lastMessageAt))
                .limit(4)
                .then((rows) => {
                    for (const conv of rows) {
                        results.push({
                            id: `conv-${conv.id}`,
                            type: "conversation",
                            title: `${conv.firstName}${conv.lastName ? ` ${conv.lastName}` : ""}`,
                            subtitle: conv.preview || `${conv.channel || "sms"} conversation`,
                            href: `/dashboard/inbox?conversationId=${conv.id}`,
                        });
                    }
                })
        );
    }

    if (hasPermission(session.role, "calendars.read")) {
        queries.push(
            db
                .select({
                    id: appointments.id,
                    startTime: appointments.startTime,
                    status: appointments.status,
                    firstName: contacts.firstName,
                    lastName: contacts.lastName,
                    calendarId: appointments.calendarId,
                })
                .from(appointments)
                .innerJoin(contacts, eq(appointments.contactId, contacts.id))
                .where(
                    and(
                        eq(appointments.tenantId, tenantId),
                        or(
                            ilike(contacts.firstName, pattern),
                            ilike(contacts.lastName, pattern),
                            ilike(appointments.notes, pattern)
                        )
                    )
                )
                .orderBy(desc(appointments.startTime))
                .limit(4)
                .then((rows) => {
                    for (const appt of rows) {
                        results.push({
                            id: `appt-${appt.id}`,
                            type: "appointment",
                            title: `${appt.firstName}${appt.lastName ? ` ${appt.lastName}` : ""} · Appointment`,
                            subtitle: `${new Date(appt.startTime).toLocaleDateString()} · ${appt.status}`,
                            href: `/dashboard/calendars/${appt.calendarId}`,
                        });
                    }
                })
        );
    }

    await Promise.all(queries);
    return NextResponse.json({ results });
}
