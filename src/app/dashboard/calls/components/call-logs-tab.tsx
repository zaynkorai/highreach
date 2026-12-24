"use client";

import { useState } from "react";
import {
    PhoneIncoming,
    PhoneOutgoing,
    PhoneMissed,
    PhoneCall,
    Play,
    Search,
    RefreshCw,
    Bot,
    FileAudio,
    Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { useSoftphoneStore } from "@/stores/softphone-store";
import { listCallsAction, updateCallAction } from "../actions";
import type { CallLogItem, CallStats } from "@/types/telephony";

interface CallLogsTabProps {
    calls: CallLogItem[];
    stats: CallStats;
    onUpdate: (calls: CallLogItem[], stats: CallStats) => void;
}

const DISPOSITIONS = [
    { value: "connected", label: "Connected" },
    { value: "left_voicemail", label: "Left Voicemail" },
    { value: "no_answer", label: "No Answer" },
    { value: "busy", label: "Busy" },
    { value: "callback_requested", label: "Callback Requested" },
    { value: "booked_appointment", label: "Booked Appointment" },
    { value: "not_interested", label: "Not Interested" },
    { value: "wrong_number", label: "Wrong Number" },
    { value: "dnc_requested", label: "DND Requested" },
];

function formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${String(secs).padStart(2, "0")}`;
}

function statusBadgeVariant(status: string): string {
    switch (status) {
        case "completed":
        case "answered":
            return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
        case "missed":
        case "failed":
        case "no_answer":
            return "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20";
        case "voicemail":
            return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
        default:
            return "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20";
    }
}

function sentimentBadge(sentiment: string | null): string {
    switch (sentiment) {
        case "positive":
            return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
        case "negative":
            return "bg-red-500/10 text-red-600 dark:text-red-400";
        case "mixed":
            return "bg-amber-500/10 text-amber-600 dark:text-amber-400";
        default:
            return "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400";
    }
}

export function CallLogsTab({ calls, stats, onUpdate }: CallLogsTabProps) {
    const openAndDial = useSoftphoneStore((s) => s.openAndDial);
    const [search, setSearch] = useState("");
    const [direction, setDirection] = useState("all");
    const [status, setStatus] = useState("all");
    const [handledBy, setHandledBy] = useState("all");
    const [loading, setLoading] = useState(false);

    const [selectedCall, setSelectedCall] = useState<CallLogItem | null>(null);
    const [editDisposition, setEditDisposition] = useState("");
    const [editNotes, setEditNotes] = useState("");
    const [saving, setSaving] = useState(false);

    const refresh = async (overrides?: { direction?: string; status?: string; handledBy?: string; search?: string }) => {
        setLoading(true);
        try {
            const res = await listCallsAction({
                direction: overrides?.direction ?? direction,
                status: overrides?.status ?? status,
                handledBy: overrides?.handledBy ?? handledBy,
                search: overrides?.search ?? search,
            });
            if (res.success && res.data) {
                onUpdate(res.data.calls, res.data.stats);
            }
        } finally {
            setLoading(false);
        }
    };

    const openDetails = (call: CallLogItem) => {
        setSelectedCall(call);
        setEditDisposition(call.disposition || "");
        setEditNotes(call.notes || "");
    };

    const saveDetails = async () => {
        if (!selectedCall) return;
        setSaving(true);
        try {
            const res = await updateCallAction(selectedCall.id, {
                disposition: editDisposition || null,
                notes: editNotes || null,
            });
            if (res.success && res.data) {
                toast.success("Call details updated");
                setSelectedCall(res.data);
                await refresh();
            } else if (!res.success) {
                toast.error(res.error || "Failed to update call");
            }
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Call Reporting KPI Strip */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                    { label: "Total Calls", value: stats.total, icon: PhoneCall },
                    { label: "Answer Rate", value: `${stats.answerRate}%`, icon: PhoneIncoming },
                    { label: "Missed", value: stats.missed, icon: PhoneMissed },
                    { label: "Avg Duration", value: formatDuration(stats.avgDurationSeconds), icon: PhoneOutgoing },
                    { label: "Recordings", value: stats.withRecordings, icon: FileAudio },
                    { label: "AI Handled", value: stats.aiHandled, icon: Bot },
                ].map((kpi) => {
                    const Icon = kpi.icon;
                    return (
                        <div
                            key={kpi.label}
                            className="rounded-xl border border-border bg-card p-3.5 flex flex-col gap-1"
                        >
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>{kpi.label}</span>
                                <Icon className="w-3.5 h-3.5" />
                            </div>
                            <div className="text-xl font-semibold tracking-tight tabular-nums">{kpi.value}</div>
                        </div>
                    );
                })}
            </div>

            {/* Filter Toolbar */}
            <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
                <div className="flex flex-1 flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[200px] max-w-sm">
                        <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && refresh({ search: e.currentTarget.value })}
                            placeholder="Search number, contact, summary..."
                            className="pl-9"
                        />
                    </div>
                    <Select value={direction} onValueChange={(v) => { setDirection(v); refresh({ direction: v }); }}>
                        <SelectTrigger className="w-[130px]">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Directions</SelectItem>
                            <SelectItem value="inbound">Inbound</SelectItem>
                            <SelectItem value="outbound">Outbound</SelectItem>
                        </SelectContent>
                    </Select>
                    <Select value={status} onValueChange={(v) => { setStatus(v); refresh({ status: v }); }}>
                        <SelectTrigger className="w-[130px]">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="answered">Answered</SelectItem>
                            <SelectItem value="missed">Missed</SelectItem>
                            <SelectItem value="voicemail">Voicemail</SelectItem>
                            <SelectItem value="no_answer">No Answer</SelectItem>
                        </SelectContent>
                    </Select>
                    <Select value={handledBy} onValueChange={(v) => { setHandledBy(v); refresh({ handledBy: v }); }}>
                        <SelectTrigger className="w-[125px]">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Handlers</SelectItem>
                            <SelectItem value="human">Human</SelectItem>
                            <SelectItem value="ai">AI Voice</SelectItem>
                            <SelectItem value="ivr">IVR</SelectItem>
                            <SelectItem value="voicemail">Voicemail</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <Button variant="outline" size="sm" onClick={() => refresh()} disabled={loading} className="gap-1.5">
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                    Refresh
                </Button>
            </div>

            {/* Calls Table */}
            <div className="rounded-xl border border-border bg-card overflow-hidden">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Call</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Handler</TableHead>
                            <TableHead>Duration</TableHead>
                            <TableHead>Sentiment</TableHead>
                            <TableHead>Disposition</TableHead>
                            <TableHead>Started</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {calls.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={8} className="h-32 text-center text-sm text-muted-foreground">
                                    No calls logged yet. Place a call with the softphone or launch a Power Dialer queue.
                                </TableCell>
                            </TableRow>
                        ) : (
                            calls.map((c) => {
                                const peerNumber = c.direction === "inbound" ? c.from_number : c.to_number;
                                return (
                                    <TableRow key={c.id} className="cursor-pointer" onClick={() => openDetails(c)}>
                                        <TableCell>
                                            <div className="flex items-center gap-2.5">
                                                {c.direction === "inbound" ? (
                                                    <PhoneIncoming className="w-4 h-4 text-emerald-500 shrink-0" />
                                                ) : (
                                                    <PhoneOutgoing className="w-4 h-4 text-primary shrink-0" />
                                                )}
                                                <div>
                                                    <div className="text-sm font-medium">
                                                        {c.contact_name || peerNumber}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground font-mono">
                                                        {c.direction === "inbound" ? c.from_number : c.to_number}
                                                    </div>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className={`capitalize text-[11px] ${statusBadgeVariant(c.status)}`}>
                                                {c.status.replace("_", " ")}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-xs capitalize text-muted-foreground">
                                            {c.handled_by === "ai" ? (
                                                <span className="inline-flex items-center gap-1 text-primary font-medium">
                                                    <Bot className="w-3.5 h-3.5" /> AI Voice
                                                </span>
                                            ) : (
                                                c.handled_by
                                            )}
                                        </TableCell>
                                        <TableCell className="font-mono text-xs tabular-nums">
                                            {formatDuration(c.duration_seconds)}
                                        </TableCell>
                                        <TableCell>
                                            {c.ai_sentiment ? (
                                                <Badge variant="outline" className={`capitalize border-none text-[11px] ${sentimentBadge(c.ai_sentiment)}`}>
                                                    {c.ai_sentiment}
                                                </Badge>
                                            ) : (
                                                <span className="text-xs text-muted-foreground">—</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-xs capitalize text-muted-foreground">
                                            {c.disposition ? c.disposition.replace(/_/g, " ") : "—"}
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                                            {new Date(c.started_at).toLocaleString()}
                                        </TableCell>
                                        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                                            <div className="inline-flex items-center gap-1">
                                                {c.recording_url && (
                                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openDetails(c)} title="Play recording">
                                                        <Play className="w-3.5 h-3.5" />
                                                    </Button>
                                                )}
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8"
                                                    title={`Call ${peerNumber}`}
                                                    onClick={() =>
                                                        openAndDial({
                                                            toNumber: peerNumber,
                                                            contactId: c.contact_id,
                                                            contactName: c.contact_name,
                                                        })
                                                    }
                                                >
                                                    <PhoneCall className="w-3.5 h-3.5" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Call Details / Recording / Transcript Dialog */}
            <Dialog open={Boolean(selectedCall)} onOpenChange={(o) => !o && setSelectedCall(null)}>
                <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
                    {selectedCall && (
                        <>
                            <DialogHeader>
                                <DialogTitle className="flex items-center gap-2">
                                    <span>{selectedCall.contact_name || selectedCall.to_number}</span>
                                    <Badge variant="outline" className={`capitalize text-xs ${statusBadgeVariant(selectedCall.status)}`}>
                                        {selectedCall.status.replace("_", " ")}
                                    </Badge>
                                </DialogTitle>
                                <p className="text-xs text-muted-foreground font-mono">
                                    {selectedCall.direction.toUpperCase()} · {selectedCall.from_number} → {selectedCall.to_number} · {formatDuration(selectedCall.duration_seconds)}
                                </p>
                            </DialogHeader>

                            <div className="space-y-4">
                                {selectedCall.recording_url && (
                                    <div className="rounded-lg border border-border p-3 space-y-2 bg-muted/30">
                                        <div className="text-xs font-medium flex items-center gap-1.5">
                                            <FileAudio className="w-3.5 h-3.5" /> Call Recording
                                        </div>
                                        <audio controls src={selectedCall.recording_url} className="w-full h-9" />
                                    </div>
                                )}

                                {selectedCall.ai_summary && (
                                    <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-medium text-primary flex items-center gap-1.5">
                                                <Sparkles className="w-3.5 h-3.5" /> AI Summary
                                            </span>
                                            {selectedCall.ai_sentiment && (
                                                <Badge variant="outline" className={`capitalize border-none text-[11px] ${sentimentBadge(selectedCall.ai_sentiment)}`}>
                                                    {selectedCall.ai_sentiment}
                                                </Badge>
                                            )}
                                        </div>
                                        <p className="text-sm leading-relaxed">{selectedCall.ai_summary}</p>
                                    </div>
                                )}

                                {selectedCall.transcript && (
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Transcript</Label>
                                        <div className="rounded-lg border border-border bg-muted/30 p-3 max-h-48 overflow-y-auto text-xs font-mono whitespace-pre-wrap leading-relaxed">
                                            {selectedCall.transcript}
                                        </div>
                                    </div>
                                )}

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Disposition</Label>
                                        <Select value={editDisposition} onValueChange={setEditDisposition}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select disposition" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {DISPOSITIONS.map((d) => (
                                                    <SelectItem key={d.value} value={d.value}>
                                                        {d.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs">Call Notes</Label>
                                    <Textarea
                                        rows={3}
                                        value={editNotes}
                                        onChange={(e) => setEditNotes(e.target.value)}
                                        placeholder="Add outcome notes or next steps..."
                                    />
                                </div>

                                <div className="flex justify-end gap-2">
                                    <Button variant="outline" onClick={() => setSelectedCall(null)}>Close</Button>
                                    <Button onClick={saveDetails} disabled={saving}>
                                        {saving ? "Saving..." : "Save Details"}
                                    </Button>
                                </div>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
