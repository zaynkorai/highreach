import { inngest } from "@/lib/inngest/client";
import { db, contacts } from "@/lib/db";
import { and, isNotNull, sql } from "drizzle-orm";

/**
 * Daily cron checking contacts whose date_of_birth matches today's UTC month/day.
 * Emits `contact.birthday` events for published workflow triggers.
 */
export const contactBirthdayDispatch = inngest.createFunction(
    { id: "contact-birthday-dispatch" },
    { cron: "0 9 * * *" },
    async ({ step }) => {
        const now = new Date();
        const month = now.getUTCMonth() + 1;
        const day = now.getUTCDate();

        const matches = await step.run("find-birthday-contacts", async () => {
            return await db
                .select({
                    id: contacts.id,
                    tenantId: contacts.tenantId,
                    firstName: contacts.firstName,
                    lastName: contacts.lastName,
                    dateOfBirth: contacts.dateOfBirth,
                })
                .from(contacts)
                .where(
                    and(
                        isNotNull(contacts.dateOfBirth),
                        sql`EXTRACT(MONTH FROM ${contacts.dateOfBirth}) = ${month}`,
                        sql`EXTRACT(DAY FROM ${contacts.dateOfBirth}) = ${day}`
                    )
                );
        });

        if (matches.length === 0) {
            return { matched: 0, month, day };
        }

        await step.sendEvent(
            "emit-birthday-events",
            matches.map((c) => ({
                name: "contact.birthday" as const,
                data: {
                    contact_id: c.id,
                    tenant_id: c.tenantId,
                    first_name: c.firstName,
                    last_name: c.lastName,
                    date_of_birth: String(c.dateOfBirth),
                },
            }))
        );

        return { matched: matches.length, month, day };
    }
);
