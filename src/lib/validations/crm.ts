import { z } from "zod";

export const taskStatusSchema = z.enum(["pending", "in_progress", "completed"]);
export const taskPrioritySchema = z.enum(["low", "medium", "high"]);

export const createTaskSchema = z.object({
    title: z.string().trim().min(1, "Task title is required").max(200),
    description: z.string().max(2000).nullable().optional(),
    contactId: z.string().uuid().nullable().optional().or(z.literal("")),
    opportunityId: z.string().uuid().nullable().optional().or(z.literal("")),
    assignedTo: z.string().uuid().nullable().optional().or(z.literal("")),
    status: taskStatusSchema.optional().default("pending"),
    priority: taskPrioritySchema.optional().default("medium"),
    dueDate: z.string().nullable().optional().or(z.literal("")),
});

export const updateTaskSchema = createTaskSchema.partial();

export const companySchema = z.object({
    name: z.string().trim().min(1, "Company name is required").max(160),
    domain: z.string().trim().max(255).nullable().optional().or(z.literal("")),
    website: z
        .string()
        .trim()
        .max(500)
        .refine((v) => !v || /^https?:\/\//i.test(v) || /^[a-z0-9.-]+\.[a-z]{2,}/i.test(v), "Invalid website URL")
        .nullable()
        .optional()
        .or(z.literal("")),
    industry: z.string().trim().max(120).nullable().optional().or(z.literal("")),
    phone: z
        .string()
        .trim()
        .regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format (E.164)")
        .nullable()
        .optional()
        .or(z.literal("")),
    email: z.string().trim().email("Invalid email address").nullable().optional().or(z.literal("")),
    address: z.string().trim().max(500).nullable().optional().or(z.literal("")),
    notes: z.string().max(4000).nullable().optional(),
});

export const customFieldEntitySchema = z.enum(["contact", "opportunity"]);
export const customFieldTypeSchema = z.enum(["text", "number", "date", "boolean", "select", "textarea"]);

export const customFieldDefinitionSchema = z.object({
    entityType: customFieldEntitySchema,
    label: z.string().trim().min(1, "Label is required").max(80),
    fieldKey: z
        .string()
        .trim()
        .min(1, "Key is required")
        .max(60)
        .regex(/^[a-z][a-z0-9_]*$/, "Key must start with a letter and use lowercase letters, numbers, or underscores"),
    fieldType: customFieldTypeSchema,
    options: z.array(z.string().trim().min(1)).optional().default([]),
    isRequired: z.boolean().optional().default(false),
    orderIndex: z.number().int().min(0).optional().default(0),
});

export function toFieldKey(label: string): string {
    const cleaned = label
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");
    if (!cleaned) return "field";
    return /^[a-z]/.test(cleaned) ? cleaned : `f_${cleaned}`;
}
