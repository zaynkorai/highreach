import { db, tasks, contacts, opportunities, users, contactActivities } from "@/lib/db";
import { and, asc, desc, eq, ilike, lt, ne, or } from "drizzle-orm";
import { createTaskSchema, updateTaskSchema } from "@/lib/validations/crm";
import type { TaskItem, TaskPriority, TaskStatus } from "@/types/crm";

export interface GetTasksOptions {
    status?: TaskStatus | "all" | "overdue";
    priority?: TaskPriority | "all";
    assignedTo?: string | "all" | "me";
    contactId?: string;
    search?: string;
    currentUserId?: string;
}

function mapTaskRow(row: {
    task: typeof tasks.$inferSelect;
    contactFirstName: string | null;
    contactLastName: string | null;
    opportunityTitle: string | null;
    assigneeName: string | null;
    assigneeEmail: string | null;
}): TaskItem {
    const t = row.task;
    const contactName = row.contactFirstName
        ? `${row.contactFirstName}${row.contactLastName ? ` ${row.contactLastName}` : ""}`
        : null;
    return {
        id: t.id,
        tenant_id: t.tenantId,
        contact_id: t.contactId,
        contact_name: contactName,
        opportunity_id: t.opportunityId,
        opportunity_title: row.opportunityTitle,
        assigned_to: t.assignedTo,
        assigned_to_name: row.assigneeName || row.assigneeEmail || null,
        title: t.title,
        description: t.description,
        status: (t.status || "pending") as TaskStatus,
        priority: (t.priority || "medium") as TaskPriority,
        due_date: t.dueDate ? t.dueDate.toISOString() : null,
        completed_at: t.completedAt ? t.completedAt.toISOString() : null,
        created_by: t.createdBy,
        created_at: t.createdAt.toISOString(),
        updated_at: t.updatedAt.toISOString(),
    };
}

export class TaskService {
    static async getTasks(tenantId: string, options?: GetTasksOptions): Promise<TaskItem[]> {
        const conditions = [eq(tasks.tenantId, tenantId)];

        if (options?.status === "overdue") {
            conditions.push(ne(tasks.status, "completed"));
            conditions.push(lt(tasks.dueDate, new Date()));
        } else if (options?.status && options.status !== "all") {
            conditions.push(eq(tasks.status, options.status));
        }

        if (options?.priority && options.priority !== "all") {
            conditions.push(eq(tasks.priority, options.priority));
        }

        if (options?.assignedTo === "me" && options.currentUserId) {
            conditions.push(eq(tasks.assignedTo, options.currentUserId));
        } else if (options?.assignedTo && options.assignedTo !== "all" && options.assignedTo !== "me") {
            conditions.push(eq(tasks.assignedTo, options.assignedTo));
        }

        if (options?.contactId) {
            conditions.push(eq(tasks.contactId, options.contactId));
        }

        if (options?.search && options.search.trim()) {
            const pattern = `%${options.search.trim()}%`;
            const searchCond = or(
                ilike(tasks.title, pattern),
                ilike(tasks.description, pattern)
            );
            if (searchCond) conditions.push(searchCond);
        }

        const rows = await db
            .select({
                task: tasks,
                contactFirstName: contacts.firstName,
                contactLastName: contacts.lastName,
                opportunityTitle: opportunities.title,
                assigneeName: users.fullName,
                assigneeEmail: users.email,
            })
            .from(tasks)
            .leftJoin(contacts, eq(tasks.contactId, contacts.id))
            .leftJoin(opportunities, eq(tasks.opportunityId, opportunities.id))
            .leftJoin(users, eq(tasks.assignedTo, users.id))
            .where(and(...conditions))
            .orderBy(asc(tasks.dueDate), desc(tasks.createdAt));

        return rows.map(mapTaskRow);
    }

