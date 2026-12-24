import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { getSessionWithRole } from "@/lib/auth/session";
import { db, calls } from "@/lib/db";
import { TelephonyService } from "@/lib/services/telephony.service";
import { runVoiceReceptionistTurn } from "@/lib/telephony/voice-tools";
import { hangupCall, speakOnCall, transferCall } from "@/lib/telephony/telnyx-voice";
import { timingSafeEqualStrings } from "@/lib/crypto";
import type { TranscriptSegment } from "@/types/telephony";

const voiceTurnSchema = z.object({
    callId: z.string().uuid().optional(),
    tenantId: z.string().uuid().optional(),
    utterance: z.string().min(1).max(2000),
    confidence: z.number().min(0).max(1).optional(),
    simulate: z.boolean().optional().default(false),
});

/**
 * GET /api/telephony/voice-gateway
 * Returns active AI Voice Receptionist calls and configuration for live oversight.
 */
export async function GET() {
    const session = await getSessionWithRole();
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const [config, activeCalls] = await Promise.all([
        TelephonyService.getVoiceConfig(session.tenantId),
        TelephonyService.getActiveAiCalls(session.tenantId),
    ]);
    return NextResponse.json({ config, activeCalls });
}

/**
 * POST /api/telephony/voice-gateway
 * Executes a single AI Voice Receptionist turn:
 * - Called by the dashboard voice simulator (session auth)
 * - Or by an external Voice Gateway / Deepgram STT relay (x-voice-gateway-secret)
 */
export async function POST(req: Request) {
    const body = await req.json();
    const parsed = voiceTurnSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Invalid voice turn payload" },
            { status: 400 }
        );
    }

    let tenantId: string | undefined;
    const providedSecret = req.headers.get("x-voice-gateway-secret");
    const expectedSecret = process.env.VOICE_GATEWAY_SECRET?.trim();

    if (expectedSecret && providedSecret && timingSafeEqualStrings(providedSecret, expectedSecret)) {
        tenantId = parsed.data.tenantId;
    } else {
        const session = await getSessionWithRole();
        if (!session) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        tenantId = session.tenantId;
    }

    if (!tenantId) {
        return NextResponse.json({ error: "Missing tenantId" }, { status: 400 });
    }

    let history: TranscriptSegment[] = [];
    let contactId: string | null = null;
    let callControlId: string | null = null;

    if (parsed.data.callId) {
        const [callRow] = await db
            .select()
            .from(calls)
            .where(and(eq(calls.id, parsed.data.callId), eq(calls.tenantId, tenantId)))
            .limit(1);
        if (callRow) {
            contactId = callRow.contactId;
            callControlId = callRow.callControlId;
            history = Array.isArray(callRow.transcriptSegments)
                ? (callRow.transcriptSegments as TranscriptSegment[])
                : [];
            await TelephonyService.appendTranscriptSegment(callRow.id, tenantId, {
                speaker: "caller",
                text: parsed.data.utterance,
                timestamp: new Date().toISOString(),
                confidence: parsed.data.confidence,
            });
        }
    }

    const turn = await runVoiceReceptionistTurn({
        tenantId,
        contactId,
        utterance: parsed.data.utterance,
        history,
    });

    if (parsed.data.callId) {
        await TelephonyService.appendTranscriptSegment(parsed.data.callId, tenantId, {
            speaker: "ai",
            text: turn.replyText,
            timestamp: new Date().toISOString(),
        });

        if (!parsed.data.simulate && callControlId) {
            const voiceConfig = await TelephonyService.getVoiceConfig(tenantId);
            if (turn.shouldTransfer && turn.transferPhone) {
                await transferCall(callControlId, turn.transferPhone).catch(() => {});
            } else {
                await speakOnCall(callControlId, turn.replyText, voiceConfig.tts_voice || "female").catch(() => {});
                if (turn.shouldHangup) {
                    await hangupCall(callControlId).catch(() => {});
                }
            }
        }
    }

    return NextResponse.json({ turn });
}
