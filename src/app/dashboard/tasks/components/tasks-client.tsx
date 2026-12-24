"use client";

import { useMemo, useState } from "react";
import { format, isPast } from "date-fns";
import { toast } from "sonner";
import {
    CheckCircle2,
    Circle,
    Clock,
    Plus,
    Search,
    Trash2,
    Edit2,
    User,
    Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { TaskItem, TaskPriority, TaskStatus } from "@/types/crm";
import { createTask, deleteTask, toggleTaskStatus, updateTask } from "../actions";
import { TaskDialog } from "./task-dialog";

interface Option {
    id: string;
    label: string;
}

interface TasksClientProps {
    initialTasks: TaskItem[];
    members: Option[];
    contacts: Option[];
    currentUserId: string;
}

const PRIORITY_STYLES: Record<TaskPriority, string> = {
    high: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
    medium: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
    low: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20",
};

export function TasksClient({ initialTasks, members, contacts, currentUserId }: TasksClientProps) {
    const [tasks, setTasks] = useState<TaskItem[]>(initialTasks);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<"all" | "open" | "overdue" | TaskStatus>("open");
    const [priorityFilter, setPriorityFilter] = useState<"all" | TaskPriority>("all");
    const [assigneeFilter, setAssigneeFilter] = useState<string>("all");
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<TaskItem | null>(null);

    const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m.label])), [members]);
    const contactMap = useMemo(() => new Map(contacts.map((c) => [c.id, c.label])), [contacts]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return tasks.filter((t) => {
            if (statusFilter === "open" && t.status === "completed") return false;
            if (statusFilter === "overdue" && (t.status === "completed" || !t.due_date || !isPast(new Date(t.due_date)))) {
                return false;
            }
            if (statusFilter !== "all" && statusFilter !== "open" && statusFilter !== "overdue" && t.status !== statusFilter) {
                return false;
            }
            if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
            if (assigneeFilter === "me" && t.assigned_to !== currentUserId) return false;
            if (assigneeFilter !== "all" && assigneeFilter !== "me" && t.assigned_to !== assigneeFilter) return false;
            if (q) {
                const hay = `${t.title} ${t.description || ""} ${t.contact_name || ""}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [tasks, search, statusFilter, priorityFilter, assigneeFilter, currentUserId]);

    const counts = useMemo(() => {
        const open = tasks.filter((t) => t.status !== "completed").length;
        const overdue = tasks.filter((t) => t.status !== "completed" && t.due_date && isPast(new Date(t.due_date))).length;
        const completed = tasks.filter((t) => t.status === "completed").length;
        return { open, overdue, completed, total: tasks.length };
    }, [tasks]);

    const enrichTask = (t: TaskItem): TaskItem => ({
        ...t,
        contact_name: t.contact_id ? contactMap.get(t.contact_id) || t.contact_name || null : null,
        assigned_to_name: t.assigned_to ? memberMap.get(t.assigned_to) || t.assigned_to_name || null : null,
    });

    const handleSave = async (payload: Record<string, unknown>, id?: string) => {
        if (id) {
            const res = await updateTask(id, payload);
            if (!res.success) {
                toast.error(res.error || "Failed to update task");
                throw new Error(res.error);
            }
            setTasks((prev) => prev.map((t) => (t.id === id ? enrichTask(res.data) : t)));
            toast.success("Task updated");
        } else {
            const res = await createTask(payload);
            if (!res.success) {
                toast.error(res.error || "Failed to create task");
                throw new Error(res.error);
            }
            setTasks((prev) => [enrichTask(res.data), ...prev]);
            toast.success("Task created");
        }
    };

    const handleToggle = async (task: TaskItem) => {
        const next: TaskStatus = task.status === "completed" ? "pending" : "completed";
        setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: next } : t)));
        const res = await toggleTaskStatus(task.id, next);
        if (!res.success) {
            setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
            toast.error(res.error || "Failed to update task");
            return;
        }
        setTasks((prev) => prev.map((t) => (t.id === task.id ? enrichTask(res.data) : t)));
    };

    const handleDelete = async (task: TaskItem) => {
        if (!confirm(`Delete task "${task.title}"?`)) return;
        const res = await deleteTask(task.id);
        if (!res.success) {
            toast.error(res.error || "Failed to delete task");
            return;
        }
        setTasks((prev) => prev.filter((t) => t.id !== task.id));
        toast.success("Task deleted");
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200/80 dark:border-white/[0.08]">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">Tasks</h1>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                        Manage follow-ups linked to contacts and deals.
                    </p>
                </div>
                <Button
                    onClick={() => {
                        setEditingTask(null);
                        setDialogOpen(true);
                    }}
                    className="gap-2"
                >
                    <Plus className="w-4 h-4" />
                    New Task
                </Button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                    { label: "Open", value: counts.open, filter: "open" as const },
                    { label: "Overdue", value: counts.overdue, filter: "overdue" as const, warn: counts.overdue > 0 },
                    { label: "Completed", value: counts.completed, filter: "completed" as const },
                    { label: "All", value: counts.total, filter: "all" as const },
                ].map((stat) => (
                    <button
                        key={stat.label}
                        type="button"
                        onClick={() => setStatusFilter(stat.filter)}
                        className={cn(
                            "p-4 rounded-xl border text-left transition-all",
                            statusFilter === stat.filter
                                ? "bg-white dark:bg-zinc-900 border-primary shadow-sm"
                                : "bg-white/60 dark:bg-zinc-900/50 border-zinc-200 dark:border-white/[0.08] hover:border-zinc-300"
                        )}
                    >
                        <div className="text-xs font-medium text-muted-foreground">{stat.label}</div>
                        <div className={cn("text-2xl font-bold mt-1 tabular-nums", stat.warn && "text-red-600 dark:text-red-400")}>
                            {stat.value}
                        </div>
                    </button>
                ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5" />
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search tasks..."
                        className="pl-9 bg-white dark:bg-zinc-900"
                    />
                </div>
                <Select value={priorityFilter} onValueChange={(v) => setPriorityFilter(v as "all" | TaskPriority)}>
                    <SelectTrigger className="w-full sm:w-40 bg-white dark:bg-zinc-900">
                        <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Priorities</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                </Select>
                <Select value={assigneeFilter} onValueChange={setAssigneeFilter}>
                    <SelectTrigger className="w-full sm:w-48 bg-white dark:bg-zinc-900">
                        <SelectValue placeholder="Assignee" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Everyone</SelectItem>
                        <SelectItem value="me">Assigned to Me</SelectItem>
                        {members.map((m) => (
                            <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/[0.08] rounded-2xl overflow-hidden">
                {filtered.length === 0 ? (
                    <div className="py-16 text-center text-sm text-muted-foreground">
                        No tasks match the current filters.
                    </div>
                ) : (
                    <ul className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
                        {filtered.map((task) => {
                            const isDone = task.status === "completed";
                            const overdue = !isDone && task.due_date && isPast(new Date(task.due_date));
                            return (
                                <li
                                    key={task.id}
                                    className="group flex items-start gap-3 px-5 py-4 hover:bg-zinc-50 dark:hover:bg-white/[0.02] transition-colors"
                                >
                                    <button
                                        type="button"
                                        onClick={() => handleToggle(task)}
                                        className="mt-0.5 text-zinc-400 hover:text-primary transition-colors"
                                        aria-label={isDone ? "Mark task incomplete" : "Mark task complete"}
                                    >
                                        {isDone ? (
                                            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                                        ) : (
                                            <Circle className="w-5 h-5" />
                                        )}
                                    </button>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span
                                                className={cn(
                                                    "text-sm font-semibold text-foreground",
                                                    isDone && "line-through text-muted-foreground"
                                                )}
                                            >
                                                {task.title}
                                            </span>
                                            <Badge variant="outline" className={cn("text-[10px] capitalize", PRIORITY_STYLES[task.priority])}>
                                                {task.priority}
                                            </Badge>
                                            {task.status === "in_progress" && (
                                                <Badge variant="secondary" className="text-[10px] gap-1">
                                                    <Clock className="w-3 h-3" /> In Progress
                                                </Badge>
                                            )}
                                        </div>
                                        {task.description && (
                                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{task.description}</p>
                                        )}
                                        <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-muted-foreground">
                                            {task.contact_name && (
                                                <span className="inline-flex items-center gap-1">
                                                    <User className="w-3 h-3" /> {task.contact_name}
                                                </span>
                                            )}
                                            {task.assigned_to_name && (
                                                <span>Owner: {task.assigned_to_name}</span>
                                            )}
                                            {task.due_date && (
                                                <span className={cn("inline-flex items-center gap-1", overdue && "text-red-600 dark:text-red-400 font-semibold")}>
                                                    <Calendar className="w-3 h-3" />
                                                    {overdue ? "Overdue · " : ""}
                                                    {format(new Date(task.due_date), "MMM d, h:mm a")}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8"
                                            onClick={() => {
                                                setEditingTask(task);
                                                setDialogOpen(true);
                                            }}
                                        >
                                            <Edit2 className="w-4 h-4" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 text-zinc-400 hover:text-red-500"
                                            onClick={() => handleDelete(task)}
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            <TaskDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                task={editingTask}
                members={members}
                contacts={contacts}
                onSave={handleSave}
            />
        </div>
    );
}