    static async createTask(
        tenantId: string,
        userId: string,
        input: unknown
    ): Promise<TaskItem> {
        const parsed = createTaskSchema.safeParse(input);
        if (!parsed.success) {
            throw new Error(parsed.error.issues[0]?.message || "Invalid task data");
        }

        const d = parsed.data;
        const contactId = d.contactId || null;
        const opportunityId = d.opportunityId || null;
        const assignedTo = d.assignedTo || null;
        const dueDate = d.dueDate ? new Date(d.dueDate) : null;

        if (contactId) {
            const [contact] = await db
                .select({ id: contacts.id })
                .from(contacts)
                .where(and(eq(contacts.id, contactId), eq(contacts.tenantId, tenantId)))
                .limit(1);
            if (!contact) throw new Error("Contact not found");
        }

        if (opportunityId) {
            const [opp] = await db
                .select({ id: opportunities.id })
                .from(opportunities)
                .where(and(eq(opportunities.id, opportunityId), eq(opportunities.tenantId, tenantId)))
                .limit(1);
            if (!opp) throw new Error("Opportunity not found");
        }

        const [inserted] = await db
            .insert(tasks)
            .values({
                tenantId,
                contactId,
                opportunityId,
                assignedTo,
                title: d.title,
                description: d.description || null,
                status: d.status || "pending",
                priority: d.priority || "medium",
                dueDate: dueDate && !Number.isNaN(dueDate.getTime()) ? dueDate : null,
                completedAt: d.status === "completed" ? new Date() : null,
                createdBy: userId,
            })
            .returning();

        if (contactId) {
            await db.insert(contactActivities).values({
                contactId,
                tenantId,
                type: "system",
                content: `Task created: ${d.title}`,
                metadata: { task_id: inserted.id, priority: inserted.priority },
                createdBy: userId,
            });
        }

        return {
            id: inserted.id,
            tenant_id: inserted.tenantId,
            contact_id: inserted.contactId,
            opportunity_id: inserted.opportunityId,
            assigned_to: inserted.assignedTo,
            title: inserted.title,
            description: inserted.description,
            status: inserted.status as TaskStatus,
            priority: inserted.priority as TaskPriority,
            due_date: inserted.dueDate ? inserted.dueDate.toISOString() : null,
            completed_at: inserted.completedAt ? inserted.completedAt.toISOString() : null,
            created_by: inserted.createdBy,
            created_at: inserted.createdAt.toISOString(),
            updated_at: inserted.updatedAt.toISOString(),
        };
    }

    static async updateTask(
        tenantId: string,
        taskId: string,
        input: unknown
    ): Promise<TaskItem> {
        const parsed = updateTaskSchema.safeParse(input);
        if (!parsed.success) {
            throw new Error(parsed.error.issues[0]?.message || "Invalid task update");
        }

        const d = parsed.data;
        const updates: Partial<typeof tasks.$inferInsert> = {
            updatedAt: new Date(),
        };

        if (d.title !== undefined) updates.title = d.title;
        if (d.description !== undefined) updates.description = d.description || null;
        if (d.contactId !== undefined) updates.contactId = d.contactId || null;
        if (d.opportunityId !== undefined) updates.opportunityId = d.opportunityId || null;
        if (d.assignedTo !== undefined) updates.assignedTo = d.assignedTo || null;
        if (d.priority !== undefined) updates.priority = d.priority;
        if (d.dueDate !== undefined) {
            const parsedDate = d.dueDate ? new Date(d.dueDate) : null;
            updates.dueDate = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null;
        }
        if (d.status !== undefined) {
            updates.status = d.status;
            updates.completedAt = d.status === "completed" ? new Date() : null;
        }

        const [updated] = await db
            .update(tasks)
            .set(updates)
            .where(and(eq(tasks.id, taskId), eq(tasks.tenantId, tenantId)))
            .returning();

        if (!updated) {
            throw new Error("Task not found or access denied");
        }

        return {
            id: updated.id,
            tenant_id: updated.tenantId,
            contact_id: updated.contactId,
            opportunity_id: updated.opportunityId,
            assigned_to: updated.assignedTo,
            title: updated.title,
            description: updated.description,
            status: updated.status as TaskStatus,
            priority: updated.priority as TaskPriority,
            due_date: updated.dueDate ? updated.dueDate.toISOString() : null,
            completed_at: updated.completedAt ? updated.completedAt.toISOString() : null,
            created_by: updated.createdBy,
            created_at: updated.createdAt.toISOString(),
            updated_at: updated.updatedAt.toISOString(),
        };
    }

    static async deleteTask(tenantId: string, taskId: string): Promise<void> {
        const [deleted] = await db
            .delete(tasks)
            .where(and(eq(tasks.id, taskId), eq(tasks.tenantId, tenantId)))
            .returning({ id: tasks.id });

        if (!deleted) {
            throw new Error("Task not found or access denied");
        }
    }

    static async getTenantMembersForAssignment(tenantId: string) {
        return await db
            .select({
                id: users.id,
                name: users.fullName,
                email: users.email,
            })
            .from(users)
            .where(eq(users.tenantId, tenantId))
            .orderBy(asc(users.email));
    }
}
