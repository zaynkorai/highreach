export type TaskStatus = "pending" | "in_progress" | "completed";
export type TaskPriority = "low" | "medium" | "high";

export interface TaskItem {
    id: string;
    tenant_id: string;
    contact_id: string | null;
    contact_name?: string | null;
    opportunity_id: string | null;
    opportunity_title?: string | null;
    assigned_to: string | null;
    assigned_to_name?: string | null;
    title: string;
    description: string | null;
    status: TaskStatus;
    priority: TaskPriority;
    due_date: string | null;
    completed_at: string | null;
    created_by: string | null;
    created_at: string;
    updated_at: string;
}

export interface CompanyRecord {
    id: string;
    tenant_id: string;
    name: string;
    domain: string | null;
    website: string | null;
    industry: string | null;
    phone: string | null;
    email: string | null;
    address: string | null;
    notes: string | null;
    contacts_count?: number;
    created_at: string;
    updated_at: string;
}

export type CustomFieldEntityType = "contact" | "opportunity";
export type CustomFieldType = "text" | "number" | "date" | "boolean" | "select" | "textarea";

export interface CustomFieldDef {
    id: string;
    tenant_id: string;
    entity_type: CustomFieldEntityType;
    field_key: string;
    label: string;
    field_type: CustomFieldType;
    options: string[];
    is_required: boolean;
    order_index: number;
    created_at: string;
    updated_at: string;
}

export interface GlobalSearchResult {
    id: string;
    type: "contact" | "company" | "deal" | "conversation" | "appointment" | "task";
    title: string;
    subtitle: string;
    href: string;
}
