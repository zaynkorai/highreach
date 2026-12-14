import crypto from "crypto";

const ENCRYPTED_PREFIX = "enc:v1:";
const IV_BYTES = 12;

function getSecretMaterial(): string {
    const secret =
        process.env.TOKEN_ENCRYPTION_KEY ||
        process.env.BETTER_AUTH_SECRET ||
        process.env.AUTH_SECRET ||
        process.env.JWT_SECRET;
    if (secret) return secret;
    if (process.env.NODE_ENV === "production") {
        throw new Error(
            "TOKEN_ENCRYPTION_KEY or BETTER_AUTH_SECRET must be set in production"
        );
    }
    return "highreach-dev-fallback-secret-change-in-production";
}

function deriveAesKey(): Buffer {
    return crypto
        .createHash("sha256")
        .update(`highreach:token-encryption:v1:${getSecretMaterial()}`)
        .digest();
}

/**
 * Encrypts a sensitive string (e.g. OAuth access/refresh token) using AES-256-GCM.
 */
export function encryptSecret(plaintext: string): string {
    if (!plaintext) return "";
    if (plaintext.startsWith(ENCRYPTED_PREFIX)) return plaintext;

    const key = deriveAesKey();
    const iv = crypto.randomBytes(IV_BYTES);
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
    const encrypted = Buffer.concat([
        cipher.update(plaintext, "utf8"),
        cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();

    return `${ENCRYPTED_PREFIX}${iv.toString("base64url")}.${authTag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

/**
 * Decrypts a value produced by `encryptSecret`.
 * Falls back to returning unprefixed legacy plaintext values untouched.
 */
export function decryptSecret(value: string): string {
    if (!value) return "";
    if (!value.startsWith(ENCRYPTED_PREFIX)) return value;

    const payload = value.slice(ENCRYPTED_PREFIX.length);
    const parts = payload.split(".");
    if (parts.length !== 3) {
        throw new Error("Malformed encrypted token payload");
    }

    const [ivB64, tagB64, dataB64] = parts;
    const key = deriveAesKey();
    const iv = Buffer.from(ivB64, "base64url");
    const authTag = Buffer.from(tagB64, "base64url");
    const encrypted = Buffer.from(dataB64, "base64url");

    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);

    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}

/**
 * Constant-time string comparison via SHA-256 digest equality.
 */
export function timingSafeEqualStrings(a: string, b: string): boolean {
    const hashA = crypto.createHash("sha256").update(a).digest();
    const hashB = crypto.createHash("sha256").update(b).digest();
    return crypto.timingSafeEqual(hashA, hashB);
}
