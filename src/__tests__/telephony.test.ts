import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
    DEFAULT_QUIET_HOURS,
    isWithinQuietHours,
    evaluateOutboundCompliance,
} from "../lib/telephony/tcpa.ts";
import {
    isWithinIvrSchedule,
    orderRingGroupTargets,
    resolveIvrEntry,
    resolveDtmfOption,
    type IvrRouteConfig,
} from "../lib/telephony/ivr.ts";
import {
    encodeClientState,
    decodeClientState,
    buildVoiceSystemPrompt,
    analyzeCallTranscript,
    buildDeepgramSttConfig,
    formatTranscript,
} from "../lib/telephony/voice-ai.ts";
import {
    outboundCallSchema,
    voicemailDropSchema,
    dialerQueueSchema,
    telephonyComplianceSchema,
    ivrRouteSchema,
    voiceReceptionistConfigSchema,
} from "../lib/validations/telephony.ts";

describe("TCPA Quiet Hours Engine", () => {
    it("blocks overnight quiet window (21:00–08:00 UTC) at 22:30 and 06:00", () => {
        const cfg = { ...DEFAULT_QUIET_HOURS, defaultTimezone: "UTC" };
        assert.equal(isWithinQuietHours(cfg, new Date("2026-06-15T22:30:00Z")), true);
        assert.equal(isWithinQuietHours(cfg, new Date("2026-06-15T06:00:00Z")), true);
        assert.equal(isWithinQuietHours(cfg, new Date("2026-06-15T14:00:00Z")), false);
    });

    it("handles same-day quiet window (12:00–14:00 UTC)", () => {
        const cfg = {
            ...DEFAULT_QUIET_HOURS,
            defaultTimezone: "UTC",
            quietHoursStart: "12:00",
            quietHoursEnd: "14:00",
        };
        assert.equal(isWithinQuietHours(cfg, new Date("2026-06-15T13:00:00Z")), true);
        assert.equal(isWithinQuietHours(cfg, new Date("2026-06-15T15:00:00Z")), false);
    });

    it("allows sending when quiet hours disabled or channel not enforced", () => {
        const disabled = { ...DEFAULT_QUIET_HOURS, tcpaQuietHoursEnabled: false, defaultTimezone: "UTC" };
        assert.equal(isWithinQuietHours(disabled, new Date("2026-06-15T23:00:00Z")), false);

        const smsOnly = { ...DEFAULT_QUIET_HOURS, enforceOnCalls: false, defaultTimezone: "UTC" };
        const resCall = evaluateOutboundCompliance({
            channel: "call",
            config: smsOnly,
            now: new Date("2026-06-15T23:00:00Z"),
        });
        const resSms = evaluateOutboundCompliance({
            channel: "sms",
            config: smsOnly,
            now: new Date("2026-06-15T23:00:00Z"),
        });
        assert.equal(resCall.allowed, true);
        assert.equal(resSms.allowed, false);
        assert.match(resSms.reason || "", /TCPA quiet hours/);
    });

    it("respects explicit overrideQuietHours flag", () => {
        const cfg = { ...DEFAULT_QUIET_HOURS, defaultTimezone: "UTC" };
        const res = evaluateOutboundCompliance({
            channel: "call",
            config: cfg,
            now: new Date("2026-06-15T23:30:00Z"),
            overrideQuietHours: true,
        });
        assert.equal(res.allowed, true);
        assert.equal(res.inQuietHours, true);
    });
});

describe("IVR Routing & Ring Groups", () => {
    const baseRoute: IvrRouteConfig = {
        name: "Main Line",
        greetingText: "Press 1 for sales, 2 for AI.",
        timeoutSeconds: 15,
        menuOptions: [
            { digit: "1", label: "Sales", action: "ring_group" },
            { digit: "2", label: "AI", action: "ai_voice" },
            { digit: "9", label: "Owner", action: "forward", target: "+14155559999" },
        ],
        ringGroupMembers: [
            { name: "Alice", phone: "+14155551001" },
            { name: "Bob", phone: "+14155551002" },
            { name: "Cara", phone: "+14155551003" },
        ],
        ringStrategy: "round_robin",
        fallbackAction: "voicemail",
        businessHoursOnly: true,
        businessHours: { timezone: "UTC", days: [1, 2, 3, 4, 5], start: "09:00", end: "17:00" },
        afterHoursAction: "ai_voice",
        isActive: true,
    };

    it("evaluates business hours schedule accurately", () => {
        // 2026-06-15 is a Monday
        assert.equal(isWithinIvrSchedule(baseRoute.businessHours, new Date("2026-06-15T12:00:00Z")), true);
        assert.equal(isWithinIvrSchedule(baseRoute.businessHours, new Date("2026-06-15T20:00:00Z")), false);
        assert.equal(isWithinIvrSchedule(baseRoute.businessHours, new Date("2026-06-14T12:00:00Z")), false); // Sunday
    });

    it("routes after-hours callers directly to afterHoursAction", () => {
        const res = resolveIvrEntry(baseRoute, new Date("2026-06-15T22:00:00Z"));
        assert.equal(res.action, "ai_voice");
        assert.equal(res.reason, "outside_business_hours");
    });

    it("returns gather during business hours when menu exists", () => {
        const res = resolveIvrEntry(baseRoute, new Date("2026-06-15T11:00:00Z"));
        assert.equal(res.action, "gather");
    });

    it("resolves DTMF keys, round-robin rotation, and fallback", () => {
        const r1 = resolveDtmfOption(baseRoute, "1", 1);
        assert.equal(r1.action, "ring_group");
        assert.deepEqual(r1.ringTargets?.map((m) => m.name), ["Bob", "Cara", "Alice"]);

        const r9 = resolveDtmfOption(baseRoute, "9");
        assert.equal(r9.action, "forward");
        assert.equal(r9.target, "+14155559999");

        const rMiss = resolveDtmfOption(baseRoute, "7");
        assert.equal(rMiss.action, "voicemail");

        assert.deepEqual(
            orderRingGroupTargets(baseRoute.ringGroupMembers, "simultaneous", 2).map((m) => m.name),
            ["Alice", "Bob", "Cara"]
        );
    });
});

