import { telnyx, normalizePhone } from "@/lib/telnyx";
import { encodeClientState } from "./voice-ai";
import type { IvrMenuOption, VoiceReceptionistConfigData } from "@/types/telephony";

export interface DialCallParams {
    from: string;
    to: string;
    connectionId?: string;
    webhookUrl?: string;
    record?: boolean;
    amd?: boolean;
    clientState?: Record<string, unknown>;
}

export interface DialCallResult {
    callControlId?: string;
    callLegId?: string;
    callSessionId?: string;
    recordingId?: string;
    simulated: boolean;
}

export function getTelnyxConnectionId(): string | undefined {
    return process.env.TELNYX_CONNECTION_ID?.trim() || undefined;
}

export function getTelnyxWebhookUrl(): string | undefined {
    const explicit = process.env.TELNYX_WEBHOOK_URL?.trim();
    if (explicit) return explicit;
    const base = process.env.NEXT_PUBLIC_APP_URL?.trim();
    if (!base) return undefined;
    return `${base.replace(/\/$/, "")}/api/webhooks/telnyx`;
}

/**
 * Generates a short-lived WebRTC JWT token via Telnyx Telephony Credentials.
 * Returns null if TELNYX_API_KEY or TELNYX_CONNECTION_ID is not configured.
 */
export async function createWebRtcToken(identityName: string): Promise<{
    token: string;
    credentialId: string;
    sipUsername?: string;
    expiresAt?: string;
} | null> {
    const connectionId = getTelnyxConnectionId();
    if (!telnyx || !connectionId) return null;

    const created = await telnyx.telephonyCredentials.create({
        connection_id: connectionId,
        name: identityName.slice(0, 64),
        tag: "highreach_softphone",
    });

    const credentialId = created.data?.id;
    if (!credentialId) {
        throw new Error("Telnyx did not return a telephony credential ID");
    }

    const token = await telnyx.telephonyCredentials.createToken(credentialId);
    return {
        token: typeof token === "string" ? token : String(token),
        credentialId,
        sipUsername: created.data?.sip_username,
        expiresAt: created.data?.expires_at,
    };
}

export async function initiateOutboundCall(params: DialCallParams): Promise<DialCallResult> {
    const connectionId = params.connectionId || getTelnyxConnectionId();
    if (!telnyx || !connectionId) {
        return { simulated: true };
    }

    const res = await telnyx.calls.dial({
        connection_id: connectionId,
        from: normalizePhone(params.from),
        to: normalizePhone(params.to),
        ...(params.webhookUrl || getTelnyxWebhookUrl()
            ? { webhook_url: params.webhookUrl || getTelnyxWebhookUrl() }
            : {}),
        ...(params.record ? { record: "record-from-answer" as const, record_channels: "dual" as const, record_format: "mp3" as const } : {}),
        ...(params.amd ? { answering_machine_detection: "detect_beep" as const } : {}),
        ...(params.clientState ? { client_state: encodeClientState(params.clientState) } : {}),
    });

    return {
        callControlId: res.data?.call_control_id,
        callLegId: res.data?.call_leg_id,
        callSessionId: res.data?.call_session_id,
        recordingId: res.data?.recording_id,
        simulated: false,
    };
}

export async function answerCall(callControlId: string, clientState?: Record<string, unknown>) {
    if (!telnyx) return;
    await telnyx.calls.actions.answer(callControlId, {
        ...(clientState ? { client_state: encodeClientState(clientState) } : {}),
    });
}

export async function hangupCall(callControlId: string) {
    if (!telnyx) return;
    await telnyx.calls.actions.hangup(callControlId, {});
}

export async function speakOnCall(
    callControlId: string,
    text: string,
    voice: string = "female",
    clientState?: Record<string, unknown>
) {
    if (!telnyx) return;
    await telnyx.calls.actions.speak(callControlId, {
        payload: text,
        voice,
        ...(clientState ? { client_state: encodeClientState(clientState) } : {}),
    });
}

export async function playAudioOnCall(
    callControlId: string,
    audioUrl: string,
    clientState?: Record<string, unknown>
) {
    if (!telnyx) return;
    await telnyx.calls.actions.startPlayback(callControlId, {
        audio_url: audioUrl,
        ...(clientState ? { client_state: encodeClientState(clientState) } : {}),
    });
}

export async function dropVoicemailOnCall(
    callControlId: string,
    drop: { audioUrl?: string | null; scriptText?: string | null; voice?: string }
) {
    if (!telnyx) return { simulated: true };
    if (drop.audioUrl) {
        await playAudioOnCall(callControlId, drop.audioUrl, { voicemail_dropped: true });
        return { simulated: false, mode: "audio" as const };
    }
    if (drop.scriptText) {
        await speakOnCall(callControlId, drop.scriptText, drop.voice || "female", { voicemail_dropped: true });
        return { simulated: false, mode: "tts" as const };
    }
    return { simulated: true };
}

export async function transferCall(callControlId: string, toNumber: string) {
    if (!telnyx) return;
    await telnyx.calls.actions.transfer(callControlId, {
        to: normalizePhone(toNumber),
    });
}

export async function sendCallDtmf(callControlId: string, digits: string) {
    if (!telnyx) return;
    await telnyx.calls.actions.sendDtmf(callControlId, { digits });
}

export async function startCallRecording(callControlId: string) {
    if (!telnyx) return;
    await telnyx.calls.actions.startRecording(callControlId, {
        channels: "dual",
        format: "mp3",
    });
}

