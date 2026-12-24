"use client";

import { useEffect, useState } from "react";
import {
    Phone,
    PhoneOff,
    Mic,
    MicOff,
    Pause,
    Play,
    Minimize2,
    X,
    Delete,
    Disc,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useSoftphoneStore } from "@/stores/softphone-store";

const KEYPAD = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];

function formatTimer(startedAt: number | null, tick: number): string {
    if (!startedAt) return "00:00";
    const elapsed = Math.max(0, Math.floor((tick - startedAt) / 1000));
    const m = Math.floor(elapsed / 60);
    const s = elapsed % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function SoftphoneWidget() {
    const {
        isOpen,
        isMinimized,
        dialNumber,
        contactId,
        contactName,
        activeCallId,
        callState,
        isMuted,
        isOnHold,
        isRecording,
        mode,
        startedAt,
        lastError,
        setOpen,
        setMinimized,
        setDialNumber,
        appendDigit,
        setMuted,
        setOnHold,
        setRecording,
        setMode,
        setCallSession,
        resetCall,
    } = useSoftphoneStore();

    const [tick, setTick] = useState(() => Date.now());
    const [tokenChecked, setTokenChecked] = useState(false);

    useEffect(() => {
        if (!isOpen || tokenChecked) return;
        setTokenChecked(true);
        fetch("/api/telephony/token")
            .then((r) => r.json())
            .then((data) => {
                if (data.mode === "webrtc" || data.mode === "call_control" || data.mode === "simulated") {
                    setMode(data.mode);
                }
            })
            .catch(() => {});
    }, [isOpen, tokenChecked, setMode]);

    useEffect(() => {
        if (callState !== "active" && callState !== "ringing") return;
        const id = setInterval(() => setTick(Date.now()), 1000);
        return () => clearInterval(id);
    }, [callState]);

    const handleDial = async () => {
        const cleaned = dialNumber.trim();
        if (!cleaned) {
            toast.error("Enter a phone number to dial");
            return;
        }
        setCallSession({ callState: "connecting", error: null });
        try {
            const res = await fetch("/api/telephony/calls", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    toNumber: cleaned,
                    contactId: contactId || null,
                    record: true,
                    amd: true,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || "Failed to place call");
            }
            const started = Date.now();
            setTick(started);
            setCallSession({
                callId: data.call.id,
                callState: "active",
                startedAt: started,
            });
            setRecording(true);
            setMode(data.simulated ? "simulated" : mode);
            toast.success(
                data.simulated
                    ? `Call logged to ${cleaned} (simulated mode)`
                    : `Calling ${contactName || cleaned}...`
            );
        } catch (err) {
            const msg = err instanceof Error ? err.message : "Failed to dial";
            setCallSession({ callState: "idle", error: msg });
            toast.error(msg);
        }
    };

    const handleHangup = async () => {
        if (activeCallId) {
            await fetch(`/api/telephony/calls/${activeCallId}/action`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "hangup" }),
            }).catch(() => {});
        }
        resetCall();
    };

    const handleDigit = async (digit: string) => {
        if (callState === "active" && activeCallId) {
            await fetch(`/api/telephony/calls/${activeCallId}/action`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "dtmf", digits: digit }),
            }).catch(() => {});
            toast.info(`Sent DTMF ${digit}`);
        } else {
            appendDigit(digit);
        }
    };

    const handleToggleRecording = async () => {
        if (!activeCallId) return;
        const next = !isRecording;
        await fetch(`/api/telephony/calls/${activeCallId}/action`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: next ? "record_start" : "record_stop" }),
        }).catch(() => {});
        setRecording(next);
    };

    if (!isOpen) {
        return (
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Open softphone"
                className="fixed bottom-5 right-5 z-40 h-11 px-4 rounded-full bg-primary text-primary-foreground shadow-lg hover:opacity-95 transition-all flex items-center gap-2 text-xs font-medium"
            >
                <Phone className="w-4 h-4" />
                <span className="hidden sm:inline">Dialer</span>
            </button>
        );
    }

    if (isMinimized) {
        return (
            <button
                type="button"
                onClick={() => setMinimized(false)}
                className="fixed bottom-5 right-5 z-50 h-11 px-4 rounded-full bg-card border border-border shadow-lg flex items-center gap-2.5 text-xs font-medium"
            >
                <span className={`w-2 h-2 rounded-full ${callState === "active" ? "bg-emerald-500 animate-pulse" : "bg-zinc-400"}`} />
                <span>{callState === "active" ? formatTimer(startedAt, tick) : "Softphone"}</span>
            </button>
        );
    }

    return (
        <div className="fixed bottom-5 right-5 z-50 w-[300px] rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between bg-muted/30">
                <div className="flex items-center gap-2 min-w-0">
                    <Phone className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-xs font-semibold truncate">
                        {contactName || "Browser Softphone"}
                    </span>
                </div>
                <div className="flex items-center gap-1">
                    <Badge variant="outline" className="text-[9px] uppercase px-1.5 py-0">
                        {mode === "webrtc" ? "WebRTC" : mode === "call_control" ? "PSTN" : "SIM"}
                    </Badge>
                    <button
                        type="button"
                        onClick={() => setMinimized(true)}
                        className="p-1 text-muted-foreground hover:text-foreground rounded"
                        aria-label="Minimize softphone"
                    >
                        <Minimize2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setOpen(false)}
                        className="p-1 text-muted-foreground hover:text-foreground rounded"
                        aria-label="Close softphone"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>

            <div className="p-4 space-y-3">
                <div className="relative">
                    <Input
                        value={dialNumber}
                        onChange={(e) => setDialNumber(e.target.value)}
                        placeholder="+14155551234"
                        className="font-mono text-center text-base pr-9"
                        disabled={callState === "active"}
                    />
                    {dialNumber && callState === "idle" && (
                        <button
                            type="button"
                            onClick={() => setDialNumber(dialNumber.slice(0, -1))}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            aria-label="Backspace"
                        >
                            <Delete className="w-4 h-4" />
                        </button>
                    )}
                </div>

                {callState === "active" && (
                    <div className="text-center text-sm font-mono text-emerald-600 dark:text-emerald-400">
                        Connected · {formatTimer(startedAt, tick)}
                    </div>
                )}

                {lastError && (
                    <div className="text-[11px] text-destructive text-center">{lastError}</div>
                )}

                <div className="grid grid-cols-3 gap-1.5">
                    {KEYPAD.map((digit) => (
                        <Button
                            key={digit}
                            type="button"
                            variant="outline"
                            className="h-10 font-mono text-sm"
                            onClick={() => handleDigit(digit)}
                        >
                            {digit}
                        </Button>
                    ))}
                </div>

                {callState === "active" ? (
                    <div className="space-y-2 pt-1">
                        <div className="grid grid-cols-3 gap-1.5">
                            <Button
                                type="button"
                                variant={isMuted ? "secondary" : "outline"}
                                size="sm"
                                onClick={() => setMuted(!isMuted)}
                                className="gap-1 text-xs"
                            >
                                {isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                                Mute
                            </Button>
                            <Button
                                type="button"
                                variant={isOnHold ? "secondary" : "outline"}
                                size="sm"
                                onClick={() => setOnHold(!isOnHold)}
                                className="gap-1 text-xs"
                            >
                                {isOnHold ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                                Hold
                            </Button>
                            <Button
                                type="button"
                                variant={isRecording ? "secondary" : "outline"}
                                size="sm"
                                onClick={handleToggleRecording}
                                className="gap-1 text-xs"
                            >
                                <Disc className={`w-3.5 h-3.5 ${isRecording ? "text-red-500" : ""}`} />
                                Rec
                            </Button>
                        </div>
                        <Button variant="destructive" className="w-full gap-2" onClick={handleHangup}>
                            <PhoneOff className="w-4 h-4" /> End Call
                        </Button>
                    </div>
                ) : (
                    <Button
                        className="w-full gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                        onClick={handleDial}
                        disabled={callState === "connecting"}
                    >
                        <Phone className="w-4 h-4" />
                        {callState === "connecting" ? "Dialing..." : "Call"}
                    </Button>
                )}
            </div>
        </div>
    );
}
