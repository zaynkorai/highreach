export type DndChannel = "sms" | "email" | "call";

export interface DndFlags {
    dndSms?: boolean | null;
    dndEmail?: boolean | null;
    dndCall?: boolean | null;
    dndAll?: boolean | null;
    tags?: string[] | null;
}

export const LEGACY_SMS_OPT_OUT_TAG = "sms_opted_out";

export function isChannelBlocked(contact: DndFlags, channel: DndChannel): boolean {
    if (contact.dndAll) return true;
    if (channel === "sms") {
        if (contact.dndSms) return true;
        if (Array.isArray(contact.tags) && contact.tags.includes(LEGACY_SMS_OPT_OUT_TAG)) {
            return true;
        }
    }
    if (channel === "email" && contact.dndEmail) return true;
    if (channel === "call" && contact.dndCall) return true;
    return false;
}

export function hasAnyDnd(contact: DndFlags): boolean {
    return (
        isChannelBlocked(contact, "sms") ||
        isChannelBlocked(contact, "email") ||
        isChannelBlocked(contact, "call")
    );
}

export function computeDndChanges(
    prev: Required<Pick<DndFlags, "dndSms" | "dndEmail" | "dndCall" | "dndAll">>,
    next: Required<Pick<DndFlags, "dndSms" | "dndEmail" | "dndCall" | "dndAll">>
): Array<{ channel: "sms" | "email" | "call" | "all"; enabled: boolean }> {
    const changes: Array<{ channel: "sms" | "email" | "call" | "all"; enabled: boolean }> = [];
    if (prev.dndAll !== next.dndAll) changes.push({ channel: "all", enabled: Boolean(next.dndAll) });
    if (prev.dndSms !== next.dndSms) changes.push({ channel: "sms", enabled: Boolean(next.dndSms) });
    if (prev.dndEmail !== next.dndEmail) changes.push({ channel: "email", enabled: Boolean(next.dndEmail) });
    if (prev.dndCall !== next.dndCall) changes.push({ channel: "call", enabled: Boolean(next.dndCall) });
    return changes;
}

export function normalizeEmail(email: string | null | undefined): string | null {
    if (!email) return null;
    const normalized = email.trim().toLowerCase();
    return normalized.includes("@") ? normalized : null;
}

export function normalizePhoneDigits(phone: string | null | undefined): string | null {
    if (!phone) return null;
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 7) return null;
    // Strip leading US country code for comparison so 15551234567 == 5551234567
    if (digits.length === 11 && digits.startsWith("1")) {
        return digits.slice(1);
    }
    return digits;
}

export interface DedupeCandidate {
    id: string;
    first_name: string;
    last_name: string | null;
    email: string | null;
    phone: string | null;
    created_at: string;
}

export interface ComputedDuplicateGroup<T extends DedupeCandidate> {
    key: string;
    reason: "email" | "phone";
    matchValue: string;
    contacts: T[];
}

export function findDuplicateGroups<T extends DedupeCandidate>(
    list: T[]
): ComputedDuplicateGroup<T>[] {
    const byEmail = new Map<string, T[]>();
    const byPhone = new Map<string, T[]>();

    for (const c of list) {
        const email = normalizeEmail(c.email);
        if (email) {
            const arr = byEmail.get(email) ?? [];
            arr.push(c);
            byEmail.set(email, arr);
        }
        const phone = normalizePhoneDigits(c.phone);
        if (phone) {
            const arr = byPhone.get(phone) ?? [];
            arr.push(c);
            byPhone.set(phone, arr);
        }
    }

    const groups: ComputedDuplicateGroup<T>[] = [];
    const seenPairs = new Set<string>();

    const pushGroup = (reason: "email" | "phone", matchValue: string, members: T[]) => {
        if (members.length < 2) return;
        const sortedIds = members.map((m) => m.id).sort().join("|");
        if (seenPairs.has(sortedIds)) return;
        seenPairs.add(sortedIds);
        const sorted = [...members].sort((a, b) => a.created_at.localeCompare(b.created_at));
        groups.push({
            key: `${reason}:${matchValue}`,
            reason,
            matchValue,
            contacts: sorted,
        });
    };

    for (const [email, members] of byEmail.entries()) {
        pushGroup("email", email, members);
    }
    for (const [phone, members] of byPhone.entries()) {
        pushGroup("phone", phone, members);
    }

    return groups;
}

/**
 * RFC 4180 CSV cell escaping with spreadsheet formula-injection neutralization.
 */
export function escapeCsvCell(value: unknown): string {
    if (value === null || value === undefined) return "";
    let str = String(value);
    if (/^[=+\-@\t\r]/.test(str)) {
        str = `'${str}`;
    }
    if (/[",\r\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

export interface ExportableContactRow {
    id: string;
    first_name: string;
    last_name: string | null;
    email: string | null;
    phone: string | null;
    company_name?: string | null;
    date_of_birth?: string | null;
    source: string | null;
    tags: string[];
    dnd_sms?: boolean;
    dnd_email?: boolean;
    dnd_call?: boolean;
    dnd_all?: boolean;
    notes: string | null;
    created_at: string;
}

export function contactsToCsv(rows: ExportableContactRow[]): string {
    const headers = [
        "ID",
        "First Name",
        "Last Name",
        "Email",
        "Phone",
        "Company",
        "Date of Birth",
        "Source",
        "Tags",
        "DND SMS",
        "DND Email",
        "DND Call",
        "DND All",
        "Notes",
        "Created At",
    ];
    const lines = [headers.join(",")];
    for (const c of rows) {
        lines.push(
            [
                c.id,
                c.first_name,
                c.last_name ?? "",
                c.email ?? "",
                c.phone ?? "",
                c.company_name ?? "",
                c.date_of_birth ?? "",
                c.source ?? "",
                (c.tags || []).join("; "),
                c.dnd_sms ? "true" : "false",
                c.dnd_email ? "true" : "false",
                c.dnd_call ? "true" : "false",
                c.dnd_all ? "true" : "false",
                c.notes ?? "",
                c.created_at,
            ]
                .map(escapeCsvCell)
                .join(",")
        );
    }
    return lines.join("\r\n");
}

export function isBirthdayOnDate(dob: string | null | undefined, refDate: Date = new Date()): boolean {
    if (!dob) return false;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
    if (!match) return false;
    const month = Number(match[2]);
    const day = Number(match[3]);
    return refDate.getUTCMonth() + 1 === month && refDate.getUTCDate() === day;
}
