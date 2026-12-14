import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { encryptSecret, decryptSecret, timingSafeEqualStrings } from "../lib/crypto.ts";
import { createOAuthState, verifyOAuthState } from "../lib/integrations/oauth-state.ts";

describe("Security Primitives", () => {
    describe("OAuth token encryption at rest", () => {
        it("encrypts and decrypts secrets round-trip with unique IVs", () => {
            const token = "ya29.a0AfH6SMBx-example-oauth-access-token";
            const enc1 = encryptSecret(token);
            const enc2 = encryptSecret(token);

            assert.ok(enc1.startsWith("enc:v1:"));
            assert.notEqual(enc1, token);
            assert.notEqual(enc1, enc2);
            assert.equal(decryptSecret(enc1), token);
            assert.equal(decryptSecret(enc2), token);
        });

        it("is idempotent when encrypting an already encrypted value", () => {
            const encrypted = encryptSecret("refresh-token-123");
            assert.equal(encryptSecret(encrypted), encrypted);
            assert.equal(decryptSecret(encrypted), "refresh-token-123");
        });

        it("preserves legacy plaintext tokens on decrypt", () => {
            assert.equal(decryptSecret("legacy-plaintext-token"), "legacy-plaintext-token");
            assert.equal(decryptSecret(""), "");
            assert.equal(encryptSecret(""), "");
        });

        it("throws on tampered ciphertext", () => {
            const encrypted = encryptSecret("sensitive-token");
            const parts = encrypted.slice("enc:v1:".length).split(".");
            const tampered = `enc:v1:${parts[0]}.${parts[1]}.${parts[2].slice(0, -2)}AA`;
            assert.throws(() => decryptSecret(tampered));
        });
    });

    describe("OAuth state CSRF verification", () => {
        it("verifies a freshly signed OAuth state payload", () => {
            const state = createOAuthState({ userId: "user-1", tenantId: "tenant-1" });
            const verified = verifyOAuthState(state);
            assert.ok(verified);
            assert.equal(verified.userId, "user-1");
            assert.equal(verified.tenantId, "tenant-1");
        });

        it("rejects unsigned base64 state payloads (prevents tenant hijack)", () => {
            const forged = Buffer.from(
                JSON.stringify({ userId: "victim", tenantId: "victim-tenant", timestamp: Date.now() })
            ).toString("base64");
            assert.equal(verifyOAuthState(forged), null);
        });

        it("rejects tampered signatures and malformed states", () => {
            const state = createOAuthState({ userId: "user-1", tenantId: "tenant-1" });
            const [payload, sig] = state.split(".");
            const badSig = `${sig.slice(0, -1)}${sig.endsWith("A") ? "B" : "A"}`;
            assert.equal(verifyOAuthState(`${payload}.${badSig}`), null);
            assert.equal(verifyOAuthState(""), null);
            assert.equal(verifyOAuthState("a.b.c"), null);
        });
    });

    describe("timingSafeEqualStrings", () => {
        it("returns true for identical strings and false for different strings or lengths", () => {
            assert.equal(timingSafeEqualStrings("Bearer secret-123", "Bearer secret-123"), true);
            assert.equal(timingSafeEqualStrings("Bearer secret-123", "Bearer secret-124"), false);
            assert.equal(timingSafeEqualStrings("short", "much-longer-string"), false);
        });
    });
});
