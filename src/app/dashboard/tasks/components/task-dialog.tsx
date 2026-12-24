"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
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
import type { TaskItem, TaskPriority, TaskStatus } from "@/types/crm";

interface Option {
    id: string;
    label: string;
}

interface TaskDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    task?: TaskItem | null;
    members: Option[];
    contacts: Option[];
    defaultContactId?: string | null;
    onSave: (payload: Record<string, unknown>, id?: string) => Promise<void>;
}

export function TaskDialog({
    open,
    onOpenChange,
    task,
    members,
    contacts,
    defaultContactId,
    onSave,
}: TaskDialogProps) {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [priority, setPriority] = useState<TaskPriority>("medium");
    const [status, setStatus] = useState<TaskStatus>("pending");
    const [dueDate, setDueDate] = useState("");
    const [contactId, setContactId] = useState<string>("none");
    const [assignedTo, setAssignedTo] = useState<string>("none");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!open) return;
        if (task) {
            setTitle(task.title);
            setDescription(task.description || "");
            setPriority(task.priority);
            setStatus(task.status);
            setDueDate(task.due_date ? task.due_date.slice(0, 16) : "");
            setContactId(task.contact_id || "none");
            setAssignedTo(task.assigned_to || "none");
        } else {
            setTitle("");
            setDescription("");
            setPriority("medium");
            setStatus("pending");
            setDueDate("");
            setContactId(defaultContactId || "none");
            setAssignedTo("none");
        }
    }, [open, task, defaultContactId]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) return;
        setSaving(true);
        try {
            await onSave(
                {
                    title: title.trim(),
                    description: description.trim() || null,
                    priority,
                    status,
                    dueDate: dueDate ? new Date(dueDate).toISOString() : null,
                    contactId: contactId === "none" ? null : contactId,
                    assignedTo: assignedTo === "none" ? null : assignedTo,
                },
                task?.id
            );
            onOpenChange(false);
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{task ? "Edit Task" : "New Task"}</DialogTitle>
                    <DialogDescription>
                        Track follow-ups across contacts, deals, and team members.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="task-title">Title</Label>
                        <Input
                            id="task-title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Follow up with quote details"
                            required
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="task-description">Description</Label>
                        <Textarea
                            id="task-description"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Context or checklist notes..."
                            className="min-h-[80px]"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label>Priority</Label>
                            <Select value={priority} onValueChange={(v) => setPriority(v as TaskPriority)}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="low">Low</SelectItem>
                                    <SelectItem value="medium">Medium</SelectItem>
                                    <SelectItem value="high">High</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label>Status</Label>
                            <Select value={status} onValueChange={(v) => setStatus(v as TaskStatus)}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="pending">Pending</SelectItem>
                                    <SelectItem value="in_progress">In Progress</SelectItem>
                                    <SelectItem value="completed">Completed</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="task-due">Due Date</Label>
                            <Input
                                id="task-due"
                                type="datetime-local"
                                value={dueDate}
                                onChange={(e) => setDueDate(e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Assignee</Label>
                            <Select value={assignedTo} onValueChange={setAssignedTo}>
                                <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">Unassigned</SelectItem>
                                    {members.map((m) => (
                                        <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <Label>Contact</Label>
                        <Select value={contactId} onValueChange={setContactId}>
                            <SelectTrigger><SelectValue placeholder="No linked contact" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">None</SelectItem>
                                {contacts.map((c) => (
                                    <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={saving || !title.trim()}>
                            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            {task ? "Save Changes" : "Create Task"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
