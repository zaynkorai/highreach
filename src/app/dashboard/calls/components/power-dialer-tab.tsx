"use client";

import { useState } from "react";
import {
    Play,
    Pause,
    SkipForward,
    PhoneCall,
    Voicemail,
    Plus,
    Trash2,
    CheckCircle2,
    BellOff,
    Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
    createDialerQueueAction,
    deleteDialerQueueAction,
    getDialerQueueItemsAction,
    listDialerQueuesAction,
    startOutboundCallAction,
    updateDialerQueueItemAction,
    updateDialerQueueStatusAction,
} from "../actions";
import type { ContactView } from "@/types/contact";
import type { DialerQueueContactItem, DialerQueueSummary, VoicemailDropItem } from "@/types/telephony";

interface PowerDialerTabProps {
    queues: DialerQueueSummary[];
    views: ContactView[];
    voicemailDrops: VoicemailDropItem[];
    onQueuesChange: (queues: DialerQueueSummary[]) => void;
}

const DISPOSITIONS = [
    "connected",
    "left_voicemail",
    "no_answer",
    "busy",
    "callback_requested",
    "booked_appointment",
    "not_interested",
    "dnc_requested",
];

export function PowerDialerTab({ queues, views, voicemailDrops, onQueuesChange }: PowerDialerTabProps) {
    const [newName, setNewName] = useState("");
    const [selectedViewId, setSelectedViewId] = useState<string>("all");
    const [selectedDropId, setSelectedDropId] = useState<string>("none");
    const [skipDnd, setSkipDnd] = useState(true);
    const [creating, setCreating] = useState(false);

    const [activeQueue, setActiveQueue] = useState<DialerQueueSummary | null>(null);
    const [items, setItems] = useState<DialerQueueContactItem[]>([]);
    const [loadingItems, setLoadingItems] = useState(false);
    const [dialing, setDialing] = useState(false);
    const [disposition, setDisposition] = useState("connected");
    const [notes, setNotes] = useState("");
    const [lastCallId, setLastCallId] = useState<string | null>(null);

    const refreshQueues = async () => {
        const res = await listDialerQueuesAction();
        if (res.success && res.data) {
            onQueuesChange(res.data.queues);
            if (activeQueue) {
                const updated = res.data.queues.find((q) => q.id === activeQueue.id);
                if (updated) setActiveQueue(updated);
            }
        }
    };

    const openQueue = async (queue: DialerQueueSummary) => {
        setActiveQueue(queue);
        setLoadingItems(true);
        try {
            const res = await getDialerQueueItemsAction(queue.id);
            if (res.success && res.data) {
                setItems(res.data);
            } else if (!res.success) {
                toast.error(res.error || "Failed to load queue");
            }
        } finally {
            setLoadingItems(false);
        }
    };

    const handleCreate = async () => {
        if (!newName.trim()) {
            toast.error("Enter a queue name");
            return;
        }
        setCreating(true);
        try {
            const res = await createDialerQueueAction({
                name: newName.trim(),
                contactViewId: selectedViewId === "all" ? null : selectedViewId,
                voicemailDropId: selectedDropId === "none" ? null : selectedDropId,
                skipDndContacts: skipDnd,
            });
            if (res.success && res.data) {
                toast.success(`Queue created with ${res.data.total_items} contacts`);
                setNewName("");
                await refreshQueues();
                await openQueue(res.data);
            } else if (!res.success) {
                toast.error(res.error || "Failed to create queue");
            }
        } finally {
            setCreating(false);
        }
    };

    const currentItem = items.find((i) => i.status === "pending" || i.status === "dialing") || null;
    const completedCount = items.filter((i) => i.status === "completed" || i.status === "skipped" || i.status === "failed").length;
    const progressPct = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

    const handleDialCurrent = async (dropVoicemail = false) => {
        if (!activeQueue || !currentItem || !currentItem.contact.phone) return;
        setDialing(true);
        try {
            if (activeQueue.status !== "active") {
                await updateDialerQueueStatusAction(activeQueue.id, "active");
            }
            await updateDialerQueueItemAction(currentItem.id, { status: "dialing" });
            const res = await startOutboundCallAction({
                toNumber: currentItem.contact.phone,
                contactId: currentItem.contact.id,
                voicemailDropId: dropVoicemail ? activeQueue.voicemail_drop_id : null,
                record: true,
                amd: true,
            });
            if (res.success && res.data) {
                setLastCallId(res.data.call.id);
                if (dropVoicemail) setDisposition("left_voicemail");
                toast.success(
                    res.data.simulated
                        ? `Dialed ${currentItem.contact.first_name} (simulated — set TELNYX_CONNECTION_ID for live audio)`
                        : `Dialing ${currentItem.contact.first_name}...`
                );
                await openQueue(activeQueue);
            } else if (!res.success) {
                await updateDialerQueueItemAction(currentItem.id, { status: "failed", notes: res.error });
                toast.error(res.error || "Call blocked");
                await openQueue(activeQueue);
            }
        } finally {
            setDialing(false);
        }
    };

    const handleAdvance = async (status: "completed" | "skipped") => {
        if (!activeQueue || !currentItem) return;
        await updateDialerQueueItemAction(currentItem.id, {
            status,
            callId: lastCallId,
            disposition: status === "completed" ? disposition : "skipped",
            notes: notes.trim() || null,
        });
        setNotes("");
        setLastCallId(null);
        await openQueue(activeQueue);
        await refreshQueues();
    };

    const handlePauseToggle = async () => {
        if (!activeQueue) return;
        const nextStatus = activeQueue.status === "active" ? "paused" : "active";
        await updateDialerQueueStatusAction(activeQueue.id, nextStatus);
        await refreshQueues();
    };

    const handleDelete = async (id: string) => {
        await deleteDialerQueueAction(id);
        if (activeQueue?.id === id) {
            setActiveQueue(null);
            setItems([]);
        }
        await refreshQueues();
        toast.success("Queue deleted");
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Create & List Queues */}
            <div className="lg:col-span-4 space-y-4">
                <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                    <h3 className="text-sm font-semibold">New Dialer Queue</h3>
                    <div className="space-y-1.5">
                        <Label className="text-xs">Queue Name</Label>
                        <Input
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder="e.g. Warm Leads Q4"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs">Source Smart List</Label>
                        <Select value={selectedViewId} onValueChange={setSelectedViewId}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Callable Contacts</SelectItem>
                                {views.map((v) => (
                                    <SelectItem key={v.id} value={v.id}>
                                        {v.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs">Default Voicemail Drop</Label>
                        <Select value={selectedDropId} onValueChange={setSelectedDropId}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">None</SelectItem>
                                {voicemailDrops.map((d) => (
                                    <SelectItem key={d.id} value={d.id}>
                                        {d.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                        <Label className="text-xs text-muted-foreground">Skip contacts with Call DND</Label>
                        <Switch checked={skipDnd} onCheckedChange={setSkipDnd} />
                    </div>
                    <Button onClick={handleCreate} disabled={creating} className="w-full gap-1.5">
                        {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                        Build Queue
                    </Button>
                </div>

                <div className="rounded-xl border border-border bg-card divide-y divide-border overflow-hidden">
                    <div className="px-4 py-2.5 text-xs font-medium text-muted-foreground bg-muted/30">
                        Saved Queues ({queues.length})
                    </div>
                    {queues.length === 0 ? (
                        <div className="p-4 text-xs text-muted-foreground text-center">No queues yet.</div>
                    ) : (
                        queues.map((q) => (
                            <div
                                key={q.id}
                                onClick={() => openQueue(q)}
                                className={`p-3.5 cursor-pointer flex items-center justify-between gap-2 hover:bg-muted/40 transition-colors ${
                                    activeQueue?.id === q.id ? "bg-primary/5" : ""
                                }`}
                            >
                                <div className="min-w-0">
                                    <div className="text-sm font-medium truncate">{q.name}</div>
                                    <div className="text-xs text-muted-foreground">
                                        {q.completed_items} / {q.total_items} · <span className="capitalize">{q.status}</span>
                                    </div>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleDelete(q.id);
                                    }}
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Right: Active Dialing Console */}
            <div className="lg:col-span-8">
                {!activeQueue ? (
                    <div className="rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
                        Select or build a dialer queue to begin sequential calling.
                    </div>
                ) : loadingItems ? (
                    <div className="rounded-xl border border-border p-12 flex items-center justify-center">
                        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <h3 className="text-base font-semibold">{activeQueue.name}</h3>
                                    <p className="text-xs text-muted-foreground">
                                        {completedCount} of {items.length} contacts processed ({progressPct}%)
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Badge variant="outline" className="capitalize">{activeQueue.status}</Badge>
                                    <Button variant="outline" size="sm" onClick={handlePauseToggle} className="gap-1.5">
                                        {activeQueue.status === "active" ? (
                                            <>
                                                <Pause className="w-3.5 h-3.5" /> Pause
                                            </>
                                        ) : (
                                            <>
                                                <Play className="w-3.5 h-3.5" /> Resume
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>
                            <Progress value={progressPct} />

                            {currentItem ? (
                                <div className="rounded-lg border border-border bg-muted/20 p-4 space-y-4">
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div>
                                            <div className="text-xs text-muted-foreground">Up Next (#{currentItem.position + 1})</div>
                                            <div className="text-lg font-semibold">
                                                {currentItem.contact.first_name} {currentItem.contact.last_name || ""}
                                            </div>
                                            <div className="text-sm font-mono text-muted-foreground">
                                                {currentItem.contact.phone || "No phone"}
                                            </div>
                                        </div>
                                        {(currentItem.contact.dnd_call || currentItem.contact.dnd_all) && (
                                            <Badge variant="destructive" className="gap-1">
                                                <BellOff className="w-3 h-3" /> Call DND
                                            </Badge>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        <Button
                                            onClick={() => handleDialCurrent(false)}
                                            disabled={dialing || !currentItem.contact.phone || currentItem.contact.dnd_call || currentItem.contact.dnd_all}
                                            className="gap-1.5"
                                        >
                                            <PhoneCall className="w-4 h-4" /> Dial Now
                                        </Button>
                                        <Button
                                            variant="outline"
                                            onClick={() => handleDialCurrent(true)}
                                            disabled={dialing || !activeQueue.voicemail_drop_id || !currentItem.contact.phone}
                                            className="gap-1.5"
                                        >
                                            <Voicemail className="w-4 h-4" /> Voicemail Drop
                                        </Button>
                                        <Button variant="ghost" onClick={() => handleAdvance("skipped")} className="gap-1.5">
                                            <SkipForward className="w-4 h-4" /> Skip
                                        </Button>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-border">
                                        <div className="space-y-1">
                                            <Label className="text-xs">Outcome Disposition</Label>
                                            <Select value={disposition} onValueChange={setDisposition}>
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {DISPOSITIONS.map((d) => (
                                                        <SelectItem key={d} value={d} className="capitalize">
                                                            {d.replace(/_/g, " ")}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="sm:col-span-2 space-y-1">
                                            <Label className="text-xs">Call Notes</Label>
                                            <Textarea
                                                rows={2}
                                                value={notes}
                                                onChange={(e) => setNotes(e.target.value)}
                                                placeholder="Log outcome notes before advancing..."
                                            />
                                        </div>
                                    </div>

                                    <div className="flex justify-end">
                                        <Button size="sm" onClick={() => handleAdvance("completed")} className="gap-1.5">
                                            <CheckCircle2 className="w-3.5 h-3.5" /> Log &amp; Next Contact
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-6 text-center text-sm text-emerald-700 dark:text-emerald-400">
                                    Queue complete — all {items.length} contacts processed.
                                </div>
                            )}
                        </div>

                        <div className="rounded-xl border border-border bg-card divide-y divide-border max-h-72 overflow-y-auto">
                            {items.map((item) => (
                                <div key={item.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                                    <div>
                                        <span className="font-medium">
                                            {item.contact.first_name} {item.contact.last_name || ""}
                                        </span>
                                        <span className="ml-2 font-mono text-muted-foreground">{item.contact.phone}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {item.disposition && (
                                            <span className="text-muted-foreground capitalize">{item.disposition.replace(/_/g, " ")}</span>
                                        )}
                                        <Badge variant="outline" className="capitalize text-[10px]">
                                            {item.status}
                                        </Badge>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
