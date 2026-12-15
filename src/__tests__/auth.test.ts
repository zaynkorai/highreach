import test from "node:test";
import assert from "node:assert/strict";
import { hasPermission, hasAllPermissions } from "../lib/rbac/permissions.ts";

test("Auth & RBAC Configuration", async (t) => {
    await t.test("RBAC role permission matrix", async (st) => {
        await st.test("owner has full billing and team management permissions", () => {
            assert.equal(hasPermission("owner", "billing.read"), true);
            assert.equal(hasPermission("owner", "billing.write"), true);
            assert.equal(hasPermission("owner", "team.remove"), true);
            assert.equal(hasPermission("owner", "team.change_role"), true);
        });

        await st.test("admin can invite and edit settings but cannot remove members, change roles, or write billing", () => {
            assert.equal(hasPermission("admin", "team.invite"), true);
            assert.equal(hasPermission("admin", "settings.write"), true);
            assert.equal(hasPermission("admin", "team.remove"), false);
            assert.equal(hasPermission("admin", "team.change_role"), false);
            assert.equal(hasPermission("admin", "billing.write"), false);
        });

        await st.test("member cannot manage team or billing", () => {
            assert.equal(hasPermission("member", "team.invite"), false);
            assert.equal(hasPermission("member", "team.remove"), false);
            assert.equal(hasPermission("member", "team.change_role"), false);
            assert.equal(hasPermission("member", "billing.read"), false);
        });

        await st.test("hasAllPermissions validates multiple permissions", () => {
            assert.equal(hasAllPermissions("owner", ["contacts.read", "contacts.write"]), true);
            assert.equal(hasAllPermissions("member", ["contacts.read", "team.remove"]), false);
        });
    });
});
