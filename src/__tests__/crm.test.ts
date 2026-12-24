import test from "node:test";
import assert from "node:assert/strict";
import {
    isChannelBlocked,
    hasAnyDnd,
    computeDndChanges,
    normalizeEmail,
    normalizePhoneDigits,
    findDuplicateGroups,
    escapeCsvCell,
    contactsToCsv,
    isBirthdayOnDate,
} from "../lib/crm/contact-utils.ts";
import {
    createTaskSchema,
    companySchema,
    customFieldDefinitionSchema,
    toFieldKey,
} from "../lib/validations/crm.ts";
import { contactSchema } from "../lib/validations/contact.ts";

test("DND helpers", async (t) => {
    await t.test("blocks all channels when dndAll is true", () => {
        const contact = { dndAll: true, dndSms: false, dndEmail: false, dndCall: false };
        assert.equal(isChannelBlocked(contact, "sms"), true);
        assert.equal(isChannelBlocked(contact, "email"), true);
        assert.equal(isChannelBlocked(contact, "call"), true);
        assert.equal(hasAnyDnd(contact), true);
    });

    await t.test("respects per-channel DND and legacy sms_opted_out tag", () => {
        assert.equal(isChannelBlocked({ dndSms: true }, "sms"), true);
        assert.equal(isChannelBlocked({ dndSms: true }, "email"), false);
        assert.equal(isChannelBlocked({ dndEmail: true }, "email"), true);
        assert.equal(isChannelBlocked({ dndCall: true }, "call"), true);
        assert.equal(isChannelBlocked({ tags: ["sms_opted_out"] }, "sms"), true);
        assert.equal(isChannelBlocked({ tags: ["sms_opted_out"] }, "email"), false);
        assert.equal(hasAnyDnd({ dndSms: false, dndEmail: false, dndCall: false, dndAll: false }), false);
    });

    await t.test("computes changed DND flags for event emission", () => {
        const changes = computeDndChanges(
            { dndAll: false, dndSms: false, dndEmail: true, dndCall: false },
            { dndAll: false, dndSms: true, dndEmail: false, dndCall: false }
        );
        assert.deepEqual(changes, [
            { channel: "sms", enabled: true },
            { channel: "email", enabled: false },
        ]);
    });
});

test("Duplicate detection", async (t) => {
    await t.test("normalizes emails and US phone numbers", () => {
        assert.equal(normalizeEmail("  Jane@Example.COM "), "jane@example.com");
        assert.equal(normalizeEmail("not-an-email"), null);
        assert.equal(normalizePhoneDigits("+1 (555) 123-4567"), "5551234567");
        assert.equal(normalizePhoneDigits("555.123.4567"), "5551234567");
        assert.equal(normalizePhoneDigits("123"), null);
    });

    await t.test("groups duplicates by email and phone and orders primary oldest-first", () => {
        const groups = findDuplicateGroups([
            { id: "c2", first_name: "Jane", last_name: "B", email: "JANE@example.com", phone: null, created_at: "2026-02-01T00:00:00Z" },
            { id: "c1", first_name: "Jane", last_name: "A", email: "jane@example.com", phone: null, created_at: "2026-01-01T00:00:00Z" },
            { id: "c3", first_name: "Bob", last_name: "X", email: "bob@x.com", phone: "+15559998888", created_at: "2026-01-05T00:00:00Z" },
            { id: "c4", first_name: "Bob", last_name: "Y", email: null, phone: "555-999-8888", created_at: "2026-03-01T00:00:00Z" },
        ]);
        assert.equal(groups.length, 2);
        const emailGroup = groups.find((g) => g.reason === "email");
        assert.ok(emailGroup);
        assert.equal(emailGroup.contacts[0].id, "c1");
        assert.equal(emailGroup.contacts[1].id, "c2");
        const phoneGroup = groups.find((g) => g.reason === "phone");
        assert.ok(phoneGroup);
        assert.equal(phoneGroup.contacts[0].id, "c3");
    });
});

test("CSV export escaping & birthday matching", async (t) => {
    await t.test("neutralizes CSV formula injection and escapes quotes/commas", () => {
        assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
        assert.equal(escapeCsvCell('Hello, "World"'), '"Hello, ""World"""');
        assert.equal(escapeCsvCell(null), "");
    });

    await t.test("exports contacts CSV with headers and rows", () => {
        const csv = contactsToCsv([
            {
                id: "1",
                first_name: "Alice",
                last_name: "Smith",
                email: "alice@example.com",
                phone: "+15551112222",
                company_name: "Acme, Inc.",
                date_of_birth: "1990-12-24",
                source: "manual",
                tags: ["vip", "lead"],
                dnd_sms: true,
                dnd_email: false,
                dnd_call: false,
                dnd_all: false,
                notes: "Line 1\nLine 2",
                created_at: "2026-01-01T00:00:00Z",
            },
        ]);
        const lines = csv.split("\r\n");
        assert.ok(lines[0].includes("First Name,Last Name,Email,Phone,Company,Date of Birth"));
        assert.ok(csv.includes('"Acme, Inc."'));
        assert.ok(csv.includes("vip; lead"));
        assert.ok(csv.includes("1990-12-24"));
    });

    await t.test("matches UTC birthday month/day", () => {
        assert.equal(isBirthdayOnDate("1992-12-24", new Date("2026-12-24T12:00:00Z")), true);
        assert.equal(isBirthdayOnDate("1992-12-25", new Date("2026-12-24T12:00:00Z")), false);
        assert.equal(isBirthdayOnDate(null, new Date("2026-12-24T12:00:00Z")), false);
    });
});

test("CRM Zod schemas", async (t) => {
    await t.test("validates task, company, custom field, and extended contact payloads", () => {
        assert.equal(createTaskSchema.safeParse({ title: "Call lead", priority: "high" }).success, true);
        assert.equal(createTaskSchema.safeParse({ title: "" }).success, false);

        assert.equal(companySchema.safeParse({ name: "Acme Corp", domain: "acme.com", email: "hi@acme.com" }).success, true);
        assert.equal(companySchema.safeParse({ name: "" }).success, false);

        assert.equal(toFieldKey("Property Size (sq ft)"), "property_size_sq_ft");
        assert.equal(toFieldKey("123 Tier"), "f_123_tier");

        assert.equal(
            customFieldDefinitionSchema.safeParse({
                entityType: "contact",
                label: "Property Size",
                fieldKey: "property_size",
                fieldType: "select",
                options: ["Small", "Large"],
            }).success,
            true
        );

        assert.equal(
            contactSchema.safeParse({
                firstName: "Sam",
                dateOfBirth: "1995-04-12",
                dndSms: true,
                dndEmail: false,
            }).success,
            true
        );
        assert.equal(
            contactSchema.safeParse({
                firstName: "Sam",
                dateOfBirth: "04/12/1995",
            }).success,
            false
        );
    });
});