describe("AI Voice Helpers", () => {
    it("round-trips base64 client_state safely", () => {
        const payload = { tenant_id: "t-1", call_id: "c-2", mode: "ivr_gather" };
        const encoded = encodeClientState(payload);
        assert.deepEqual(decodeClientState(encoded), payload);
        assert.equal(decodeClientState("not-valid-base64!!!"), null);
    });

    it("builds Deepgram STT config and system prompt", () => {
        const cfg = {
            tenant_id: "t-1",
            is_enabled: true,
            assistant_name: "Ava",
            greeting_text: "Hi there!",
            system_prompt: "Always ask for caller name.",
            stt_provider: "deepgram" as const,
            stt_model: "nova-2",
            tts_provider: "telnyx" as const,
            tts_voice: "female",
            llm_model: "deepseek/deepseek-v4",
            enabled_tools: ["search_kb" as const, "transfer_human" as const],
            transfer_phone: "+14155550199",
            record_calls: true,
            transcribe_calls: true,
            sentiment_analysis_enabled: true,
            barge_in_enabled: true,
            max_call_duration_seconds: 600,
            fallback_to_voicemail: true,
        };

        const stt = buildDeepgramSttConfig(cfg);
        assert.equal(stt.transcription_engine, "Deepgram");
        assert.equal(stt.transcription_engine_config?.transcription_model, "nova-2");

        const prompt = buildVoiceSystemPrompt({
            tenantName: "Acme Roofing",
            config: cfg,
            kbContext: "Open Mon-Fri 8am-6pm.",
        });
        assert.match(prompt, /Acme Roofing/);
        assert.match(prompt, /Ava/);
        assert.match(prompt, /\+14155550199/);
        assert.match(prompt, /Open Mon-Fri 8am-6pm/);
    });

    it("produces deterministic summary, intent, and sentiment without LLM keys", async () => {
        const origOr = process.env.OPENROUTER_API_KEY;
        const origOa = process.env.OPENAI_API_KEY;
        delete process.env.OPENROUTER_API_KEY;
        delete process.env.OPENAI_API_KEY;
        try {
            const segments = [
                { speaker: "caller" as const, text: "Hi, I want to book an appointment tomorrow, thank you!", timestamp: "2026-06-15T10:00:00Z" },
                { speaker: "ai" as const, text: "Sounds great, I can help schedule that.", timestamp: "2026-06-15T10:00:05Z" },
            ];
            const text = formatTranscript(segments);
            const result = await analyzeCallTranscript(text, segments);
            assert.equal(result.sentiment, "positive");
            assert.equal(result.intent, "booking");
            assert.equal(result.modelUsed, "deterministic-fallback");
            assert.ok(result.actionItems.length > 0);
        } finally {
            if (origOr !== undefined) process.env.OPENROUTER_API_KEY = origOr;
            if (origOa !== undefined) process.env.OPENAI_API_KEY = origOa;
        }
    });
});

describe("Telephony Zod Validation Schemas", () => {
    it("validates outbound call and rejects invalid phone numbers", () => {
        assert.equal(outboundCallSchema.safeParse({ toNumber: "+14155551234" }).success, true);
        assert.equal(outboundCallSchema.safeParse({ toNumber: "abc" }).success, false);
    });

    it("requires either audioUrl or scriptText for voicemail drops", () => {
        assert.equal(voicemailDropSchema.safeParse({ name: "Empty Drop" }).success, false);
        assert.equal(voicemailDropSchema.safeParse({ name: "TTS Drop", scriptText: "Hi there!" }).success, true);
        assert.equal(
            voicemailDropSchema.safeParse({ name: "Audio Drop", audioUrl: "https://cdn.example.com/vm.mp3" }).success,
            true
        );
    });

    it("validates dialer queues, compliance, IVR routes, and voice configs", () => {
        assert.equal(dialerQueueSchema.safeParse({ name: "Warm List" }).success, true);
        assert.equal(
            telephonyComplianceSchema.safeParse({ quietHoursStart: "21:00", quietHoursEnd: "08:00" }).success,
            true
        );
        assert.equal(
            telephonyComplianceSchema.safeParse({ quietHoursStart: "25:99" }).success,
            false
        );
        assert.equal(
            ivrRouteSchema.safeParse({
                name: "Main",
                greetingText: "Welcome",
                menuOptions: [{ digit: "1", label: "Sales", action: "voicemail" }],
            }).success,
            true
        );
        assert.equal(
            voiceReceptionistConfigSchema.safeParse({
                isEnabled: true,
                greetingText: "Hello!",
                sttProvider: "deepgram",
            }).success,
            true
        );
    });
});
