import { db, calendars, contacts, tasks, tenants } from "@/lib/db";
import { and, eq } from "drizzle-orm";
import { searchKnowledge } from "@/lib/ai/semantic-retrieval";
import { TelephonyService } from "@/lib/services/telephony.service";
import { buildVoiceSystemPrompt, type VoiceTurnResult } from "@/lib/telephony/voice-ai";
import type { TranscriptSegment, VoiceToolId } from "@/types/telephony";

export interface VoiceToolExecutionParams {
    tenantId: string;
    contactId?: string | null;
    tool: VoiceToolId;
    args: Record<string, unknown>;
}

export async function executeVoiceTool(params: VoiceToolExecutionParams): Promise<string> {
    const { tenantId, contactId, tool, args } = params;

    switch (tool) {
        case "search_kb": {
            const query = String(args.query || "").trim();
            if (!query) return "No query provided.";
            const snippets = await searchKnowledge({ tenantId, query, maxResults: 3 });
            if (!snippets || snippets.length === 0) return "No matching business knowledge found.";
            return snippets.map((s) => s.content.slice(0, 260)).join(" | ");
        }

        case "check_availability": {
            const activeCalendars = await db
                .select({ id: calendars.id, name: calendars.name, durationMinutes: calendars.durationMinutes, timezone: calendars.timezone })
                .from(calendars)
                .where(and(eq(calendars.tenantId, tenantId), eq(calendars.isActive, true)))
                .limit(3);
            if (activeCalendars.length === 0) {
                return "No active booking calendars configured yet. Offer to take a callback request.";
            }
            const cal = activeCalendars[0];
            return `Calendar "${cal.name}" (${cal.durationMinutes} min, ${cal.timezone}) is open. Ask caller for preferred day and time.`;
        }

        case "book_appointment": {
            const title = `Phone booking request: ${String(args.summary || "Appointment")}`;
            await db.insert(tasks).values({
                tenantId,
                contactId: contactId || null,
                title,
                description: `Requested via AI Voice Receptionist: ${JSON.stringify(args)}`,
                priority: "high",
                status: "pending",
            });
            return "Appointment request logged for confirmation.";
        }

        case "update_contact": {
            if (!contactId) return "No linked contact record to update.";
            const updates: Partial<typeof contacts.$inferInsert> = { updatedAt: new Date() };
            if (typeof args.firstName === "string" && args.firstName.trim()) updates.firstName = args.firstName.trim();
            if (typeof args.lastName === "string" && args.lastName.trim()) updates.lastName = args.lastName.trim();
            if (typeof args.email === "string" && args.email.trim()) updates.email = args.email.trim();
            if (typeof args.notes === "string" && args.notes.trim()) updates.notes = args.notes.trim();
            await db
                .update(contacts)
                .set(updates)
                .where(and(eq(contacts.id, contactId), eq(contacts.tenantId, tenantId)));
            return "Contact record updated.";
        }

        case "create_task": {
            const title = String(args.title || "AI Voice Follow-up").trim();
            await db.insert(tasks).values({
                tenantId,
                contactId: contactId || null,
                title,
                description: typeof args.description === "string" ? args.description : "Created during AI Voice call",
                priority: args.priority === "high" ? "high" : "medium",
                status: "pending",
            });
            return `Follow-up task "${title}" created.`;
        }

        case "transfer_human": {
            return "Initiating transfer to human team member.";
        }
    }
}

