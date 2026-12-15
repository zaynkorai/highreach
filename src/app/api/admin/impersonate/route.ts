import { db, members, sessions, users } from "@/lib/db";
import { and, eq } from "drizzle-orm";
import { logAuditEvent, AUDIT_ACTIONS } from "@/lib/audit";
import { timingSafeEqualStrings } from "@/lib/crypto";
import { NextResponse, type NextRequest } from "next/server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
    const authHeader = request.headers.get("authorization");
    const serviceKey = process.env.ADMIN_SECRET;

    if (!serviceKey || !authHeader || !timingSafeEqualStrings(authHeader, `Bearer ${serviceKey}`)) {
        return NextResponse.json(
            { error: "Unauthorized — valid admin secret required" },
            { status: 401 }
        );
    }

    const body = await request.json();
    const { targetUserId, reason, adminId } = body;

    if (
        typeof targetUserId !== "string" ||
        !UUID_REGEX.test(targetUserId) ||
        typeof reason !== "string" ||
        !reason.trim() ||
        typeof adminId !== "string" ||
        !adminId.trim()
    ) {
        return NextResponse.json(
            { error: "Missing or invalid required fields: targetUserId, reason, adminId" },
            { status: 400 }
        );
    }

    const [user] = await db.select().from(users).where(eq(users.id, targetUserId)).limit(1);

    if (!user) {
        return NextResponse.json(
            { error: "Target user not found" },
            { status: 404 }
        );
    }

    const [membership] = user.tenantId
        ? await db
              .select({ organizationId: members.organizationId, role: members.role })
              .from(members)
              .where(and(eq(members.userId, user.id), eq(members.organizationId, user.tenantId)))
              .limit(1)
        : await db
              .select({ organizationId: members.organizationId, role: members.role })
              .from(members)
              .where(eq(members.userId, user.id))
              .limit(1);

    if (!membership) {
        return NextResponse.json(
            { error: "Target user has no active organization membership" },
            { status: 404 }
        );
    }

    const token = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await db.insert(sessions).values({
        userId: user.id,
        token,
        expiresAt,
        activeOrganizationId: membership.organizationId,
    });

    await logAuditEvent({
        tenantId: membership.organizationId,
        userId: adminId,
        action: AUDIT_ACTIONS.IMPERSONATION_STARTED,
        resourceType: "user",
        resourceId: targetUserId,
        metadata: { reason: reason.trim(), target_role: membership.role },
    });

    return NextResponse.json({
        success: true,
        token,
        tenantId: membership.organizationId,
        role: membership.role,
    });
}
