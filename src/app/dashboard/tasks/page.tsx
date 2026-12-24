import { redirect } from "next/navigation";
import { getSessionWithRole } from "@/lib/auth/session";
import { TaskService } from "@/lib/services/task.service";
import { db, contacts } from "@/lib/db";
import { asc, eq } from "drizzle-orm";
import { TasksClient } from "./components/tasks-client";

export default async function TasksPage() {
    const session = await getSessionWithRole();
    if (!session) {
        redirect("/login");
    }

    const [initialTasks, members, contactOptions] = await Promise.all([
        TaskService.getTasks(session.tenantId, { currentUserId: session.user.id }),
        TaskService.getTenantMembersForAssignment(session.tenantId),
        db
            .select({
                id: contacts.id,
                firstName: contacts.firstName,
                lastName: contacts.lastName,
            })
            .from(contacts)
            .where(eq(contacts.tenantId, session.tenantId))
            .orderBy(asc(contacts.firstName))
            .limit(200),
    ]);

    return (
        <TasksClient
            initialTasks={initialTasks}
            members={members.map((m) => ({
                id: m.id,
                label: m.name?.trim() || m.email,
            }))}
            contacts={contactOptions.map((c) => ({
                id: c.id,
                label: `${c.firstName}${c.lastName ? ` ${c.lastName}` : ""}`,
            }))}
            currentUserId={session.user.id}
        />
    );
}