export async function runVoiceReceptionistTurn(params: {
    tenantId: string;
    contactId?: string | null;
    utterance: string;
    history: TranscriptSegment[];
}): Promise<VoiceTurnResult> {
    const [tenant, config] = await Promise.all([
        db
            .select({ name: tenants.name })
            .from(tenants)
            .where(eq(tenants.id, params.tenantId))
            .limit(1)
            .then((r) => r[0] || { name: "our team" }),
        TelephonyService.getVoiceConfig(params.tenantId),
    ]);

    const lower = params.utterance.toLowerCase();
    const toolCalls: Array<{ tool: VoiceToolId; result: string }> = [];

    // Fast intent guardrails for transfer / hangup
    if (
        config.enabled_tools.includes("transfer_human") &&
        config.transfer_phone &&
        /(human|person|representative|manager|operator|transfer|agent)/.test(lower)
    ) {
        const res = await executeVoiceTool({
            tenantId: params.tenantId,
            contactId: params.contactId,
            tool: "transfer_human",
            args: {},
        });
        toolCalls.push({ tool: "transfer_human", result: res });
        return {
            replyText: "Of course, let me transfer you to a team member right now.",
            shouldHangup: false,
            shouldTransfer: true,
            transferPhone: config.transfer_phone,
            toolCalls,
            modelUsed: "router-transfer",
        };
    }

    if (/(goodbye|bye|that's all|thanks bye|hang up)/.test(lower)) {
        return {
            replyText: `Thanks for calling ${tenant.name}. Have a great day!`,
            shouldHangup: true,
            shouldTransfer: false,
            toolCalls,
            modelUsed: "router-hangup",
        };
    }

    let kbContext = "";
    if (config.enabled_tools.includes("search_kb")) {
        const kbResult = await executeVoiceTool({
            tenantId: params.tenantId,
            contactId: params.contactId,
            tool: "search_kb",
            args: { query: params.utterance },
        }).catch(() => "");
        if (kbResult && !kbResult.startsWith("No ")) {
            kbContext = kbResult;
            toolCalls.push({ tool: "search_kb", result: kbResult });
        }
    }

    const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
    const openAiKey = process.env.OPENAI_API_KEY?.trim();
    const systemPrompt = buildVoiceSystemPrompt({
        tenantName: tenant.name,
        config,
        kbContext,
    });

    const messages = [
        { role: "system", content: systemPrompt },
        ...params.history.slice(-8).map((s) => ({
            role: s.speaker === "caller" ? "user" : "assistant",
            content: s.text,
        })),
        { role: "user", content: params.utterance },
    ];

    const callLlm = async (url: string, key: string, model: string, label: string) => {
        try {
            const res = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${key}`,
                },
                body: JSON.stringify({
                    model,
                    messages,
                    temperature: 0.4,
                    max_tokens: 180,
                }),
                signal: AbortSignal.timeout(10000),
            });
            if (!res.ok) return null;
            const data = (await res.json()) as {
                choices?: Array<{ message?: { content?: string } }>;
            };
            const reply = data.choices?.[0]?.message?.content?.trim();
            return reply ? { reply, label } : null;
        } catch {
            return null;
        }
    };

    if (openRouterKey) {
        const out = await callLlm(
            "https://openrouter.ai/api/v1/chat/completions",
            openRouterKey,
            config.llm_model || process.env.OPENROUTER_MODEL || "deepseek/deepseek-v4",
            `openrouter/${config.llm_model || "deepseek/deepseek-v4"}`
        );
        if (out) {
            return {
                replyText: out.reply,
                shouldHangup: false,
                shouldTransfer: false,
                toolCalls,
                modelUsed: out.label,
            };
        }
    }

    if (openAiKey && openAiKey.startsWith("sk-")) {
        const out = await callLlm(
            "https://api.openai.com/v1/chat/completions",
            openAiKey,
            "gpt-4o-mini",
            "gpt-4o-mini"
        );
        if (out) {
            return {
                replyText: out.reply,
                shouldHangup: false,
                shouldTransfer: false,
                toolCalls,
                modelUsed: out.label,
            };
        }
    }

    // Deterministic grounded fallback
    if (/(book|appointment|schedule)/.test(lower) && config.enabled_tools.includes("create_task")) {
        const taskRes = await executeVoiceTool({
            tenantId: params.tenantId,
            contactId: params.contactId,
            tool: "create_task",
            args: { title: "Follow up on voice booking request", description: params.utterance, priority: "high" },
        }).catch(() => "");
        if (taskRes) toolCalls.push({ tool: "create_task", result: taskRes });
        return {
            replyText: `I'd be happy to help schedule that with ${tenant.name}. I've flagged this for our team and they will confirm your time shortly.`,
            shouldHangup: false,
            shouldTransfer: false,
            toolCalls,
            modelUsed: "deterministic-fallback",
        };
    }

    return {
        replyText: kbContext
            ? `Here's what I found: ${kbContext.slice(0, 180)}. Would you like me to create a follow-up or connect you with our team?`
            : `Thanks for sharing that with ${tenant.name}. Could you tell me a bit more about how we can help, or would you like a callback?`,
        shouldHangup: false,
        shouldTransfer: false,
        toolCalls,
        modelUsed: "deterministic-fallback",
    };
}
