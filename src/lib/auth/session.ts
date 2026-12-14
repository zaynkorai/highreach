import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { auth } from "./auth";
import { db, members, users } from "@/lib/db";
import type { AppRole } from "@/lib/types/database";

export interface SessionUser {
    id: string;
    email: string;
    full_name?: string | null;
    tenant_id?: string;
    role?: AppRole;
    user_metadata?: Record<string, any>;
    app_metadata?: {
        tenant_id?: string;
        role?: AppRole;
    };
}

export interface SessionWithRole {
    user: SessionUser;
    tenantId: string;
    role: AppRole;
}

/**
 * Get current session with active organization (tenantId) and role via Better Auth.
 * Returns null if not authenticated or if no organization membership exists.
 */
export async function getSessionWithRole(): Promise<SessionWithRole | null> {
    try {
        const reqHeaders = await headers();
        const sessionData = await auth.api.getSession({
            headers: reqHeaders,
        });

        if (!sessionData?.user || !sessionData?.session) {
            return null;
        }

        const userId = sessionData.user.id;
        let activeTenantId =
            (sessionData.session as { activeOrganizationId?: string | null }).activeOrganizationId ??
            (sessionData.user as { tenantId?: string | null }).tenantId ??
            null;

        let activeRole: AppRole | null = null;

        if (activeTenantId) {
            const [membership] = await db
                .select({ role: members.role, organizationId: members.organizationId })
                .from(members)
                .where(and(eq(members.userId, userId), eq(members.organizationId, activeTenantId)))
                .limit(1);

            if (membership) {
                activeRole = membership.role as AppRole;
            } else {
                activeTenantId = null;
            }
        }

        if (!activeTenantId) {
            const [firstMembership] = await db
                .select({ role: members.role, organizationId: members.organizationId })
                .from(members)
                .where(eq(members.userId, userId))
                .limit(1);

            if (firstMembership) {
                activeTenantId = firstMembership.organizationId;
                activeRole = firstMembership.role as AppRole;
            }
        }

        if (!activeTenantId || !activeRole) {
            const [dbUser] = await db
                .select({ tenantId: users.tenantId, role: users.role })
                .from(users)
                .where(eq(users.id, userId))
                .limit(1);

            if (!dbUser?.tenantId) {
                return null;
            }
            activeTenantId = dbUser.tenantId;
            activeRole = (dbUser.role as AppRole) || "member";
        }

        const activeFullName =
            (sessionData.user as { fullName?: string | null }).fullName ||
            sessionData.user.name ||
            null;

        const user: SessionUser = {
            id: userId,
            email: sessionData.user.email,
            full_name: activeFullName,
            tenant_id: activeTenantId,
            role: activeRole,
            user_metadata: {
                full_name: activeFullName,
            },
            app_metadata: {
                tenant_id: activeTenantId,
                role: activeRole,
            },
        };

        return {
            user,
            tenantId: activeTenantId,
            role: activeRole,
        };
    } catch (error) {
        unstable_rethrow(error);
        console.error("Error validating Better Auth session:", error);
        return null;
    }
}

/**
 * Backward compatibility helper.
 */
export async function getSessionDetail() {
    const session = await getSessionWithRole();
    if (!session) {
        return { user: null, tenantId: null };
    }
    return {
        user: session.user,
        tenantId: session.tenantId,
    };
}
