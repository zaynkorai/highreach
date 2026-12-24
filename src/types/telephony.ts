export type CallDirection = "inbound" | "outbound";
export type CallStatus =
    | "initiated"
    | "ringing"
    | "answered"
    | "completed"
    | "missed"
    | "busy"
    | "no_answer"
    | "failed"
    | "voicemail";
export type CallHandler = "human" | "ai" | "ivr" | "voicemail";
export type CallSentiment = "positive" | "neutral" | "negative" | "mixed";

export interface TranscriptSegment {
    speaker: "caller" | "agent" | "ai" | "system";
    text: string;
    timestamp: string;
    confidence?: number;
}

export interface CallLogItem {
    id: string;
    tenant_id: string;
    contact_id: string | null;
    contact_name?: string | null;
    user_id: string | null;
    direction: CallDirection;
    from_number: string;
    to_number: string;
    status: CallStatus;
    duration_seconds: number;
    hangup_cause: string | null;
    call_control_id: string | null;
    call_leg_id: string | null;
    call_session_id: string | null;
    recording_id: string | null;
    recording_url: string | null;
    recording_duration_seconds: number | null;
    voicemail_drop_id: string | null;
    disposition: string | null;
    notes: string | null;
    handled_by: CallHandler;
    transcript: string | null;
    transcript_segments: TranscriptSegment[];
    ai_summary: string | null;
    ai_sentiment: CallSentiment | null;
    ai_metadata: Record<string, unknown>;
    started_at: string;
    answered_at: string | null;
    ended_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface CallStats {
    total: number;
    inbound: number;
    outbound: number;
    answered: number;
    missed: number;
    voicemail: number;
    aiHandled: number;
    answerRate: number;
    avgDurationSeconds: number;
    totalDurationSeconds: number;
    withRecordings: number;
}

export interface VoicemailDropItem {
    id: string;
    tenant_id: string;
    name: string;
    audio_url: string | null;
    script_text: string | null;
    voice: string;
    duration_seconds: number;
    created_by: string | null;
    created_at: string;
    updated_at: string;
}

export type DialerQueueStatus = "idle" | "active" | "paused" | "completed";
export type DialerItemStatus = "pending" | "dialing" | "completed" | "skipped" | "failed";

export interface DialerQueueSummary {
    id: string;
    tenant_id: string;
    name: string;
    contact_view_id: string | null;
    filters: Record<string, unknown>;
    voicemail_drop_id: string | null;
    status: DialerQueueStatus;
    total_items: number;
    completed_items: number;
    created_at: string;
    updated_at: string;
}

export interface DialerQueueContactItem {
    id: string;
    queue_id: string;
    contact_id: string;
    position: number;
    status: DialerItemStatus;
    call_id: string | null;
    disposition: string | null;
    notes: string | null;
    attempted_at: string | null;
    completed_at: string | null;
    contact: {
        id: string;
        first_name: string;
        last_name: string | null;
        phone: string | null;
        email: string | null;
        tags: string[];
        dnd_call: boolean;
        dnd_all: boolean;
    };
}

export type BrandStatus = "unregistered" | "pending" | "verified" | "vetted" | "failed";
export type CampaignStatus = "unregistered" | "pending" | "active" | "suspended" | "failed";

export interface TelephonyComplianceData {
    id?: string;
    tenant_id: string;
    brand_name: string | null;
    brand_ein: string | null;
    brand_entity_type: string;
    brand_vertical: string;
    telnyx_brand_id: string | null;
    brand_status: BrandStatus;
    campaign_use_case: string;
    campaign_description: string | null;
    sample_messages: string[];
    telnyx_campaign_id: string | null;
    campaign_status: CampaignStatus;
    tcpa_quiet_hours_enabled: boolean;
    quiet_hours_start: string;
    quiet_hours_end: string;
    default_timezone: string;
    enforce_on_sms: boolean;
    enforce_on_calls: boolean;
    override_notes: string | null;
}

export type IvrActionType = "forward" | "ring_group" | "ai_voice" | "voicemail" | "hangup";
export type RingStrategy = "simultaneous" | "round_robin" | "sequential";

export interface IvrMenuOption {
    digit: string;
    label: string;
    action: IvrActionType;
    target?: string;
}

export interface RingGroupMember {
    userId?: string;
    name: string;
    phone: string;
    timeoutSeconds?: number;
}

export interface IvrRouteItem {
    id: string;
    tenant_id: string;
    name: string;
    phone_number: string | null;
    greeting_text: string;
    greeting_audio_url: string | null;
    timeout_seconds: number;
    menu_options: IvrMenuOption[];
    ring_group_members: RingGroupMember[];
    ring_strategy: RingStrategy;
    fallback_action: Exclude<IvrActionType, "ring_group">;
    fallback_target: string | null;
    business_hours_only: boolean;
    business_hours: {
        timezone?: string;
        days?: number[];
        start?: string;
        end?: string;
    };
    after_hours_action: Exclude<IvrActionType, "ring_group">;
    after_hours_target: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export type VoiceToolId =
    | "search_kb"
    | "check_availability"
    | "book_appointment"
    | "update_contact"
    | "create_task"
    | "transfer_human";

export interface VoiceReceptionistConfigData {
    id?: string;
    tenant_id: string;
    is_enabled: boolean;
    assistant_name: string;
    greeting_text: string;
    system_prompt: string | null;
    stt_provider: "deepgram" | "telnyx" | "google";
    stt_model: string;
    tts_provider: "telnyx" | "elevenlabs" | "deepgram" | "openai";
    tts_voice: string;
    llm_model: string;
    enabled_tools: VoiceToolId[];
    transfer_phone: string | null;
    record_calls: boolean;
    transcribe_calls: boolean;
    sentiment_analysis_enabled: boolean;
    barge_in_enabled: boolean;
    max_call_duration_seconds: number;
    fallback_to_voicemail: boolean;
}
