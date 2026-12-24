"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Merge, CheckCircle2 } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { DuplicateGroup } from "@/types/contact";
import { findDuplicateContacts, mergeContacts } from "../actions";

interface DuplicatesModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onMerged?: () => void;
}

export function DuplicatesModal({ open, onOpenChange, onMerged }: DuplicatesModalProps) {
    const [groups, setGroups] = useState<DuplicateGroup[]>([]);
    const [loading, setLoading] = useState(false);
    const [mergingKey, setMergingKey] = useState<string | null>(null);

    const load = async () => {
        setLoading(true);
        const res = await findDuplicateContacts();
        if (res.success && res.data) {
            setGroups(res.data);
        } else if (!res.success) {
            toast.error(res.error || "Failed to scan duplicates");
        }
        setLoading(false);
    };

    useEffect(() => {
        if (open) {
            load();
        }
    }, [open]);

    const handleMerge = async (group: DuplicateGroup, primaryId: string, secondaryId: string) => {
        setMergingKey(`${primaryId}:${secondaryId}`);
        try {
            const res = await mergeContacts(primaryId, secondaryId);
            if (!res.success) {
                toast.error(res.error || "Failed to merge contacts");
                return;
            }
            toast.success("Contacts merged");
            if (onMerged) onMerged();
            await load();
        } finally {
            setMergingKey(null);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl max-h-[80vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Merge className="w-5 h-5 text-primary" />
                        Duplicate Contacts
                    </DialogTitle>
                    <DialogDescription>
                        Matches grouped by normalized email or phone. Merging keeps the primary record and transfers deals, tasks, conversations, and activities.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto space-y-4 py-2">
                    {loading ? (
                        <div className="flex justify-center py-12">
                            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                        </div>
                    ) : groups.length === 0 ? (
                        <div className="text-center py-12 space-y-2">
                            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                            <p className="text-sm font-medium text-foreground">No duplicates detected</p>
                            <p className="text-xs text-muted-foreground">All contacts have unique emails and phone numbers.</p>
                        </div>
                    ) : (
                        groups.map((group) => {
                            const primary = group.contacts[0];
                            const secondaries = group.contacts.slice(1);
                            return (
                                <div key={group.key} className="border border-zinc-200 dark:border-white/[0.08] rounded-xl p-4 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Badge variant="secondary" className="text-[10px] uppercase">
                                                Same {group.reason}
                                            </Badge>
                                            <span className="text-xs font-mono text-foreground">{group.matchValue}</span>
                                        </div>
                                        <span className="text-xs text-muted-foreground">{group.contacts.length} records</span>
                                    </div>

                                    <div className="space-y-2">
                                        <div className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20 flex items-center justify-between text-xs">
                                            <div>
                                                <div className="font-semibold text-foreground">
                                                    {primary.first_name} {primary.last_name}{" "}
                                                    <Badge className="ml-1 text-[10px] bg-emerald-600">Primary</Badge>
                                                </div>
                                                <div className="text-muted-foreground mt-0.5">
                                                    {primary.email || "No email"} · {primary.phone || "No phone"}
                                                </div>
                                            </div>
                                        </div>

                                        {secondaries.map((sec) => {
                                            const isMerging = mergingKey === `${primary.id}:${sec.id}`;
                                            return (
                                                <div key={sec.id} className="p-3 rounded-lg border border-zinc-200 dark:border-white/[0.08] flex items-center justify-between text-xs gap-3">
                                                    <div className="min-w-0">
                                                        <div className="font-semibold text-foreground truncate">
                                                            {sec.first_name} {sec.last_name}
                                                        </div>
                                                        <div className="text-muted-foreground mt-0.5 truncate">
                                                            {sec.email || "No email"} · {sec.phone || "No phone"}
                                                        </div>
                                                    </div>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        disabled={Boolean(mergingKey)}
                                                        onClick={() => handleMerge(group, primary.id, sec.id)}
                                                        className="shrink-0 text-xs gap-1.5"
                                                    >
                                                        {isMerging ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Merge className="w-3.5 h-3.5" />}
                                                        Merge into Primary
                                                    </Button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
