import type { CallSentiment, TranscriptSegment, VoiceReceptionistConfigData, VoiceToolId } from "../../types/telephony.ts";

export interface CallAnalysisResult {
    summary: string;
    sentiment: CallSentiment;
    actionItems: string[];
    intent: string;
    modelUsed: string;
}

export interface VoiceTurnResult {
    replyText: string;
    shouldHangup: boolean;
    shouldTransfer: boolean;
    transferPhone?: string;
    toolCalls: Array<{ tool: VoiceToolId; result: string }>;
    modelUsed: string;
}

export function encodeClientState(payload: Record<string, unknown>): string {
    return Buffer.from(JSON.stringify(payload), "utf8").toString("base64");
}

export function decodeClientState<T extends Record<string, unknown> = Record<string, unknown>>(
    encoded: string | null | undefined
): T | null {
    if (!encoded) return null;
    try {
        const decoded = Buffer.from(encoded, "base64").toString("utf8");
        const parsed = JSON.parse(decoded);
        return parsed && typeof parsed === "object" ? (parsed as T) : null;
    } catch {
        return null;
    }
}

export function buildVoiceSystemPrompt(params: {
    tenantName: string;
    config: VoiceReceptionistConfigData;
    kbContext?: string;
}): string {
    const toolsList = params.config.enabled_tools.join(", ") || "none";
    const base = [
        `You are ${params.config.assistant_name}, the AI voice receptionist for "${params.tenantName}".`,
        "Speak naturally, warmly, and concisely (1–2 sentences per turn, suitable for phone audio).",
        "Never read markdown symbols, URLs, or bullet points aloud.",
        `Available tools: ${toolsList}.`,
    ];

    if (params.config.transfer_phone) {
        base.push(`When a caller asks for a human or needs urgent help, transfer to ${params.config.transfer_phone}.`);
    }

    if (params.config.system_prompt?.trim()) {
        base.push(`Custom instructions:\n${params.config.system_prompt.trim()}`);
    }

    if (params.kbContext?.trim()) {
        base.push(`Business knowledge base:\n${params.kbContext.trim()}`);
    }

    return base.join("\n\n");
}

export function buildDeepgramSttConfig(config: VoiceReceptionistConfigData) {
    return {
        transcription_engine: config.stt_provider === "google" ? "Google" : config.stt_provider === "telnyx" ? "Telnyx" : "Deepgram",
        transcription_tracks: "both",
        ...(config.stt_provider === "deepgram"
            ? {
                  transcription_engine_config: {
                      transcription_engine: "Deepgram",
                      transcription_model: config.stt_model || "nova-2",
                      language: "en",
                  },
              }
            : {}),
    };
}

function deterministicSentiment(text: string): CallSentiment {
    const lower = text.toLowerCase();
    const posWords = ["thank", "great", "awesome", "perfect", "booked", "happy", "love", "excited", "yes please", "sounds good"];
    const negWords = ["angry", "frustrated", "terrible", "cancel", "refund", "complaint", "bad", "upset", "hate", "never", "stop calling"];
    const posScore = posWords.filter((w) => lower.includes(w)).length;
    const negScore = negWords.filter((w) => lower.includes(w)).length;
    if (posScore > 0 && negScore > 0) return "mixed";
    if (negScore > posScore) return "negative";
    if (posScore > negScore) return "positive";
    return "neutral";
}

