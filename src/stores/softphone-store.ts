import { create } from "zustand";

export type SoftphoneCallState = "idle" | "connecting" | "ringing" | "active" | "ended";

export interface DialRequest {
    toNumber: string;
    contactId?: string | null;
    contactName?: string | null;
    voicemailDropId?: string | null;
    autoStart?: boolean;
}

interface SoftphoneStore {
    isOpen: boolean;
    isMinimized: boolean;
    dialNumber: string;
    contactId: string | null;
    contactName: string | null;
    activeCallId: string | null;
    callState: SoftphoneCallState;
    isMuted: boolean;
    isOnHold: boolean;
    isRecording: boolean;
    mode: "webrtc" | "call_control" | "simulated";
    startedAt: number | null;
    lastError: string | null;
    pendingDialNonce: number;

    setOpen: (open: boolean) => void;
    setMinimized: (minimized: boolean) => void;
    setDialNumber: (num: string) => void;
    appendDigit: (digit: string) => void;
    setMuted: (muted: boolean) => void;
    setOnHold: (hold: boolean) => void;
    setRecording: (rec: boolean) => void;
    setMode: (mode: "webrtc" | "call_control" | "simulated") => void;
    setCallSession: (patch: {
        callId?: string | null;
        callState: SoftphoneCallState;
        startedAt?: number | null;
        error?: string | null;
    }) => void;
    openAndDial: (req: DialRequest) => void;
    resetCall: () => void;
}

export const useSoftphoneStore = create<SoftphoneStore>((set) => ({
    isOpen: false,
    isMinimized: false,
    dialNumber: "",
    contactId: null,
    contactName: null,
    activeCallId: null,
    callState: "idle",
    isMuted: false,
    isOnHold: false,
    isRecording: false,
    mode: "call_control",
    startedAt: null,
    lastError: null,
    pendingDialNonce: 0,

    setOpen: (isOpen) => set({ isOpen, isMinimized: false }),
    setMinimized: (isMinimized) => set({ isMinimized }),
    setDialNumber: (dialNumber) => set({ dialNumber }),
    appendDigit: (digit) => set((s) => ({ dialNumber: `${s.dialNumber}${digit}` })),
    setMuted: (isMuted) => set({ isMuted }),
    setOnHold: (isOnHold) => set({ isOnHold }),
    setRecording: (isRecording) => set({ isRecording }),
    setMode: (mode) => set({ mode }),
    setCallSession: ({ callId, callState, startedAt, error }) =>
        set((s) => ({
            activeCallId: callId !== undefined ? callId : s.activeCallId,
            callState,
            startedAt: startedAt !== undefined ? startedAt : s.startedAt,
            lastError: error !== undefined ? error : null,
        })),
    openAndDial: (req) =>
        set((s) => ({
            isOpen: true,
            isMinimized: false,
            dialNumber: req.toNumber,
            contactId: req.contactId ?? null,
            contactName: req.contactName ?? null,
            lastError: null,
            pendingDialNonce: req.autoStart ? s.pendingDialNonce + 1 : s.pendingDialNonce,
        })),
    resetCall: () =>
        set({
            activeCallId: null,
            callState: "idle",
            isMuted: false,
            isOnHold: false,
            isRecording: false,
            startedAt: null,
            lastError: null,
        }),
}));
