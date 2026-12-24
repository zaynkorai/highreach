export interface Contact {
    id: string;
    tenant_id: string;
    company_id?: string | null;
    company_name?: string | null;
    first_name: string;
    last_name: string | null;
    email: string | null;
    phone: string | null;
    date_of_birth?: string | null;
    dnd_sms?: boolean;
    dnd_email?: boolean;
    dnd_call?: boolean;
    dnd_all?: boolean;
    dnd_settings?: Record<string, unknown>;
    source: string | null;
    tags: string[];
    notes: string | null;
    created_at: string;
    updated_at: string;
}

export type CreateContactDTO = Pick<
    Contact,
    "first_name" | "last_name" | "email" | "phone" | "source" | "tags"
> & {
    company_id?: string | null;
    date_of_birth?: string | null;
    dnd_sms?: boolean;
    dnd_email?: boolean;
    dnd_call?: boolean;
    dnd_all?: boolean;
    notes?: string | null;
};

export type UpdateContactDTO = Partial<CreateContactDTO>;

export interface ContactActivity {
    id: string;
    contact_id: string;
    tenant_id: string;
    type: "note" | "call_log" | "sms" | "email" | "system";
    content: string | null;
    metadata: Record<string, unknown>;
    created_at: string;
    created_by: string;
}

export interface ContactView {
    id: string;
    tenant_id: string;
    name: string;
    filters: {
        source?: string;
        tags?: string[];
        searchQuery?: string;
        companyId?: string;
        dnd?: "any" | "sms" | "email" | "call" | "all" | "none";
        sort?: { key: string; direction: "asc" | "desc" };
    };
    created_at: string;
}

export interface GetContactsOptions {
    search?: string;
    tag?: string;
    source?: string;
    companyId?: string;
    dnd?: "any" | "sms" | "email" | "call" | "all" | "none";
    page?: number;
    limit?: number;
    sortBy?: "name" | "email" | "source" | "created_at";
    sortOrder?: "asc" | "desc";
}

export interface PaginatedContacts {
    contacts: Contact[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
}

export interface DuplicateGroup {
    key: string;
    reason: "email" | "phone" | "name";
    matchValue: string;
    contacts: Contact[];
}
