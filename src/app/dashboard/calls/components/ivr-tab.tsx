"use client";

import { useState } from "react";
import { GitFork, Plus, Trash2, Loader2 } from "lucide-react";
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
import { deleteIvrRouteAction, listIvrRoutesAction, saveIvrRouteAction } from "../actions";
import type { IvrActionType, IvrMenuOption, IvrRouteItem, RingGroupMember, RingStrategy } from "@/types/telephony";

interface IvrTabProps {
    routes: IvrRouteItem[];
    onRoutesChange: (routes: IvrRouteItem[]) => void;
}

const DEFAULT_OPTIONS: IvrMenuOption[] = [
    { digit: "1", label: "Sales", action: "ring_group" },
    { digit: "2", label: "AI Receptionist", action: "ai_voice" },
    { digit: "0", label: "Voicemail", action: "voicemail" },
];

export function IvrTab({ routes, onRoutesChange }: IvrTabProps) {
    const [editingId, setEditingId] = useState<string | undefined>(undefined);
    const [name, setName] = useState("Main Inbound Routing");
    const [greetingText, setGreetingText] = useState(
        "Thank you for calling. Press 1 for sales, press 2 for our assistant, or press 0 to leave a voicemail."
    );
    const [timeoutSeconds, setTimeoutSeconds] = useState(15);
    const [ringStrategy, setRingStrategy] = useState<RingStrategy>("simultaneous");
    const [fallbackAction, setFallbackAction] = useState<Exclude<IvrActionType, "ring_group">>("voicemail");
    const [fallbackTarget, setFallbackTarget] = useState("");
    const [businessHoursOnly, setBusinessHoursOnly] = useState(false);
    const [hoursStart, setHoursStart] = useState("09:00");
    const [hoursEnd, setHoursEnd] = useState("17:00");
    const [hoursTimezone, setHoursTimezone] = useState("America/New_York");
    const [afterHoursAction, setAfterHoursAction] = useState<Exclude<IvrActionType, "ring_group">>("ai_voice");
    const [isActive, setIsActive] = useState(true);
    const [menuOptions, setMenuOptions] = useState<IvrMenuOption[]>(DEFAULT_OPTIONS);
    const [ringMembers, setRingMembers] = useState<RingGroupMember[]>([]);
    const [saving, setSaving] = useState(false);

    const refresh = async () => {
        const res = await listIvrRoutesAction();
        if (res.success && res.data) onRoutesChange(res.data);
    };

    const loadRoute = (r: IvrRouteItem) => {
        setEditingId(r.id);
        setName(r.name);
        setGreetingText(r.greeting_text);
        setTimeoutSeconds(r.timeout_seconds);
        setRingStrategy(r.ring_strategy);
        setFallbackAction(r.fallback_action);
        setFallbackTarget(r.fallback_target || "");
        setBusinessHoursOnly(r.business_hours_only);
        setHoursStart(r.business_hours?.start || "09:00");
        setHoursEnd(r.business_hours?.end || "17:00");
        setHoursTimezone(r.business_hours?.timezone || "America/New_York");
        setAfterHoursAction(r.after_hours_action);
        setIsActive(r.is_active);
        setMenuOptions(r.menu_options);
        setRingMembers(r.ring_group_members);
    };

    const handleReset = () => {
        setEditingId(undefined);
        setName("");
        setGreetingText("Thank you for calling. Please listen carefully to the following options.");
        setTimeoutSeconds(15);
        setRingStrategy("simultaneous");
        setFallbackAction("voicemail");
        setFallbackTarget("");
        setBusinessHoursOnly(false);
        setMenuOptions(DEFAULT_OPTIONS);
        setRingMembers([]);
        setIsActive(true);
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const res = await saveIvrRouteAction(
                {
                    name: name.trim() || "Inbound Route",
                    greetingText,
                    timeoutSeconds: Number(timeoutSeconds) || 15,
                    ringStrategy,
                    fallbackAction,
                    fallbackTarget: fallbackTarget.trim() || null,
                    businessHoursOnly,
                    businessHours: {
                        timezone: hoursTimezone,
                        days: [1, 2, 3, 4, 5],
                        start: hoursStart,
                        end: hoursEnd,
                    },
                    afterHoursAction,
                    isActive,
                    menuOptions,
                    ringGroupMembers: ringMembers.filter((m) => m.name && m.phone),
                },
                editingId
            );
            if (res.success && res.data) {
                toast.success(editingId ? "IVR route updated" : "IVR route created");
                setEditingId(res.data.id);
                await refresh();
            } else if (!res.success) {
                toast.error(res.error || "Failed to save IVR route");
            }
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        await deleteIvrRouteAction(id);
        if (editingId === id) handleReset();
        await refresh();
        toast.success("IVR route deleted");
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 space-y-3">
                <Button variant="outline" size="sm" onClick={handleReset} className="w-full gap-1.5">
                    <Plus className="w-3.5 h-3.5" /> New Routing Rule
                </Button>
                <div className="rounded-xl border border-border bg-card divide-y divide-border overflow-hidden">
                    {routes.length === 0 ? (
                        <div className="p-4 text-xs text-muted-foreground text-center">No IVR routes configured yet.</div>
                    ) : (
                        routes.map((r) => (
                            <div
                                key={r.id}
                                onClick={() => loadRoute(r)}
                                className={`p-3.5 cursor-pointer flex items-center justify-between hover:bg-muted/40 ${
                                    editingId === r.id ? "bg-primary/5" : ""
                                }`}
                            >
                                <div className="min-w-0">
                                    <div className="text-sm font-medium truncate">{r.name}</div>
                                    <div className="text-xs text-muted-foreground">
                                        {r.menu_options.length} menu keys · {r.ring_group_members.length} ring members
                                    </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <Badge variant={r.is_active ? "default" : "outline"} className="text-[10px]">
                                        {r.is_active ? "Active" : "Off"}
                                    </Badge>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleDelete(r.id);
                                        }}
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </Button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            <div className="lg:col-span-8 rounded-xl border border-border bg-card p-5 space-y-5">
                <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold flex items-center gap-2">
                        <GitFork className="w-4 h-4 text-primary" />
                        {editingId ? "Edit IVR & Routing Rule" : "Create IVR & Routing Rule"}
                    </h3>
                    <div className="flex items-center gap-2">
                        <Label className="text-xs text-muted-foreground">Active</Label>
                        <Switch checked={isActive} onCheckedChange={setIsActive} />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2 space-y-1.5">
                        <Label className="text-xs">Route Name</Label>
                        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Main Business Line" />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs">DTMF Timeout (s)</Label>
                        <Input
                            type="number"
                            min={5}
                            max={60}
                            value={timeoutSeconds}
                            onChange={(e) => setTimeoutSeconds(Number(e.target.value))}
                        />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label className="text-xs">Greeting Script (TTS)</Label>
                    <Textarea rows={2} value={greetingText} onChange={(e) => setGreetingText(e.target.value)} />
                </div>

                {/* DTMF Menu Options */}
                <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold">DTMF Menu Options</Label>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                                setMenuOptions((prev) => [
                                    ...prev,
                                    { digit: String(Math.min(9, prev.length + 1)), label: "New Option", action: "voicemail" },
                                ])
                            }
                            className="h-7 text-xs gap-1"
                        >
                            <Plus className="w-3 h-3" /> Add Key
                        </Button>
                    </div>
                    <div className="space-y-2">
                        {menuOptions.map((opt, idx) => (
                            <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                                <Input
                                    className="col-span-2 font-mono text-center"
                                    maxLength={1}
                                    value={opt.digit}
                                    onChange={(e) =>
                                        setMenuOptions((prev) =>
                                            prev.map((o, i) => (i === idx ? { ...o, digit: e.target.value } : o))
                                        )
                                    }
                                />
                                <Input
                                    className="col-span-3"
                                    value={opt.label}
                                    placeholder="Label"
                                    onChange={(e) =>
                                        setMenuOptions((prev) =>
                                            prev.map((o, i) => (i === idx ? { ...o, label: e.target.value } : o))
                                        )
                                    }
                                />
                                <div className="col-span-3">
                                    <Select
                                        value={opt.action}
                                        onValueChange={(v) =>
                                            setMenuOptions((prev) =>
                                                prev.map((o, i) => (i === idx ? { ...o, action: v as IvrActionType } : o))
                                            )
                                        }
                                    >
                                        <SelectTrigger className="h-9 text-xs">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="forward">Forward</SelectItem>
                                            <SelectItem value="ring_group">Ring Group</SelectItem>
                                            <SelectItem value="ai_voice">AI Voice</SelectItem>
                                            <SelectItem value="voicemail">Voicemail</SelectItem>
                                            <SelectItem value="hangup">Hang Up</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <Input
                                    className="col-span-3 font-mono text-xs"
                                    value={opt.target || ""}
                                    placeholder="+1... (optional)"
                                    onChange={(e) =>
                                        setMenuOptions((prev) =>
                                            prev.map((o, i) => (i === idx ? { ...o, target: e.target.value } : o))
                                        )
                                    }
                                />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="col-span-1 h-8 w-8 text-muted-foreground hover:text-destructive"
                                    onClick={() => setMenuOptions((prev) => prev.filter((_, i) => i !== idx))}
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Ring Group */}
                <div className="space-y-2.5 pt-3 border-t border-border">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <Label className="text-xs font-semibold">Ring Group Members</Label>
                        <div className="flex items-center gap-2">
                            <Select value={ringStrategy} onValueChange={(v) => setRingStrategy(v as RingStrategy)}>
                                <SelectTrigger className="w-[150px] h-8 text-xs">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="simultaneous">Simultaneous</SelectItem>
                                    <SelectItem value="round_robin">Round Robin</SelectItem>
                                    <SelectItem value="sequential">Sequential</SelectItem>
                                </SelectContent>
                            </Select>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs gap-1"
                                onClick={() => setRingMembers((prev) => [...prev, { name: "", phone: "", timeoutSeconds: 20 }])}
                            >
                                <Plus className="w-3 h-3" /> Add Member
                            </Button>
                        </div>
                    </div>
                    {ringMembers.map((m, idx) => (
                        <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                            <Input
                                className="col-span-5"
                                placeholder="Member name"
                                value={m.name}
                                onChange={(e) =>
                                    setRingMembers((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))
                                }
                            />
                            <Input
                                className="col-span-6 font-mono text-xs"
                                placeholder="+14155551234"
                                value={m.phone}
                                onChange={(e) =>
                                    setRingMembers((prev) => prev.map((x, i) => (i === idx ? { ...x, phone: e.target.value } : x)))
                                }
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="col-span-1 h-8 w-8 text-muted-foreground hover:text-destructive"
                                onClick={() => setRingMembers((prev) => prev.filter((_, i) => i !== idx))}
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                        </div>
                    ))}
                </div>

                {/* Fallback & Business Hours */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-border">
                    <div className="space-y-1.5">
                        <Label className="text-xs">Fallback Action</Label>
                        <Select
                            value={fallbackAction}
                            onValueChange={(v) => setFallbackAction(v as Exclude<IvrActionType, "ring_group">)}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="voicemail">Voicemail</SelectItem>
                                <SelectItem value="ai_voice">AI Voice Receptionist</SelectItem>
                                <SelectItem value="forward">Forward Number</SelectItem>
                                <SelectItem value="hangup">Hang Up</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs">Fallback Forward Number (optional)</Label>
                        <Input
                            className="font-mono"
                            value={fallbackTarget}
                            onChange={(e) => setFallbackTarget(e.target.value)}
                            placeholder="+14155559999"
                        />
                    </div>
                </div>

                <div className="rounded-lg border border-border p-3.5 space-y-3 bg-muted/20">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="text-xs font-semibold">Business Hours Routing</div>
                            <div className="text-[11px] text-muted-foreground">Route calls differently outside operating hours</div>
                        </div>
                        <Switch checked={businessHoursOnly} onCheckedChange={setBusinessHoursOnly} />
                    </div>
                    {businessHoursOnly && (
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                            <Input type="time" value={hoursStart} onChange={(e) => setHoursStart(e.target.value)} />
                            <Input type="time" value={hoursEnd} onChange={(e) => setHoursEnd(e.target.value)} />
                            <Input value={hoursTimezone} onChange={(e) => setHoursTimezone(e.target.value)} placeholder="America/New_York" />
                            <Select
                                value={afterHoursAction}
                                onValueChange={(v) => setAfterHoursAction(v as Exclude<IvrActionType, "ring_group">)}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ai_voice">AI Voice</SelectItem>
                                    <SelectItem value="voicemail">Voicemail</SelectItem>
                                    <SelectItem value="forward">Forward</SelectItem>
                                    <SelectItem value="hangup">Hang Up</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                </div>

                <div className="flex justify-end">
                    <Button onClick={handleSave} disabled={saving} className="gap-1.5">
                        {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                        {editingId ? "Update Route" : "Save Route"}
                    </Button>
                </div>
            </div>
        </div>
    );
}
