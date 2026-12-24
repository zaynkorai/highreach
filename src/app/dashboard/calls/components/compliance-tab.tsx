"use client";

import { useState } from "react";
import { ShieldCheck, Clock, Loader2, RefreshCw, Send } from "lucide-react";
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
import { isWithinQuietHours } from "@/lib/telephony/tcpa";
import { saveComplianceAction, submitBrandAction, syncBrandStatusAction } from "../actions";
import type { TelephonyComplianceData } from "@/types/telephony";

interface ComplianceTabProps {
    initialCompliance: TelephonyComplianceData;
}

const TIMEZONES = [
    "America/New_York",
    "America/Chicago",
    "America/Denver",
    "America/Los_Angeles",
    "America/Phoenix",
    "UTC",
    "Europe/London",
];

function badgeTone(status: string): string {
    switch (status) {
        case "verified":
        case "vetted":
        case "active":
            return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
        case "pending":
            return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
        case "failed":
        case "suspended":
            return "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20";
        default:
            return "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20";
    }
}

export function ComplianceTab({ initialCompliance }: ComplianceTabProps) {
    const [data, setData] = useState<TelephonyComplianceData>(initialCompliance);
    const [sampleText, setSampleText] = useState(initialCompliance.sample_messages.join("\n"));
    const [saving, setSaving] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [syncing, setSyncing] = useState(false);

    const currentlyQuiet = isWithinQuietHours({
        tcpaQuietHoursEnabled: data.tcpa_quiet_hours_enabled,
        quietHoursStart: data.quiet_hours_start,
        quietHoursEnd: data.quiet_hours_end,
        defaultTimezone: data.default_timezone,
        enforceOnSms: data.enforce_on_sms,
        enforceOnCalls: data.enforce_on_calls,
    });

    const handleSave = async () => {
        setSaving(true);
        try {
            const res = await saveComplianceAction({
                brandName: data.brand_name || null,
                brandEin: data.brand_ein || null,
                brandEntityType: data.brand_entity_type,
                brandVertical: data.brand_vertical,
                brandStatus: data.brand_status,
                campaignUseCase: data.campaign_use_case,
                campaignDescription: data.campaign_description || null,
                sampleMessages: sampleText
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .slice(0, 5),
                campaignStatus: data.campaign_status,
                tcpaQuietHoursEnabled: data.tcpa_quiet_hours_enabled,
                quietHoursStart: data.quiet_hours_start,
                quietHoursEnd: data.quiet_hours_end,
                defaultTimezone: data.default_timezone,
                enforceOnSms: data.enforce_on_sms,
                enforceOnCalls: data.enforce_on_calls,
                overrideNotes: data.override_notes || null,
            });
            if (res.success && res.data) {
                setData(res.data);
                toast.success("Compliance settings saved");
            } else if (!res.success) {
                toast.error(res.error || "Failed to save compliance settings");
            }
        } finally {
            setSaving(false);
        }
    };

    const handleSubmitBrand = async () => {
        setSubmitting(true);
        try {
            await handleSave();
            const res = await submitBrandAction();
            if (res.success && res.data) {
                setData(res.data.compliance);
                toast.success(
                    res.data.simulated
                        ? "Brand marked pending (simulated — set TELNYX_API_KEY to submit live)"
                        : "10DLC Brand submitted to Telnyx"
                );
            } else if (!res.success) {
                toast.error(res.error || "Failed to submit brand");
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleSync = async () => {
        setSyncing(true);
        try {
            const res = await syncBrandStatusAction();
            if (res.success && res.data) {
                setData(res.data);
                toast.success("Synced 10DLC brand status");
            }
        } finally {
            setSyncing(false);
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* A2P 10DLC Registration */}
            <div className="lg:col-span-7 rounded-xl border border-border bg-card p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-primary" /> A2P 10DLC Registration
                    </h3>
                    <div className="flex items-center gap-2">
                        <Badge variant="outline" className={`capitalize text-[11px] ${badgeTone(data.brand_status)}`}>
                            Brand: {data.brand_status}
                        </Badge>
                        <Badge variant="outline" className={`capitalize text-[11px] ${badgeTone(data.campaign_status)}`}>
                            Campaign: {data.campaign_status}
                        </Badge>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                        <Label className="text-xs">Legal Brand Name</Label>
                        <Input
                            value={data.brand_name || ""}
                            onChange={(e) => setData((p) => ({ ...p, brand_name: e.target.value }))}
                            placeholder="Acme Services LLC"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs">EIN / Tax ID</Label>
                        <Input
                            className="font-mono"
                            value={data.brand_ein || ""}
                            onChange={(e) => setData((p) => ({ ...p, brand_ein: e.target.value }))}
                            placeholder="12-3456789"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs">Entity Type</Label>
                        <Select
                            value={data.brand_entity_type}
                            onValueChange={(v) => setData((p) => ({ ...p, brand_entity_type: v }))}
                        >
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="PRIVATE_PROFIT">Private Profit</SelectItem>
                                <SelectItem value="PUBLIC_PROFIT">Public Profit</SelectItem>
                                <SelectItem value="NON_PROFIT">Non-Profit</SelectItem>
                                <SelectItem value="SOLE_PROPRIETOR">Sole Proprietor</SelectItem>
                                <SelectItem value="GOVERNMENT">Government</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs">Campaign Use Case</Label>
                        <Select
                            value={data.campaign_use_case}
                            onValueChange={(v) => setData((p) => ({ ...p, campaign_use_case: v }))}
                        >
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="MIXED">Mixed</SelectItem>
                                <SelectItem value="CUSTOMER_CARE">Customer Care</SelectItem>
                                <SelectItem value="MARKETING">Marketing</SelectItem>
                                <SelectItem value="DELIVERY_NOTIFICATION">Notifications</SelectItem>
                                <SelectItem value="ACCOUNT_NOTIFICATION">Account Alerts</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label className="text-xs">Campaign Description</Label>
                    <Textarea
                        rows={2}
                        value={data.campaign_description || ""}
                        onChange={(e) => setData((p) => ({ ...p, campaign_description: e.target.value }))}
                        placeholder="Appointment reminders, missed-call text-back, and customer support updates."
                    />
                </div>

                <div className="space-y-1.5">
                    <Label className="text-xs">Sample Messages (one per line, up to 5)</Label>
                    <Textarea
                        rows={3}
                        value={sampleText}
                        onChange={(e) => setSampleText(e.target.value)}
                        placeholder={"Hi {name}, sorry we missed your call! How can we help? Reply STOP to opt out."}
                    />
                </div>

                {data.telnyx_brand_id && (
                    <div className="text-xs font-mono text-muted-foreground">
                        Telnyx Brand ID: {data.telnyx_brand_id}
                    </div>
                )}

                <div className="flex flex-wrap gap-2 justify-end pt-2 border-t border-border">
                    {data.telnyx_brand_id && (
                        <Button variant="outline" size="sm" onClick={handleSync} disabled={syncing} className="gap-1.5">
                            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} /> Sync Status
                        </Button>
                    )}
                    <Button variant="outline" size="sm" onClick={handleSubmitBrand} disabled={submitting} className="gap-1.5">
                        {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                        Register Brand
                    </Button>
                    <Button size="sm" onClick={handleSave} disabled={saving} className="gap-1.5">
                        {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        Save
                    </Button>
                </div>
            </div>

            {/* TCPA Quiet Hours */}
            <div className="lg:col-span-5 rounded-xl border border-border bg-card p-5 space-y-5">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold flex items-center gap-2">
                        <Clock className="w-4 h-4 text-primary" /> TCPA Quiet Hours
                    </h3>
                    <Badge
                        variant="outline"
                        className={
                            currentlyQuiet
                                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                                : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                        }
                    >
                        {currentlyQuiet ? "Quiet Hours Active" : "Sending Open"}
                    </Badge>
                </div>

                <div className="flex items-center justify-between">
                    <div>
                        <div className="text-xs font-medium">Enforce Quiet Hours</div>
                        <div className="text-[11px] text-muted-foreground">Blocks outbound SMS/calls inside quiet window</div>
                    </div>
                    <Switch
                        checked={data.tcpa_quiet_hours_enabled}
                        onCheckedChange={(v) => setData((p) => ({ ...p, tcpa_quiet_hours_enabled: v }))}
                    />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                        <Label className="text-xs">Quiet Start</Label>
                        <Input
                            type="time"
                            value={data.quiet_hours_start}
                            onChange={(e) => setData((p) => ({ ...p, quiet_hours_start: e.target.value }))}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs">Quiet End</Label>
                        <Input
                            type="time"
                            value={data.quiet_hours_end}
                            onChange={(e) => setData((p) => ({ ...p, quiet_hours_end: e.target.value }))}
                        />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label className="text-xs">Default Timezone</Label>
                    <Select
                        value={data.default_timezone}
                        onValueChange={(v) => setData((p) => ({ ...p, default_timezone: v }))}
                    >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                            {TIMEZONES.map((tz) => (
                                <SelectItem key={tz} value={tz}>{tz}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-3 pt-2 border-t border-border">
                    <label className="flex items-center justify-between text-xs">
                        <span>Enforce on outbound SMS</span>
                        <Switch
                            checked={data.enforce_on_sms}
                            onCheckedChange={(v) => setData((p) => ({ ...p, enforce_on_sms: v }))}
                        />
                    </label>
                    <label className="flex items-center justify-between text-xs">
                        <span>Enforce on outbound calls &amp; Power Dialer</span>
                        <Switch
                            checked={data.enforce_on_calls}
                            onCheckedChange={(v) => setData((p) => ({ ...p, enforce_on_calls: v }))}
                        />
                    </label>
                </div>

                <Button onClick={handleSave} disabled={saving} className="w-full">
                    {saving ? "Saving..." : "Save Quiet Hours"}
                </Button>
            </div>
        </div>
    );
}
