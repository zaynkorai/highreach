"use server";

import { revalidatePath } from "next/cache";
import { withPermission } from "@/lib/actions/action-handler";
import { TaskService, type GetTasksOptions } from "@/lib/services/task.service";
import type { TaskStatus } from "@/types/crm";

function revalidateTasks() {
    revalidatePath("/dashboard/tasks");
    revalidatePath("/dashboard/pipelines/contacts");
}

export async function listTasks(options?: GetTasksOptions) {
    return await withPermission("contacts.read", async (session) => {
        return await TaskService.getTasks(session.tenantId, {
            ...options,
            currentUserId: session.user.id,
        });
    });
}

export async function createTask(data: Record<string, unknown>) {
    return await withPermission("contacts.write", async (session) => {
        const task = await TaskService.createTask(session.tenantId, session.user.id, data);
        revalidateTasks();
        return task;
    });
}

export async function updateTask(id: string, data: Record<string, unknown>) {
    return await withPermission("contacts.write", async (session) => {
        const task = await TaskService.updateTask(session.tenantId, id, data);
        revalidateTasks();
        return task;
    });
}

export async function toggleTaskStatus(id: string, nextStatus: TaskStatus) {
    return await withPermission("contacts.write", async (session) => {
        const task = await TaskService.updateTask(session.tenantId, id, { status: nextStatus });
        revalidateTasks();
        return task;
    });
}

export async function deleteTask(id: string) {
    return await withPermission("contacts.write", async (session) => {
        await TaskService.deleteTask(session.tenantId, id);
        revalidateTasks();
        return { deleted: true };
    });
}
