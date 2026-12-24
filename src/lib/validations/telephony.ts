import { z } from "zod";

const e164PhoneSchema = z
    .string()
    .trim()
    .regex(/^\+?[1-9]\d{6,14}$/, "Enter a valid phone number (e.g. +14155551234)");

const hhmmSchema = z
    .string()
    .trim()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour HH:MM format");

export const callDispositionSchema = z.enum([
    "connected",
    "left_voicemail",
    "no_answer",
    "busy",
    "callback_requested",
    "booked_appointment",
    "not_interested",
    "wrong_number",
    "dnc_requested",
]);

export const outboundCallSchema = z.object({
    toNumber: e164PhoneSchema,
    contactId: z.string().uuid().nullable().optional().or(z.literal("")),
    voicemailDropId: z.string().uuid().nullable().optional().or(z.literal("")),
    record: z.boolean().optional().default(true),
    amd: z.boolean().optional().default(true),
    overrideQuietHours: z.boolean().optional().default(false),
});

export const updateCallSchema = z.object({
    disposition: z.string().trim().max(80).nullable().optional(),
    notes: z.string().max(4000).nullable().optional(),
    status: z
        .enum([
            "initiated",
            "ringing",
            "answered",
            "completed",
            "missed",
            "busy",
            "no_answer",
            "failed",
            "voicemail",
        ])
        .optional(),
});

export const voicemailDropSchema = z
    .object({
        name: z.string().trim().min(1, "Name is required").max(120),
        audioUrl: z
            .string()
            .trim()
            .url("Audio URL must be a valid URL")
            .nullable()
            .optional()
            .or(z.literal("")),
        scriptText: z.string().trim().max(1500).nullable().optional().or(z.literal("")),
        voice: z.enum(["female", "male", "neutral"]).optional().default("female"),
        durationSeconds: z.number().int().min(0).max(600).optional().default(0),
    })
    .refine(
        (val) => Boolean(val.audioUrl?.trim() || val.scriptText?.trim()),
        "Provide either an audio URL or a spoken TTS script"
    );

export const dialerQueueSchema = z.object({
    name: z.string().trim().min(1, "Queue name is required").max(140),
    contactViewId: z.string().uuid().nullable().optional().or(z.literal("")),
    voicemailDropId: z.string().uuid().nullable().optional().or(z.literal("")),
    skipDndContacts: z.boolean().optional().default(true),
    limit: z.number().int().min(1).max(500).optional().default(200),
});

export const dialerItemUpdateSchema = z.object({
    status: z.enum(["pending", "dialing", "completed", "skipped", "failed"]),
    callId: z.string().uuid().nullable().optional(),
    disposition: z.string().trim().max(80).nullable().optional(),
    notes: z.string().max(2000).nullable().optional(),
});

export const telephonyComplianceSchema = z.object({
    brandName: z.string().trim().max(160).nullable().optional().or(z.literal("")),
    brandEin: z.string().trim().max(40).nullable().optional().or(z.literal("")),
    brandEntityType: z
        .enum(["PRIVATE_PROFIT", "PUBLIC_PROFIT", "NON_PROFIT", "GOVERNMENT", "SOLE_PROPRIETOR"])
        .optional()
        .default("PRIVATE_PROFIT"),
    brandVertical: z.string().trim().min(1).max(60).optional().default("PROFESSIONAL"),
    brandStatus: z
        .enum(["unregistered", "pending", "verified", "vetted", "failed"])
        .optional()
        .default("unregistered"),
    campaignUseCase: z.string().trim().min(1).max(60).optional().default("MIXED"),
    campaignDescription: z.string().trim().max(1000).nullable().optional().or(z.literal("")),
    sampleMessages: z.array(z.string().trim().min(1).max(500)).max(5).optional().default([]),
    campaignStatus: z
        .enum(["unregistered", "pending", "active", "suspended", "failed"])
        .optional()
        .default("unregistered"),
    tcpaQuietHoursEnabled: z.boolean().optional().default(true),
    quietHoursStart: hhmmSchema.optional().default("21:00"),
    quietHoursEnd: hhmmSchema.optional().default("08:00"),
    defaultTimezone: z.string().trim().min(1).max(80).optional().default("America/New_York"),
    enforceOnSms: z.boolean().optional().default(true),
    enforceOnCalls: z.boolean().optional().default(true),
    overrideNotes: z.string().max(1000).nullable().optional().or(z.literal("")),
});