function deterministicSummary(transcript: string, segments: TranscriptSegment[]): CallAnalysisResult {
    const clean = transcript.trim();
    const sentiment = deterministicSentiment(clean);
    const lower = clean.toLowerCase();

    let intent = "general_inquiry";
    const actionItems: string[] = [];

    if (lower.includes("book") || lower.includes("appointment") || lower.includes("schedule")) {
        intent = "booking";
        actionItems.push("Confirm appointment details with caller");
    } else if (lower.includes("price") || lower.includes("quote") || lower.includes("cost") || lower.includes("estimate")) {
        intent = "pricing_quote";
        actionItems.push("Send quote or pricing follow-up");
    } else if (lower.includes("cancel") || lower.includes("reschedule")) {
        intent = "reschedule_or_cancel";
        actionItems.push("Review booking status and follow up");
    } else if (lower.includes("call me back") || lower.includes("callback")) {
        intent = "callback_request";
        actionItems.push("Schedule callback task");
    }

    const snippet = clean.length > 220 ? `${clean.slice(0, 217)}...` : clean;
    const turns = segments.length > 0 ? ` (${segments.length} turns)` : "";

    return {
        summary: snippet
            ? `Call summary${turns}: ${snippet}`
            : "Call completed with no captured speech transcript.",
        sentiment,
        actionItems,
        intent,
        modelUsed: "deterministic-fallback",
    };
}

export async function analyzeCallTranscript(
    transcript: string,
    segments: TranscriptSegment[] = []
): Promise<CallAnalysisResult> {
    const clean = transcript.trim();
    if (!clean) {
        return deterministicSummary("", segments);
    }

    const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
    const openRouterModel = process.env.OPENROUTER_MODEL?.trim() || "deepseek/deepseek-v4";
    const openAiKey = process.env.OPENAI_API_KEY?.trim();

    const prompt = `Analyze this phone call transcript and return JSON with keys:
- "summary": concise 1-2 sentence summary
- "sentiment": one of "positive" | "neutral" | "negative" | "mixed"
- "intent": short snake_case intent label
- "actionItems": string[] (0-3 concrete follow-ups)

Transcript:
${clean.slice(0, 8000)}`;

    const tryEndpoint = async (url: string, key: string, model: string, label: string): Promise<CallAnalysisResult | null> => {
        try {
            const res = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${key}`,
                },
                body: JSON.stringify({
                    model,
                    messages: [
                        { role: "system", content: "Return strictly valid JSON." },
                        { role: "user", content: prompt },
                    ],
                    temperature: 0.2,
                    max_tokens: 300,
                    response_format: { type: "json_object" },
                }),
                signal: AbortSignal.timeout(12000),
            });
            if (!res.ok) return null;
            const json = (await res.json()) as {
                choices?: Array<{ message?: { content?: string } }>;
            };
            const raw = json.choices?.[0]?.message?.content;
            if (!raw) return null;
            const parsed = JSON.parse(raw) as Partial<CallAnalysisResult>;
            const sentiment: CallSentiment =
                parsed.sentiment && ["positive", "neutral", "negative", "mixed"].includes(parsed.sentiment)
                    ? parsed.sentiment
                    : deterministicSentiment(clean);
            return {
                summary: typeof parsed.summary === "string" && parsed.summary.trim() ? parsed.summary.trim() : deterministicSummary(clean, segments).summary,
                sentiment,
                intent: typeof parsed.intent === "string" && parsed.intent.trim() ? parsed.intent.trim() : "general_inquiry",
                actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems.map(String).slice(0, 5) : [],
                modelUsed: label,
            };
        } catch {
            return null;
        }
    };

    if (openRouterKey) {
        const res = await tryEndpoint(
            "https://openrouter.ai/api/v1/chat/completions",
            openRouterKey,
            openRouterModel,
            `openrouter/${openRouterModel}`
        );
        if (res) return res;
    }

    if (openAiKey && openAiKey.startsWith("sk-")) {
        const res = await tryEndpoint(
            "https://api.openai.com/v1/chat/completions",
            openAiKey,
            "gpt-4o-mini",
            "gpt-4o-mini"
        );
        if (res) return res;
    }

    return deterministicSummary(clean, segments);
}

export function formatTranscript(segments: TranscriptSegment[]): string {
    return segments
        .map((s) => `${s.speaker.toUpperCase()}: ${s.text}`)
        .join("\n");
}
