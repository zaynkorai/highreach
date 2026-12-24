import { NextResponse } from "next/server";
import { getSessionWithRole } from "@/lib/auth/session";
import { hasPermission } from "@/lib/rbac/permissions";
import { TelephonyService } from "@/lib/services/telephony.service";

export async function GET(req: Request) {
    const session = await getSessionWithRole();
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!hasPermission(session.role, "conversations.read")) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const [calls, stats] = await Promise.all([
        TelephonyService.getCalls(session.tenantId, {
            direction: searchParams.get("direction") || undefined,
            status: searchParams.get("status") || undefined,
            handledBy: searchParams.get("handledBy") || undefined,
            contactId: searchParams.get("contactId") || undefined,
            search: searchParams.get("search") || undefined,
            limit: Number(searchParams.get("limit") || 100),
        }),
        TelephonyService.getCallStats(session.tenantId),
    ]);

    return NextResponse.json({ calls, stats });
}

export async function POST(req: Request) {
    const session = await getSessionWithRole();
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!hasPermission(session.role, "conversations.write")) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    try {
        const body = await req.json();
        const result = await TelephonyService.startOutboundCall({
            tenantId: session.tenantId,
            userId: session.user.id,
            input: body,
        });
        return NextResponse.json(result, { status: 201 });
    } catch (err) {
        return NextResponse.json(
            { error: err instanceof Error ? err.message : "Failed to initiate call" },
            { status: 400 }
        );
    }
}