export async function stopCallRecording(callControlId: string) {
    if (!telnyx) return;
    await telnyx.calls.actions.stopRecording(callControlId, {});
}

export async function startCallTranscription(callControlId: string, provider: "deepgram" | "telnyx" | "google" = "deepgram") {
    if (!telnyx) return;
    const engine = provider === "google" ? "Google" : provider === "telnyx" ? "Telnyx" : "Deepgram";
    await telnyx.calls.actions.startTranscription(callControlId, {
        transcription_engine: engine,
        transcription_tracks: "both",
    });
}

export async function gatherDtmfWithSpeak(params: {
    callControlId: string;
    greetingText: string;
    timeoutSeconds: number;
    menuOptions: IvrMenuOption[];
    voice?: string;
    clientState?: Record<string, unknown>;
}) {
    if (!telnyx) return;
    const validDigits = params.menuOptions.map((o) => o.digit).join("") || "0123456789";
    await telnyx.calls.actions.gatherUsingSpeak(params.callControlId, {
        language: "en-US",
        payload: params.greetingText,
        voice: params.voice || "female",
        maximum_digits: 1,
        minimum_digits: 1,
        valid_digits: validDigits,
        timeout_millis: Math.max(5, params.timeoutSeconds) * 1000,
        ...(params.clientState ? { client_state: encodeClientState(params.clientState) } : {}),
    });
}

export async function startAiVoiceSession(params: {
    callControlId: string;
    config: VoiceReceptionistConfigData;
    callId: string;
    tenantId: string;
}) {
    if (!telnyx) return;
    if (params.config.record_calls) {
        await startCallRecording(params.callControlId).catch(() => {});
    }
    if (params.config.transcribe_calls) {
        await startCallTranscription(params.callControlId, params.config.stt_provider).catch(() => {});
    }
    await speakOnCall(params.callControlId, params.config.greeting_text, params.config.tts_voice || "female", {
        mode: "ai_voice",
        call_id: params.callId,
        tenant_id: params.tenantId,
    });
}

export async function fetchTelnyxRecordingUrl(recordingId: string): Promise<string | null> {
    if (!telnyx || !recordingId) return null;
    try {
        const res = await telnyx.recordings.retrieve(recordingId);
        return res.data?.download_urls?.mp3 || res.data?.download_urls?.wav || null;
    } catch {
        return null;
    }
}

const VALID_VERTICALS = new Set([
    "REAL_ESTATE", "HEALTHCARE", "ENERGY", "ENTERTAINMENT", "RETAIL", "AGRICULTURE",
    "INSURANCE", "EDUCATION", "HOSPITALITY", "FINANCIAL", "GAMBLING", "CONSTRUCTION",
    "NGO", "MANUFACTURING", "GOVERNMENT", "TECHNOLOGY", "COMMUNICATION",
]);

type TelnyxVertical =
    | "REAL_ESTATE" | "HEALTHCARE" | "ENERGY" | "ENTERTAINMENT" | "RETAIL" | "AGRICULTURE"
    | "INSURANCE" | "EDUCATION" | "HOSPITALITY" | "FINANCIAL" | "GAMBLING" | "CONSTRUCTION"
    | "NGO" | "MANUFACTURING" | "GOVERNMENT" | "TECHNOLOGY" | "COMMUNICATION";

function normalizeVertical(v: string): TelnyxVertical {
    const upper = v.trim().toUpperCase();
    return (VALID_VERTICALS.has(upper) ? upper : "TECHNOLOGY") as TelnyxVertical;
}

export async function submit10DlcBrand(params: {
    displayName: string;
    companyName: string;
    ein: string;
    entityType: string;
    vertical: string;
    email?: string;
    phone?: string;
    street?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    website?: string;
}): Promise<{ brandId?: string; status: string; simulated: boolean }> {
    if (!telnyx) {
        return { status: "pending", simulated: true };
    }
    const res = await telnyx.messaging10dlc.brand.create({
        displayName: params.displayName,
        companyName: params.companyName,
        ein: params.ein,
        entityType: params.entityType as "PRIVATE_PROFIT" | "PUBLIC_PROFIT" | "NON_PROFIT" | "GOVERNMENT" | "SOLE_PROPRIETOR",
        vertical: normalizeVertical(params.vertical),
        email: params.email || "compliance@example.com",
        country: "US",
        ...(params.phone ? { phone: normalizePhone(params.phone) } : {}),
        ...(params.street ? { street: params.street } : {}),
        ...(params.city ? { city: params.city } : {}),
        ...(params.state ? { state: params.state } : {}),
        ...(params.postalCode ? { postalCode: params.postalCode } : {}),
        ...(params.website ? { website: params.website } : {}),
    });
    return {
        brandId: res.brandId,
        status: res.identityStatus === "VERIFIED" ? "verified" : "pending",
        simulated: false,
    };
}

export async function fetch10DlcBrandStatus(brandId: string): Promise<string | null> {
    if (!telnyx || !brandId) return null;
    try {
        const res = await telnyx.messaging10dlc.brand.retrieve(brandId);
        const s = String(res.identityStatus || "").toUpperCase();
        if (s === "VETTED_VERIFIED") return "vetted";
        if (s === "VERIFIED") return "verified";
        if (s === "FAILED") return "failed";
        return "pending";
    } catch {
        return null;
    }
}
