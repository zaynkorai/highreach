"use client";

import { useState } from "react";
import { Voicemail, Plus, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
    createVoicemailDropAction,
    deleteVoicemailDropAction,
    listVoicemailDropsAction,
} from "../actions";
import type { VoicemailDropItem } from "@/types/telephony";

interface VoicemailDropsTabProps {
    drops: VoicemailDropItem[];
    onDropsChange: (drops: VoicemailDropItem[]) => void;
}

export function VoicemailDropsTab({ drops, onDropsChange }: VoicemailDropsTabProps) {
    const [name, setName] = useState("");
    const [audioUrl, setAudioUrl] = useState("");
    const [scriptText, setScriptText] = useState("");
    const [voice, setVoice] = useState<"female" | "male" | "neutral">("female");
    const [saving, setSaving] = useState(false);

    const refresh = async () => {
        const res = await listVoicemailDropsAction();
        if (res.success && res.data) onDropsChange(res.data);
    };

    const handleCreate = async () => {
        setSaving(true);
        try {
            const res = await createVoicemailDropAction({
                name,
                audioUrl: audioUrl.trim() || null,
                scriptText: scriptText.trim() || null,
                voice,
            });
            if (res.success) {
                toast.success("Voicemail drop saved");
                setName("");
                setAudioUrl("");
                setScriptText("");
                await refresh();
            } else {
                toast.error(res.error || "Failed to save voicemail drop");
            }
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        const res = await deleteVoicemailDropAction(id);
        if (res.success) {
            toast.success("Voicemail drop deleted");
            await refresh();
        } else {
            toast.error(res.error || "Failed to delete");
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-xl border border-border bg-card p-5 space-y-4">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                    <Voicemail className="w-4 h-4 text-primary" /> Create Voicemail Drop
                </h3>
                <div className="space-y-1.5">
                    <Label className="text-xs">Preset Name</Label>
                    <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Missed Estimate Follow-up" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-xs">Spoken TTS Script (used if no audio URL)</Label>
                    <Textarea
                        rows={4}
                        value={scriptText}
                        onChange={(e) => setScriptText(e.target.value)}
                        placeholder="Hi, this is Alex from HighReach. Sorry we missed you — please call us back at your convenience."
                    />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                        <Label className="text-xs">Audio File URL (optional)</Label>
                        <Input value={audioUrl} onChange={(e) => setAudioUrl(e.target.value)} placeholder="https://.../vm.mp3" />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-xs">TTS Voice</Label>
                        <Select value={voice} onValueChange={(v) => setVoice(v as "female" | "male" | "neutral")}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="female">Female</SelectItem>
                                <SelectItem value="male">Male</SelectItem>
                                <SelectItem value="neutral">Neutral</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <Button onClick={handleCreate} disabled={saving} className="w-full gap-1.5">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    Save Voicemail Drop
                </Button>
            </div>

            <div className="lg:col-span-7 space-y-3">
                {drops.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                        No voicemail drops yet. Add one to use in Power Dialer or workflow actions.
                    </div>
                ) : (
                    drops.map((d) => (
                        <div key={d.id} className="rounded-xl border border-border bg-card p-4 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <div className="text-sm font-semibold">{d.name}</div>
                                    <div className="text-xs text-muted-foreground capitalize">
                                        {d.audio_url ? "Audio File" : `TTS Script · ${d.voice} voice`}
                                    </div>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                    onClick={() => handleDelete(d.id)}
                                >
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            </div>
                            {d.script_text && <p className="text-xs text-muted-foreground leading-relaxed">{d.script_text}</p>}
                            {d.audio_url && <audio controls src={d.audio_url} className="w-full h-8" />}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
