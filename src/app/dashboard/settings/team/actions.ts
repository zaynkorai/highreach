"use server";

import { headers } from "next/headers";
import { requirePermission } from "@/lib/rbac/guard";
import { auth, getAppUrl } from "@/lib/auth/auth";
import { db, members, invitations, users, sessions } from "@/lib/db";
import { eq, and, desc, asc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { AppRole } from "@/lib/types/database";

/**
 * Invite a new team member by email via Better Auth organization plugin.
 * Requires 'team.invite' permission (owner / admin only).
 */
export async function inviteTeamMember(data: {
    email: string;
    role: AppRole;
}) {
    const session = await requirePermission("team.invite");

    if (data.role === "owner") {
        return { success: false, error: "Cannot invite as owner" };
    }

    if (session.role === "admin" && data.role === "admin") {
        return { success: false, error: "Only owners can invite admins" };
    }

    try {
        const reqHeaders = await headers();
        const invitation = await auth.api.createInvitation({
            headers: reqHeaders,
            body: {
                email: data.email.toLowerCase().trim(),
                role: data.role,
                organizationId: session.tenantId,
            },
        });

        const appUrl = getAppUrl();
        const inviteUrl = `${appUrl}/api/tenant/invite/accept?token=${invitation.id}`;

        revalidatePath("/dashboard/settings/team");
        return { success: true, inviteUrl, token: invitation.id };
    } catch (error: any) {
        const message = error?.body?.message || error?.message || "Failed to send invitation";
        return { success: false, error: message };
    }
}

/**
 * Remove a team member from the organization.
 * Requires 'team.remove' permission (owner only).
 */
export async function removeTeamMember(memberId: string) {
    const session = await requirePermission("team.remove");

    const [member] = await db
        .select()
        .from(members)
        .where(
            and(
                eq(members.id, memberId),
                eq(members.organizationId, session.tenantId)
            )
        )
        .limit(1);

    if (!member) {
        return { success: false, error: "Member not found" };
    }

    if (member.userId === session.user.id) {
        return { success: false, error: "Cannot remove yourself" };
    }

    if (member.role === "owner") {
        return { success: false, error: "Cannot remove an owner" };
    }

    try {
        const reqHeaders = await headers();
        await auth.api.removeMember({
            headers: reqHeaders,
            body: {
                memberIdOrEmail: memberId,
                organizationId: session.tenantId,
            },
        });

        const [nextMembership] = await db
            .select({
                organizationId: members.organizationId,
                role: members.role,
            })
            .from(members)
            .where(eq(members.userId, member.userId))
            .limit(1);

        await Promise.all([
            db
                .update(users)
                .set({
                    tenantId: nextMembership?.organizationId ?? null,
                    role: nextMembership?.role ?? "member",
                    updatedAt: new Date(),
                })
                .where(eq(users.id, member.userId)),
            db
                .update(sessions)
                .set({
                    activeOrganizationId: nextMembership?.organizationId ?? null,
                    updatedAt: new Date(),
                })
                .where(
                    and(
                        eq(sessions.userId, member.userId),
                        eq(sessions.activeOrganizationId, session.tenantId)
                    )
                ),
        ]);

        revalidatePath("/dashboard/settings/team");
        return { success: true };
    } catch (error: any) {
        const message = error?.body?.message || error?.message || "Failed to remove member";
        return { success: false, error: message };
    }
}

/**
 * Change a team member's role.
 * Requires 'team.change_role' permission (owner only).
 */
export async function changeTeamMemberRole(memberId: string, newRole: AppRole) {
    const session = await requirePermission("team.change_role");

    if (newRole === "owner") {
        return { success: false, error: "Cannot promote to owner" };
    }

    const [member] = await db
        .select()
        .from(members)
        .where(
            and(
                eq(members.id, memberId),
                eq(members.organizationId, session.tenantId)
            )
        )
        .limit(1);

    if (!member) {
        return { success: false, error: "Member not found" };
    }

    if (member.role === "owner") {
        return { success: false, error: "Cannot change owner's role" };
    }

    try {
        const reqHeaders = await headers();
        await auth.api.updateMemberRole({
            headers: reqHeaders,
            body: {
                memberId,
                role: newRole,
                organizationId: session.tenantId,
            },
        });

        await db
            .update(users)
            .set({ role: newRole, updatedAt: new Date() })
            .where(eq(users.id, member.userId));

        revalidatePath("/dashboard/settings/team");
        return { success: true };
    } catch (error: any) {
        const message = error?.body?.message || error?.message || "Failed to update role";
        return { success: false, error: message };
    }
}

/**
 * Revoke a pending invitation.
 * Requires 'team.invite' permission.
 */
export async function revokeInvitation(invitationId: string) {
    const session = await requirePermission("team.invite");

    const [invitation] = await db
        .select({ id: invitations.id })
        .from(invitations)
        .where(
            and(
                eq(invitations.id, invitationId),
                eq(invitations.organizationId, session.tenantId)
            )
        )
        .limit(1);

    if (!invitation) {
        return { success: false, error: "Invitation not found" };
    }

    try {
        const reqHeaders = await headers();
        await auth.api.cancelInvitation({
            headers: reqHeaders,
            body: {
                invitationId,
            },
        });

        revalidatePath("/dashboard/settings/team");
        return { success: true };
    } catch (error: any) {
        const message = error?.body?.message || error?.message || "Failed to revoke invitation";
        return { success: false, error: message };
    }
}

/**
 * Get all team members and pending invitations for the current organization.
 */
export async function getTeamData() {
    const session = await requirePermission("team.read");

    const [membersRows, invitationsRows] = await Promise.all([
        db
            .select({
                member: members,
                user: users,
            })
            .from(members)
            .innerJoin(users, eq(members.userId, users.id))
            .where(eq(members.organizationId, session.tenantId))
            .orderBy(asc(members.createdAt)),

        db
            .select()
            .from(invitations)
            .where(
                and(
                    eq(invitations.organizationId, session.tenantId),
                    eq(invitations.status, "pending")
                )
            )
            .orderBy(desc(invitations.createdAt)),
    ]);

    const mappedMembers = membersRows.map(({ member, user }) => ({
        id: member.id,
        tenant_id: member.organizationId,
        user_id: member.userId,
        role: member.role as AppRole,
        invited_by: null,
        invited_at: null,
        accepted_at: member.createdAt.toISOString(),
        created_at: member.createdAt.toISOString(),
        updated_at: member.createdAt.toISOString(),
        users: {
            email: user.email,
            full_name: user.fullName || user.name || null,
        },
    }));

    const mappedInvitations = invitationsRows.map((inv) => ({
        id: inv.id,
        tenant_id: inv.organizationId,
        email: inv.email,
        role: inv.role as AppRole,
        token: inv.id,
        invited_by: inv.inviterId,
        expires_at: inv.expiresAt.toISOString(),
        accepted_at: inv.status === "accepted" ? inv.createdAt.toISOString() : null,
        created_at: inv.createdAt.toISOString(),
    }));

    return {
        members: mappedMembers,
        invitations: mappedInvitations,
        currentUserId: session.user.id,
        currentRole: session.role,
    };
}
