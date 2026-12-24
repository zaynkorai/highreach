import { NextResponse } from "next/server";
import { getSessionWithRole } from "@/lib/auth/session";
import { createWebRtcToken, getTelnyxConnectionId } from "@/lib/telephony/telnyx-voice";
import { telnyx } from "@/lib/telnyx";
import { db, tenants } from "@/lib/db";
import { eq } from "drizzle-orm";

export async function GET() {
    const session = await getSessionWithRole();
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [tenant] = await db
        .select({ phoneNumber: tenants.phoneNumber })
        .from(tenants)
        .where(eq(tenants.id, session.tenantId))
        .limit(1);

    const hasApiKey = Boolean(telnyx);
    const hasConnectionId = Boolean(getTelnyxConnectionId());

    if (!hasApiKey || !hasConnectionId) {
        return NextResponse.json({
            configured: false,
            mode: hasApiKey ? "call_control" : "simulated",
            callerId: tenant?.phoneNumber || null,
            reason: !hasApiKey
                ? "TELNYX_API_KEY is not configured"
                : "TELNYX_CONNECTION_ID is not configured (using server Call Control mode)",
        });
    }

    try {
        const result = await createWebRtcToken(`hr-${session.tenantId.slice(0, 8)}-${session.user.id.slice(0, 8)}`);
        if (!result) {
            return NextResponse.json({
                configured: false,
                mode: "call_control",
                callerId: tenant?.phoneNumber || null,
            });
        }
        return NextResponse.json({
            configured: true,
            mode: "webrtc",
            callerId: tenant?.phoneNumber || null,
            token: result.token,
            credentialId: result.credentialId,
            sipUsername: result.sipUsername,
            expiresAt: result.expiresAt,
        });
    } catch (err) {
        console.error("Failed to create Telnyx WebRTC token:", err);
        return NextResponse.json(
            {
                configured: false,
                mode: "call_control",
                callerId: tenant?.phoneNumber || null,
                error: err instanceof Error ? err.message : "Token generation failed",
            },
            { status: 500 }
        );
    }
}