export const ivrMenuOptionSchema = z.object({
    digit: z.enum(["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "#"]),
    label: z.string().trim().min(1).max(80),
    action: z.enum(["forward", "ring_group", "ai_voice", "voicemail", "hangup"]),
    target: z.string().trim().max(200).optional(),
});

export const ringGroupMemberSchema = z.object({
    userId: z.string().uuid().optional(),
    name: z.string().trim().min(1).max(100),
    phone: e164PhoneSchema,
    timeoutSeconds: z.number().int().min(5).max(120).optional().default(20),
});

export const ivrRouteSchema = z.object({
    name: z.string().trim().min(1, "Route name is required").max(120),
    phoneNumber: e164PhoneSchema.nullable().optional().or(z.literal("")),
    greetingText: z.string().trim().min(1).max(1000),
    greetingAudioUrl: z.string().trim().url().nullable().optional().or(z.literal("")),
    timeoutSeconds: z.number().int().min(5).max(60).optional().default(15),
    menuOptions: z.array(ivrMenuOptionSchema).max(12).optional().default([]),
    ringGroupMembers: z.array(ringGroupMemberSchema).max(20).optional().default([]),
    ringStrategy: z.enum(["simultaneous", "round_robin", "sequential"]).optional().default("simultaneous"),
    fallbackAction: z.enum(["voicemail", "forward", "ai_voice", "hangup"]).optional().default("voicemail"),
    fallbackTarget: z.string().trim().max(200).nullable().optional().or(z.literal("")),
    businessHoursOnly: z.boolean().optional().default(false),
    businessHours: z
        .object({
            timezone: z.string().optional(),
            days: z.array(z.number().int().min(0).max(6)).optional(),
            start: hhmmSchema.optional(),
            end: hhmmSchema.optional(),
        })
        .optional()
        .default({}),
    afterHoursAction: z.enum(["voicemail", "forward", "ai_voice", "hangup"]).optional().default("voicemail"),
    afterHoursTarget: z.string().trim().max(200).nullable().optional().or(z.literal("")),
    isActive: z.boolean().optional().default(true),
});

export const voiceToolIdSchema = z.enum([
    "search_kb",
    "check_availability",
    "book_appointment",
    "update_contact",
    "create_task",
    "transfer_human",
]);

export const voiceReceptionistConfigSchema = z.object({
    isEnabled: z.boolean().optional().default(false),
    assistantName: z.string().trim().min(1).max(80).optional().default("Ava"),
    greetingText: z.string().trim().min(1).max(600),
    systemPrompt: z.string().max(4000).nullable().optional().or(z.literal("")),
    sttProvider: z.enum(["deepgram", "telnyx", "google"]).optional().default("deepgram"),
    sttModel: z.string().trim().min(1).max(60).optional().default("nova-2"),
    ttsProvider: z.enum(["telnyx", "elevenlabs", "deepgram", "openai"]).optional().default("telnyx"),
    ttsVoice: z.string().trim().min(1).max(120).optional().default("female"),
    llmModel: z.string().trim().min(1).max(120).optional().default("deepseek/deepseek-v4"),
    enabledTools: z.array(voiceToolIdSchema).optional().default(["search_kb", "check_availability", "book_appointment", "create_task", "transfer_human"]),
    transferPhone: e164PhoneSchema.nullable().optional().or(z.literal("")),
    recordCalls: z.boolean().optional().default(true),
    transcribeCalls: z.boolean().optional().default(true),
    sentimentAnalysisEnabled: z.boolean().optional().default(true),
    bargeInEnabled: z.boolean().optional().default(true),
    maxCallDurationSeconds: z.number().int().min(60).max(3600).optional().default(600),
    fallbackToVoicemail: z.boolean().optional().default(true),
});
