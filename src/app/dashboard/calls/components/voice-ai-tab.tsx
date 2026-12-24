"use client";

import { useState } from "react";
import { Bot, Loader2, PhoneForwarded, PhoneOff, Send, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { getVoiceConfigAction, saveVoiceConfigAction } from "../actions";
import type { CallLogItem, VoiceReceptionistConfigData, VoiceToolId } from "@/types/telephony";

interface VoiceAiTabProps {
    initialConfig: VoiceReceptionistConfigData;
    initialActiveCalls: CallLogItem[];
}

const VOICE_TOOLS: Array<{ id: VoiceToolId; label: string; desc: string }> = [
    { id: "search_kb", label: "Search Knowledge Base", desc: "Answers FAQs using pgvector RAG" },
    { id: "check_availability", label: "Check Availability", desc: "Reads active booking calendars" },
    { id: "book_appointment", label: "Book Appointment", desc: "Logs requested appointments" },
    { id: "update_contact", label: "Update Contact", desc: "Saves caller email, name, and notes" },
    { id: "create_task", label: "Create Task", desc: "Creates follow-up tasks for staff" },
    { id: "transfer_human", label: "Transfer to Human", desc: "Hands off live call to transfer phone" },
];

export function VoiceAiTab({ initialConfig, initialActiveCalls }: VoiceAiTabProps) {
    const [config, setConfig] = useState<VoiceReceptionistConfigData>(initialConfig);
    const [activeCalls, setActiveCalls] = useState<CallLogItem[]>(initialActiveCalls);
    const [saving, setSaving] = useState(false);

    // Inline Voice Gateway simulator
    const [simInput, setSimInput] = useState("");
    const [simLog, setSimLog] = useState<Array<{ role: "caller" | "ai"; text: string; tools?: string[] }>>([
        { role: "ai", text: initialConfig.greeting_text },
    ]);
    const [simLoading, setSimLoading] = useState(false);

    const toggleTool = (id: VoiceToolId) => {
        setConfig((prev) => ({
            ...prev,
            enabled_tools: prev.enabled_tools.includes(id)
                ? prev.enabled_tools.filter((t) => t !== id)
                : [...prev.enabled_tools, id],
        }));
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const res = await saveVoiceConfigAction({
                isEnabled: config.is_enabled,
                assistantName: config.assistant_name,
                greetingText: config.greeting_text,
                systemPrompt: config.system_prompt || null,
                sttProvider: config.stt_provider,
                sttModel: config.stt_model,
                ttsProvider: config.tts_provider,
                ttsVoice: config.tts_voice,
                llmModel: config.llm_model,
                enabledTools: config.enabled_tools,
                transferPhone: config.transfer_phone || null,
                recordCalls: config.record_calls,
                transcribeCalls: config.transcribe_calls,
                sentimentAnalysisEnabled: config.sentiment_analysis_enabled,
                bargeInEnabled: config.barge_in_enabled,
                maxCallDurationSeconds: config.max_call_duration_seconds,
                fallbackToVoicemail: config.fallback_to_voicemail,
            });
            if (res.success && res.data) {
                setConfig(res.data);
                toast.success("AI Voice Receptionist saved");
            } else if (!res.success) {
                toast.error(res.error || "Failed to save voice config");
            }
        } finally {
            setSaving(false);
        }
    };

    const refreshOversight = async () => {
        const res = await getVoiceConfigAction();
        if (res.success && res.data) {
            setActiveCalls(res.data.activeCalls);
        }
    };

    const handleOversightAction = async (callId: string, action: "takeover" | "hangup") => {
        if (action === "takeover" && !config.transfer_phone) {
            toast.error("Set a Transfer Phone number before taking over a call");
            return;
        }
        const res = await fetch(`/api/telephony/calls/${callId}/action`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                action,
                ...(action === "takeover" ? { target: config.transfer_phone } : {}),
            }),
        });
        if (res.ok) {
            toast.success(action === "takeover" ? "Call transferred to human" : "Call ended");
            await refreshOversight();
        } else {
            const d = await res.json().catch(() => ({}));
            toast.error(d.error || "Action failed");
        }
    };

    const handleSimulate = async () => {
        const utterance = simInput.trim();
        if (!utterance) return;
        setSimInput("");
        setSimLog((prev) => [...prev, { role: "caller", text: utterance }]);
        setSimLoading(true);
        try {
            const res = await fetch("/api/telephony/voice-gateway", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ utterance, simulate: true }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Simulator error");
            const tools = Array.isArray(data.turn?.toolCalls)
                ? data.turn.toolCalls.map((t: { tool: string }) => t.tool)
                : [];
            setSimLog((prev) => [...prev, { role: "ai", text: data.turn.replyText, tools }]);
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to run voice turn");
        } finally {
            setSimLoading(false);
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Configuration */}
            <div className="lg:col-span-7 rounded-xl border border-border bg-card p-5 space-y-5">
                <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold flex items-center gap-2">
                        <Bot className="w-4 h-4 text-primary" /> AI Voice Receptionist
                    </h3>
                    <div className="flex items-center gap-2">
                        <Label className="text-xs text-muted-foreground">Enabled</Label>
                        <Switch
                            checked={config.is_enabled}
                            onCheckedChange={(v) => setConfig((p) => ({ ...p, is_enabled: v }))}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                        <Label className="text-xs">Assistant Name</Label>
                        <Input
                            value={config.assistant_name}
                            onChange={(e) => setConfig((p) => ({ ...p, assistant_name: e.target.value }))}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs">Human Transfer Phone (E.164)</Label>
                        <Input
                            className="font-mono"
                            value={config.transfer_phone || ""}
                            onChange={(e) => setConfig((p) => ({ ...p, transfer_phone: e.target.value }))}
                            placeholder="+14155551234"
                        />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label className="text-xs">Opening Greeting</Label>
                    <Textarea
                        rows={2}
                        value={config.greeting_text}
                        onChange={(e) => setConfig((p) => ({ ...p, greeting_text: e.target.value }))}
                    />
                </div>

                <div className="space-y-1.5">
                    <Label className="text-xs">System Prompt Override (optional)</Label>
                    <Textarea
                        rows={3}
                        value={config.system_prompt || ""}
                        onChange={(e) => setConfig((p) => ({ ...p, system_prompt: e.target.value }))}
                        placeholder="Tone, qualification criteria, booking rules..."
                    />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="space-y-1.5">
                        <Label className="text-xs">STT Provider</Label>
                        <Select
                            value={config.stt_provider}
                            onValueChange={(v) => setConfig((p) => ({ ...p, stt_provider: v as VoiceReceptionistConfigData["stt_provider"] }))}
                        >
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="deepgram">Deepgram</SelectItem>
                                <SelectItem value="telnyx">Telnyx</SelectItem>
                                <SelectItem value="google">Google</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs">STT Model</Label>
                        <Input
                            value={config.stt_model}
                            onChange={(e) => setConfig((p) => ({ ...p, stt_model: e.target.value }))}
                            placeholder="nova-2"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs">TTS Provider</Label>
                        <Select
                            value={config.tts_provider}
                            onValueChange={(v) => setConfig((p) => ({ ...p, tts_provider: v as VoiceReceptionistConfigData["tts_provider"] }))}
                        >
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="telnyx">Telnyx</SelectItem>
                                <SelectItem value="elevenlabs">ElevenLabs</SelectItem>
                                <SelectItem value="deepgram">Deepgram</SelectItem>
                                <SelectItem value="openai">OpenAI</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs">Voice</Label>
                        <Input
                            value={config.tts_voice}
                            onChange={(e) => setConfig((p) => ({ ...p, tts_voice: e.target.value }))}
                            placeholder="female"
                        />
                    </div>
                </div>

                <div className="space-y-2">
                    <Label className="text-xs font-semibold">Enabled Receptionist Tools</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {VOICE_TOOLS.map((tool) => {
                            const enabled = config.enabled_tools.includes(tool.id);
                            return (
                                <div
                                    key={tool.id}
                                    onClick={() => toggleTool(tool.id)}
                                    className={`rounded-lg border p-2.5 cursor-pointer flex items-center justify-between gap-2 transition-colors ${
                                        enabled ? "border-primary/40 bg-primary/5" : "border-border"
                                    }`}
                                >
                                    <div>
                                        <div className="text-xs font-medium">{tool.label}</div>
                                        <div className="text-[11px] text-muted-foreground">{tool.desc}</div>
                                    </div>
                                    <Switch checked={enabled} />
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-border">
                    {[
                        { key: "record_calls" as const, label: "Record Calls" },
                        { key: "transcribe_calls" as const, label: "Live Transcript" },
                        { key: "sentiment_analysis_enabled" as const, label: "Sentiment AI" },
                        { key: "barge_in_enabled" as const, label: "Barge-In" },
                    ].map((opt) => (
                        <label key={opt.key} className="flex items-center justify-between gap-2 text-xs">
                            <span>{opt.label}</span>
                            <Switch
                                checked={config[opt.key]}
                                onCheckedChange={(v) => setConfig((p) => ({ ...p, [opt.key]: v }))}
                            />
                        </label>
                    ))}
                </div>

                <div className="flex justify-end">
                    <Button onClick={handleSave} disabled={saving} className="gap-1.5">
                        {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                        Save Configuration
                    </Button>
                </div>
            </div>

            {/* Right: Live Oversight & Voice Gateway Test */}
            <div className="lg:col-span-5 space-y-4">
                <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                    <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold flex items-center gap-1.5">
                            <Radio className="w-4 h-4 text-emerald-500" /> Live Oversight
                        </h4>
                        <Button variant="ghost" size="sm" onClick={refreshOversight} className="h-7 text-xs">
                            Refresh
                        </Button>
                    </div>
                    {activeCalls.length === 0 ? (
                        <div className="text-xs text-muted-foreground py-4 text-center">
                            No active AI Voice calls right now.
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {activeCalls.map((c) => (
                                <div key={c.id} className="rounded-lg border border-border p-3 space-y-2">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-mono font-medium">{c.from_number}</span>
                                        <Badge variant="outline" className="capitalize text-[10px]">{c.status}</Badge>
                                    </div>
                                    {c.transcript && (
                                        <p className="text-[11px] text-muted-foreground line-clamp-3 font-mono">{c.transcript}</p>
                                    )}
                                    <div className="flex gap-2">
                                        <Button size="sm" variant="outline" className="flex-1 h-7 text-xs gap-1" onClick={() => handleOversightAction(c.id, "takeover")}>
                                            <PhoneForwarded className="w-3 h-3" /> Take Over
                                        </Button>
                                        <Button size="sm" variant="destructive" className="h-7 text-xs gap-1" onClick={() => handleOversightAction(c.id, "hangup")}>
                                            <PhoneOff className="w-3 h-3" /> End
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                    <div>
                        <h4 className="text-sm font-semibold">Voice Gateway Test Bench</h4>
                        <p className="text-xs text-muted-foreground">Test receptionist replies and tool routing</p>
                    </div>
                    <div className="rounded-lg border border-border bg-muted/20 p-3 h-64 overflow-y-auto space-y-2.5">
                        {simLog.map((m, i) => (
                            <div key={i} className={`flex flex-col ${m.role === "caller" ? "items-end" : "items-start"}`}>
                                <div
                                    className={`max-w-[85%] rounded-lg px-3 py-2 text-xs ${
                                        m.role === "caller"
                                            ? "bg-primary text-primary-foreground"
                                            : "bg-card border border-border"
                                    }`}
                                >
                                    {m.text}
                                </div>
                                {m.tools && m.tools.length > 0 && (
                                    <span className="text-[10px] text-muted-foreground mt-0.5 font-mono">
                                        tools: {m.tools.join(", ")}
                                    </span>
                                )}
                            </div>
                        ))}
                        {simLoading && (
                            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                                <Loader2 className="w-3 h-3 animate-spin" /> Thinking...
                            </div>
                        )}
                    </div>
                    <div className="flex gap-2">
                        <Input
                            value={simInput}
                            onChange={(e) => setSimInput(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleSimulate()}
                            placeholder="Say something as the caller..."
                        />
                        <Button size="icon" onClick={handleSimulate} disabled={simLoading}>
                            <Send className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
