import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { getSessionWithRole } from "@/lib/auth/session";
import { hasPermission } from "@/lib/rbac/permissions";
import { db, calls, voicemailDrops } from "@/lib/db";
import {
    dropVoicemailOnCall,
    hangupCall,
    sendCallDtmf,
    startCallRecording,
    stopCallRecording,
    transferCall,
} from "@/lib/telephony/telnyx-voice";

const callActionSchema = z.object({
    action: z.enum([
        "hangup",
        "transfer",
        "dtmf",
        "record_start",
        "record_stop",
        "voicemail_drop",
        "takeover",
    ]),
    target: z.string().optional(),
    digits: z.string().max(32).optional(),
    voicemailDropId: z.string().uuid().optional(),
});

export async function POST(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await getSessionWithRole();
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!hasPermission(session.role, "conversations.write")) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const [call] = await db
        .select()
        .from(calls)
        .where(and(eq(calls.id, id), eq(calls.tenantId, session.tenantId)))
        .limit(1);

    if (!call) {
        return NextResponse.json({ error: "Call not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = callActionSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: parsed.error.issues[0]?.message || "Invalid action" },
            { status: 400 }
        );
    }

    const { action, target, digits, voicemailDropId } = parsed.data;
    const controlId = call.callControlId;

    try {
        switch (action) {
            case "hangup": {
                if (controlId) await hangupCall(controlId);
                await db
                    .update(calls)
                    .set({
                        status: call.answeredAt ? "completed" : "no_answer",
                        endedAt: new Date(),
                        hangupCause: "user_hangup",
                        updatedAt: new Date(),
                    })
                    .where(and(eq(calls.id, id), eq(calls.tenantId, session.tenantId)));
                break;
            }
            case "transfer":
            case "takeover": {
                if (!target) {
                    return NextResponse.json({ error: "Target phone number is required" }, { status: 400 });
                }
                if (controlId) await transferCall(controlId, target);
                await db
                    .update(calls)
                    .set({
                        handledBy: "human",
                        notes: action === "takeover"
                            ? `${call.notes ? `${call.notes}\n` : ""}Human supervisor took over AI call to ${target}`
                            : call.notes,
                        updatedAt: new Date(),
                    })
                    .where(and(eq(calls.id, id), eq(calls.tenantId, session.tenantId)));
                break;
            }
            case "dtmf": {
                if (!digits) {
                    return NextResponse.json({ error: "Digits required" }, { status: 400 });
                }
                if (controlId) await sendCallDtmf(controlId, digits);
                break;
            }
            case "record_start": {
                if (controlId) await startCallRecording(controlId);
                break;
            }
            case "record_stop": {
                if (controlId) await stopCallRecording(controlId);
                break;
            }
            case "voicemail_drop": {
                const dropId = voicemailDropId || call.voicemailDropId;
                if (!dropId) {
                    return NextResponse.json({ error: "Select a voicemail drop first" }, { status: 400 });
                }
                const [drop] = await db
                    .select()
                    .from(voicemailDrops)
                    .where(and(eq(voicemailDrops.id, dropId), eq(voicemailDrops.tenantId, session.tenantId)))
                    .limit(1);
                if (!drop) {
                    return NextResponse.json({ error: "Voicemail drop not found" }, { status: 404 });
                }
                if (controlId) {
                    await dropVoicemailOnCall(controlId, {
                        audioUrl: drop.audioUrl,
                        scriptText: drop.scriptText,
                        voice: drop.voice,
                    });
                }
                await db
                    .update(calls)
                    .set({
                        status: "voicemail",
                        voicemailDropId: drop.id,
                        disposition: "left_voicemail",
                        updatedAt: new Date(),
                    })
                    .where(and(eq(calls.id, id), eq(calls.tenantId, session.tenantId)));
                break;
            }
        }

        return NextResponse.json({ success: true, action, simulated: !controlId });
    } catch (err) {
        console.error("Call action error:", err);
        return NextResponse.json(
            { error: err instanceof Error ? err.message : "Failed to execute call action" },
            { status: 500 }
        );
    }
}
