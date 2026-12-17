"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Link2,
  Maximize2,
  MessageSquare,
  Minimize2,
  Paperclip,
  Plus,
  Search,
  Send,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  Avatar,
  Card,
  ConfirmDialog,
  FieldShell,
  MagneticButton,
  MultiSelect,
  SelectInput,
  TextInput,
} from "@/components/shared/ui-kit";
import { TASK_PROJECTS } from "@/mock-data/oms-modules";
import { cn } from "@/lib/utils";
import { getEffectiveTaskStatus } from "@/services/tasks.service";
import { useCIPStore } from "@/store/cip-store";
import type {
  OmsTask,
  TaskAttachment,
  TaskConnectedModule,
  TaskPriority,
  TaskStatus,
  TaskSubtask,
} from "@/types/cip";
import { TaskPriorityBadge, TaskStatusBadge } from "./task-badges";

interface TaskDetailPanelProps {
  taskId: string | null; // null => create new task
  mode?: "panel" | "page";
  onClose?: () => void;
  onCreated?: (task: OmsTask) => void;
  onDeleted?: () => void;
}

export function TaskDetailPanel({
  taskId,
  mode = "panel",
  onClose,
  onCreated,
  onDeleted,
}: TaskDetailPanelProps) {
  const {
    tasks,
    teamMembers,
    masterData,
    simulations,
    loanCalculations,
    createTask,
    updateTask,
    deleteTask,
    toggleSubtaskComplete,
    addSubtask,
    addTaskComment,
    addTaskDependency,
    removeTaskDependency,
    notifyToast,
  } = useCIPStore();

  const existingTask = useMemo(
    () => (taskId && taskId !== "new" ? tasks.find((t) => t.id === taskId) ?? null : null),
    [taskId, tasks],
  );
  const isCreateMode = !existingTask;

  // Resizable drawer & fullscreen state (panel mode)
  const [panelWidth, setPanelWidth] = useState(560);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Draft fields for Create mode (or immediate edits in Edit mode)
  const [draftTitle, setDraftTitle] = useState("");
  const [draftSubtitle, setDraftSubtitle] = useState("");
  const [draftDescription, setDraftDescription] = useState("");
  const [draftAssigneeId, setDraftAssigneeId] = useState("tm-self");
  const [draftWatcherIds, setDraftWatcherIds] = useState<string[]>(["tm-self"]);
  const [draftProject, setDraftProject] = useState(TASK_PROJECTS[0]);
  const [draftSection, setDraftSection] = useState("Recently assigned");
  const [draftStatus, setDraftStatus] = useState<TaskStatus>("Active");
  const [draftPriority, setDraftPriority] = useState<TaskPriority>("Medium");
  const [draftStartDate, setDraftStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [draftDeadline, setDraftDeadline] = useState("");
  const [draftProgress, setDraftProgress] = useState(0);
  const [draftDependsOn, setDraftDependsOn] = useState<string[]>([]);
  const [draftConnected, setDraftConnected] = useState<TaskConnectedModule[]>([]);

  // Subtask drilldown & creation
  const [subtaskTitle, setSubtaskTitle] = useState("");
  const [subtaskStack, setSubtaskStack] = useState<TaskSubtask[]>([]);
  const [selectedDepToAdd, setSelectedDepToAdd] = useState("");
  const [selectedModuleToLink, setSelectedModuleToLink] = useState("");
  const [newComment, setNewComment] = useState("");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  // Activity Log controls
  const [activitySearch, setActivitySearch] = useState("");
  const [activityCategory, setActivityCategory] = useState<string>("all");
  const [activitySort, setActivitySort] = useState<"Newest" | "Oldest">("Newest");
  const [activityDensity, setActivityDensity] = useState<"Detailed" | "Compact">("Detailed");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const title = existingTask ? existingTask.title : draftTitle;
  const subtitle = existingTask ? existingTask.subtitle : draftSubtitle;
  const description = existingTask ? existingTask.description : draftDescription;
  const assigneeId = existingTask ? existingTask.assigneeId : draftAssigneeId;
  const watcherIds = existingTask ? existingTask.watcherIds : draftWatcherIds;
  const project = existingTask ? existingTask.project : draftProject;
  const section = existingTask ? existingTask.section : draftSection;
  const status = existingTask ? existingTask.status : draftStatus;
  const priority = existingTask ? existingTask.priority : draftPriority;
  const startDate = existingTask ? existingTask.startDate : draftStartDate;
  const deadline = existingTask ? existingTask.deadline : draftDeadline;
  const progress = existingTask ? existingTask.progress : draftProgress;
  const dependsOnIds = existingTask ? existingTask.dependsOnIds : draftDependsOn;
  const connectedModules = existingTask ? existingTask.connectedModules : draftConnected;

  const activeSubtaskContext = subtaskStack[subtaskStack.length - 1] ?? null;

  const effectiveStatus = existingTask ? getEffectiveTaskStatus(existingTask, tasks) : draftStatus;

  const availableDependencyOptions = useMemo(
    () =>
      tasks.filter(
        (t) => t.id !== existingTask?.id && !dependsOnIds.includes(t.id),
      ),
    [dependsOnIds, existingTask?.id, tasks],
  );

  const linkableModules = useMemo(() => {
    const progOpts = masterData.programmes.slice(0, 12).map((p) => ({
      key: `programme:${p.id}`,
      type: "programme" as const,
      recordId: p.id,
      label: `Programme · ${p.name}`,
    }));
    const simOpts = simulations.map((s) => ({
      key: `simulation:${s.id}`,
      type: "simulation" as const,
      recordId: s.id,
      label: `PR Scenario · ${s.scenarioName}`,
    }));
    const loanOpts = loanCalculations.map((l) => ({
      key: `loan:${l.id}`,
      type: "loan" as const,
      recordId: l.id,
      label: `Loan Plan · ${l.calculationName}`,
    }));
    return [...progOpts, ...simOpts, ...loanOpts];
  }, [loanCalculations, masterData.programmes, simulations]);

  const filteredActivities = useMemo(() => {
    if (!existingTask) return [];
    let list = existingTask.activityLog.filter((item) => {
      if (activityCategory !== "all" && item.category !== activityCategory) return false;
      if (
        activitySearch.trim() &&
        !`${item.actorName} ${item.action}`.toLowerCase().includes(activitySearch.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
    if (activitySort === "Oldest") {
      list = [...list].reverse();
    }
    return list;
  }, [activityCategory, activitySearch, activitySort, existingTask]);

  const startResizing = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = panelWidth;
    const onMove = (mv: MouseEvent) => {
      const next = Math.max(420, Math.min(window.innerWidth - 80, startW + (startX - mv.clientX)));
      setPanelWidth(next);
    };
    const onUp = () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  };

  const handleSaveCreate = () => {
    if (!draftTitle.trim()) {
      notifyToast("Please enter a task title", "error");
      return;
    }
    const created = createTask({
      title: draftTitle,
      subtitle: draftSubtitle,
      description: draftDescription,
      assigneeId: draftAssigneeId,
      watcherIds: draftWatcherIds,
      project: draftProject,
      section: draftSection,
      status: draftStatus,
      priority: draftPriority,
      startDate: draftStartDate,
      deadline: draftDeadline,
      progress: draftProgress,
      dependsOnIds: draftDependsOn,
      connectedModules: draftConnected,
    });
    onCreated?.(created);
    onClose?.();
  };

  const handleAddDependencyClick = (blockerId: string) => {
    if (!blockerId) return;
    if (existingTask) {
      const res = addTaskDependency(blockerId, existingTask.id);
      if (!res.ok && res.error) notifyToast(res.error, "error");
    } else if (!draftDependsOn.includes(blockerId)) {
      setDraftDependsOn((prev) => [...prev, blockerId]);
    }
    setSelectedDepToAdd("");
  };

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !existingTask) return;
    const nextAttachments: TaskAttachment[] = Array.from(files).map((f) => ({
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: f.name,
      sizeLabel: f.size > 1024 * 1024 ? `${(f.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(f.size / 1024))} KB`,
      mimeType: f.type || "application/octet-stream",
      uploadedAt: new Date().toISOString().slice(0, 10),
      uploadedBy: "Workspace",
    }));
    updateTask(
      existingTask.id,
      { attachments: [...existingTask.attachments, ...nextAttachments] },
      `attached ${nextAttachments.map((a) => a.name).join(", ")}`,
    );
    notifyToast(`Attached ${nextAttachments.length} file(s)`, "success");
    e.target.value = "";
  };

  const handleLinkModule = (key: string) => {
    const found = linkableModules.find((m) => m.key === key);
    if (!found) return;
    const nextMod: TaskConnectedModule = {
      type: found.type,
      recordId: found.recordId,
      label: found.label,
    };
    if (existingTask) {
      const exists = existingTask.connectedModules.some(
        (m) => m.type === nextMod.type && m.recordId === nextMod.recordId,
      );
      if (!exists) {
        updateTask(
          existingTask.id,
          { connectedModules: [...existingTask.connectedModules, nextMod] },
          `linked ${nextMod.label}`,
        );
      }
    } else if (!draftConnected.some((m) => m.type === nextMod.type && m.recordId === nextMod.recordId)) {
      setDraftConnected((prev) => [...prev, nextMod]);
    }
    setSelectedModuleToLink("");
  };

  const moduleHref = (m: TaskConnectedModule): string => {
    if (m.type === "programme") return `/programme-matcher/${m.recordId}`;
    if (m.type === "simulation") return "/pr-simulator/results";
    if (m.type === "loan") return "/education-loan/results";
    return "/consultations";
  };

  const body = (
    <div className="flex h-full flex-col bg-card">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
        <div className="flex min-w-0 items-center gap-2.5">
          {subtaskStack.length > 0 ? (
            <button
              type="button"
              onClick={() => setSubtaskStack((prev) => prev.slice(0, -1))}
              className="fy-chip fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Parent
            </button>
          ) : null}
          <span className="truncate text-xs font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
            {isCreateMode ? "Create New Task" : activeSubtaskContext ? "Subtask Detail" : `Task · ${existingTask?.id}`}
          </span>
          {!isCreateMode ? <TaskStatusBadge status={effectiveStatus} /> : null}
          {!isCreateMode ? <TaskPriorityBadge priority={priority} /> : null}
        </div>

        <div className="flex items-center gap-1.5">
          {existingTask && mode === "panel" ? (
            <Link
              href={`/tasks/${existingTask.id}`}
              className="fy-focus inline-flex h-8 items-center gap-1.5 rounded-full bg-muted px-3 text-xs font-medium text-foreground hover:bg-[var(--fy-soft)]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Full view
            </Link>
          ) : null}
          {mode === "panel" ? (
            <button
              type="button"
              onClick={() => setIsFullscreen((f) => !f)}
              aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
              className="fy-focus grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          ) : null}
          {existingTask ? (
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              aria-label="Delete task"
              className="fy-focus grid h-8 w-8 place-items-center rounded-full text-[var(--fy-rose)] hover:bg-[var(--fy-rose-bg)]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : null}
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="fy-focus grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="fy-scroll flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
        {activeSubtaskContext ? (
          <Card className="border border-border bg-muted/40 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
              Inspecting Subtask
            </p>
            <h3 className="mt-1 text-lg font-semibold">{activeSubtaskContext.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {activeSubtaskContext.description || "Part of parent task checklist."}
            </p>
            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (existingTask) {
                    toggleSubtaskComplete(existingTask.id, activeSubtaskContext.id);
                    setSubtaskStack((prev) =>
                      prev.map((s) =>
                        s.id === activeSubtaskContext.id ? { ...s, completed: !s.completed } : s,
                      ),
                    );
                  }
                }}
                className="fy-primary fy-focus inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium"
              >
                <Check className="h-3.5 w-3.5" />
                {activeSubtaskContext.completed ? "Mark Incomplete" : "Mark Complete"}
              </button>
            </div>
          </Card>
        ) : null}

        {/* Core Fields */}
        <section className="grid gap-4">
          <FieldShell label="Task Title" required>
            <TextInput
              value={title}
              placeholder="e.g. Submit University of Toronto Fall 2026 application"
              onChange={(e) =>
                existingTask
                  ? updateTask(existingTask.id, { title: e.target.value })
                  : setDraftTitle(e.target.value)
              }
            />
          </FieldShell>

          <FieldShell label="Subtitle / Milestone Summary">
            <TextInput
              value={subtitle}
              placeholder="Short operational summary..."
              onChange={(e) =>
                existingTask
                  ? updateTask(existingTask.id, { subtitle: e.target.value })
                  : setDraftSubtitle(e.target.value)
              }
            />
          </FieldShell>

          <FieldShell label="Description">
            <textarea
              value={description}
              rows={3}
              placeholder="Acceptance criteria, document notes, or next steps..."
              onChange={(e) =>
                existingTask
                  ? updateTask(existingTask.id, { description: e.target.value })
                  : setDraftDescription(e.target.value)
              }
              className="w-full rounded-xl border-[1.5px] border-border bg-muted p-3 text-sm text-foreground outline-none transition-[border-color,box-shadow] focus-visible:border-[var(--fy-600)] focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--fy-600)_20%,transparent)]"
            />
          </FieldShell>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FieldShell label="Assignee">
              <SelectInput
                value={assigneeId}
                onChange={(e) =>
                  existingTask
                    ? updateTask(
                        existingTask.id,
                        { assigneeId: e.target.value },
                        `reassigned to ${teamMembers.find((m) => m.id === e.target.value)?.name ?? "member"}`,
                      )
                    : setDraftAssigneeId(e.target.value)
                }
              >
                {teamMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.department})
                  </option>
                ))}
              </SelectInput>
            </FieldShell>

            <FieldShell label="Project / Track">
              <SelectInput
                value={project}
                onChange={(e) =>
                  existingTask
                    ? updateTask(existingTask.id, { project: e.target.value })
                    : setDraftProject(e.target.value)
                }
              >
                {TASK_PROJECTS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </SelectInput>
            </FieldShell>

            <FieldShell label="Status">
              <SelectInput
                value={status}
                onChange={(e) => {
                  const next = e.target.value as TaskStatus;
                  if (existingTask) {
                    updateTask(existingTask.id, { status: next }, `changed status to ${next}`);
                  } else {
                    setDraftStatus(next);
                  }
                }}
              >
                <option value="Planning">Planning</option>
                <option value="Active">Active</option>
                <option value="In Review">In Review</option>
                <option value="On Hold">On Hold</option>
                <option value="Completed">Completed</option>
              </SelectInput>
            </FieldShell>

            <FieldShell label="Priority">
              <SelectInput
                value={priority}
                onChange={(e) => {
                  const next = e.target.value as TaskPriority;
                  if (existingTask) {
                    updateTask(existingTask.id, { priority: next }, `set priority to ${next}`);
                  } else {
                    setDraftPriority(next);
                  }
                }}
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </SelectInput>
            </FieldShell>

            <FieldShell label="Start Date">
              <TextInput
                type="date"
                value={startDate}
                onChange={(e) =>
                  existingTask
                    ? updateTask(existingTask.id, { startDate: e.target.value })
                    : setDraftStartDate(e.target.value)
                }
              />
            </FieldShell>

            <FieldShell label="Deadline">
              <TextInput
                type="date"
                value={deadline}
                onChange={(e) =>
                  existingTask
                    ? updateTask(existingTask.id, { deadline: e.target.value })
                    : setDraftDeadline(e.target.value)
                }
              />
            </FieldShell>
          </div>

          <FieldShell label={`Completion Progress (${progress}%)`}>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={progress}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (existingTask) {
                  updateTask(existingTask.id, { progress: val });
                } else {
                  setDraftProgress(val);
                }
              }}
              className="w-full accent-[var(--fy-700)]"
            />
          </FieldShell>

          <FieldShell label="Section">
            <SelectInput
              value={section}
              onChange={(e) =>
                existingTask
                  ? updateTask(existingTask.id, { section: e.target.value })
                  : setDraftSection(e.target.value)
              }
            >
              <option value="Recently assigned">Recently assigned</option>
              <option value="Application & Visa Prep">Application &amp; Visa Prep</option>
              <option value="Counsellor Review Queue">Counsellor Review Queue</option>
            </SelectInput>
          </FieldShell>

          <FieldShell label="Watchers / Collaborators">
            <MultiSelect
              options={teamMembers.map((m) => ({ value: m.id, label: m.name }))}
              values={watcherIds}
              onChange={(next) =>
                existingTask
                  ? updateTask(existingTask.id, { watcherIds: next })
                  : setDraftWatcherIds(next)
              }
            />
          </FieldShell>
        </section>

        {/* Subtasks */}
        {existingTask ? (
          <section className="border-t border-border pt-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                Subtasks ({existingTask.subtasks.filter((s) => s.completed).length}/
                {existingTask.subtasks.length})
              </h3>
            </div>
            <div className="space-y-2">
              {existingTask.subtasks.map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 px-3 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() => toggleSubtaskComplete(existingTask.id, sub.id)}
                    aria-label={`Toggle ${sub.title}`}
                    className={cn(
                      "grid h-5 w-5 flex-none place-items-center rounded-full border-2 transition-colors",
                      sub.completed
                        ? "border-[var(--fy-700)] bg-[var(--fy-700)] text-white"
                        : "border-border hover:border-[var(--fy-700)]",
                    )}
                  >
                    {sub.completed ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                  </button>
                  <span
                    className={cn(
                      "min-w-0 flex-1 truncate text-sm font-medium",
                      sub.completed && "line-through text-muted-foreground",
                    )}
                  >
                    {sub.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSubtaskStack((prev) => [...prev, sub])}
                    className="text-xs font-semibold text-[var(--fy-text)] hover:underline"
                  >
                    Inspect →
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <TextInput
                  value={subtaskTitle}
                  placeholder="Add a subtask..."
                  onChange={(e) => setSubtaskTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && subtaskTitle.trim()) {
                      e.preventDefault();
                      addSubtask(existingTask.id, subtaskTitle);
                      setSubtaskTitle("");
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (subtaskTitle.trim()) {
                      addSubtask(existingTask.id, subtaskTitle);
                      setSubtaskTitle("");
                    }
                  }}
                  className="fy-chip fy-focus h-11 rounded-xl px-4 text-xs font-semibold"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </button>
              </div>
            </div>
          </section>
        ) : null}

        {/* Dependencies */}
        <section className="border-t border-border pt-5">
          <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
            <Link2 className="h-3.5 w-3.5" />
            Prerequisites / Dependencies ({dependsOnIds.length})
          </h3>
          <div className="space-y-2">
            {dependsOnIds.map((depId) => {
              const dep = tasks.find((t) => t.id === depId);
              if (!dep) return null;
              return (
                <div
                  key={depId}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm"
                >
                  <span className="min-w-0 flex-1 truncate font-medium">{dep.title}</span>
                  <TaskStatusBadge status={dep.status} />
                  <button
                    type="button"
                    aria-label={`Remove dependency ${dep.title}`}
                    onClick={() =>
                      existingTask
                        ? removeTaskDependency(depId, existingTask.id)
                        : setDraftDependsOn((prev) => prev.filter((d) => d !== depId))
                    }
                    className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-[var(--fy-rose)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
            <SelectInput
              value={selectedDepToAdd}
              onChange={(e) => handleAddDependencyClick(e.target.value)}
            >
              <option value="">+ Link prerequisite task...</option>
              {availableDependencyOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.status})
                </option>
              ))}
            </SelectInput>
          </div>
        </section>

        {/* Connected CIP Modules */}
        <section className="border-t border-border pt-5">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
            Connected CIP Study Abroad Records ({connectedModules.length})
          </h3>
          <div className="space-y-2">
            {connectedModules.map((mod) => (
              <div
                key={`${mod.type}-${mod.recordId}`}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-[var(--fy-soft)]/50 px-3 py-2 text-sm"
              >
                <Link
                  href={moduleHref(mod)}
                  className="min-w-0 flex-1 truncate font-medium text-[var(--fy-text)] hover:underline"
                >
                  {mod.label}
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    existingTask
                      ? updateTask(existingTask.id, {
                          connectedModules: existingTask.connectedModules.filter(
                            (m) => !(m.type === mod.type && m.recordId === mod.recordId),
                          ),
                        })
                      : setDraftConnected((prev) =>
                          prev.filter((m) => !(m.type === mod.type && m.recordId === mod.recordId)),
                        )
                  }
                  className="rounded-full p-1 text-muted-foreground hover:text-[var(--fy-rose)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <SelectInput
              value={selectedModuleToLink}
              onChange={(e) => handleLinkModule(e.target.value)}
            >
              <option value="">+ Link Programme, PR Scenario, or Loan Plan...</option>
              {linkableModules.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </SelectInput>
          </div>
        </section>

        {/* Attachments */}
        {existingTask ? (
          <section className="border-t border-border pt-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                <Paperclip className="h-3.5 w-3.5" />
                Attachments ({existingTask.attachments.length})
              </h3>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="fy-chip fy-focus inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload File
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={handleFileAttach}
              />
            </div>
            {existingTask.attachments.length > 0 ? (
              <div className="space-y-2">
                {existingTask.attachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileText className="h-4 w-4 flex-none text-[var(--fy-700)]" />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{att.name}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {att.sizeLabel} · {att.uploadedBy} · {att.uploadedAt}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateTask(existingTask.id, {
                          attachments: existingTask.attachments.filter((a) => a.id !== att.id),
                        })
                      }
                      className="rounded-full p-1 text-muted-foreground hover:text-[var(--fy-rose)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No files attached yet.</p>
            )}
          </section>
        ) : null}

        {/* Comments */}
        {existingTask ? (
          <section className="border-t border-border pt-5">
            <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
              <MessageSquare className="h-3.5 w-3.5" />
              Comments ({existingTask.comments.length})
            </h3>
            <div className="space-y-3">
              {existingTask.comments.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No comments yet. Start a review thread below.
                </p>
              ) : (
                existingTask.comments.map((c) => (
                  <div
                    key={c.id}
                    className={cn(
                      "flex gap-3 rounded-2xl border p-3",
                      c.isRevisionRequest
                        ? "border-[var(--fy-amber)]/40 bg-[var(--fy-amber-bg)]/50"
                        : "border-border bg-muted/40",
                    )}
                  >
                    <Avatar name={c.authorName} tint={c.authorTint} size={32} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold">{c.authorName}</span>
                        <span className="text-[11px] text-muted-foreground">{c.createdAt}</span>
                      </div>
                      <p className="mt-1 text-sm text-foreground">{c.text}</p>
                    </div>
                  </div>
                ))
              )}

              <div className="flex gap-2 pt-1">
                <TextInput
                  value={newComment}
                  placeholder="Write a comment... (Enter to post)"
                  onChange={(e) => setNewComment(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newComment.trim()) {
                      e.preventDefault();
                      addTaskComment(existingTask.id, newComment);
                      setNewComment("");
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newComment.trim()) {
                      addTaskComment(existingTask.id, newComment);
                      setNewComment("");
                    }
                  }}
                  aria-label="Post comment"
                  className="fy-primary fy-focus grid h-11 w-11 flex-none place-items-center rounded-xl"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>
          </section>
        ) : null}

        {/* Activity Log */}
        {existingTask ? (
          <section className="border-t border-border pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                <Clock className="h-3.5 w-3.5" />
                Activity Log ({filteredActivities.length})
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setActivitySort((s) => (s === "Newest" ? "Oldest" : "Newest"))
                  }
                  className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
                >
                  Sort: {activitySort}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActivityDensity((d) => (d === "Detailed" ? "Compact" : "Detailed"))
                  }
                  className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
                >
                  {activityDensity}
                </button>
              </div>
            </div>

            <div className="mb-3 flex flex-wrap gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={activitySearch}
                  onChange={(e) => setActivitySearch(e.target.value)}
                  placeholder="Filter activity..."
                  className="h-9 w-full rounded-xl border border-border bg-muted pl-8 pr-3 text-xs outline-none focus-visible:border-[var(--fy-600)]"
                />
              </div>
              <SelectInput
                value={activityCategory}
                onChange={(e) => setActivityCategory(e.target.value)}
                className="h-9 w-36 text-xs"
              >
                <option value="all">All events</option>
                <option value="status">Status</option>
                <option value="comment">Comments</option>
                <option value="dependency">Dependencies</option>
                <option value="update">Updates</option>
              </SelectInput>
            </div>

            {filteredActivities.length === 0 ? (
              <p className="text-xs text-muted-foreground">No matching activity records.</p>
            ) : (
              <div className="space-y-2 border-l-2 border-border pl-3.5">
                {filteredActivities.map((act) => (
                  <div
                    key={act.id}
                    className={cn(
                      "rounded-xl",
                      activityDensity === "Detailed"
                        ? "border border-border bg-muted/40 p-2.5 text-xs"
                        : "py-0.5 text-xs",
                    )}
                  >
                    <p className="font-medium text-foreground">
                      <span className="font-semibold">{act.actorName}</span>{" "}
                      <span className="text-muted-foreground">{act.action}</span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--fy-faint)]">{act.timestamp}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : null}
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/40 px-5 py-3.5">
        <span className="text-xs text-muted-foreground">
          {isCreateMode ? "Ready to save into workspace" : "Changes auto-saved locally"}
        </span>
        <div className="flex items-center gap-2">
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="fy-ghost fy-focus h-10 rounded-full px-4 text-xs font-medium sm:text-sm"
            >
              {isCreateMode ? "Cancel" : "Close"}
            </button>
          ) : null}
          {isCreateMode ? (
            <MagneticButton onClick={handleSaveCreate} className="!h-10 !px-5 !text-sm">
              <CheckCircle2 className="h-4 w-4" />
              Save Task
            </MagneticButton>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete Task?"
        description={`Are you sure you want to delete "${title}"? Any dependency links referencing this task will also be cleaned up.`}
        confirmLabel="Delete Task"
        danger
        onConfirm={() => {
          setConfirmDeleteOpen(false);
          if (existingTask) {
            deleteTask(existingTask.id);
            onDeleted?.();
            onClose?.();
          }
        }}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );

  if (mode === "page") {
    return (
      <div className="overflow-hidden rounded-[22px] border border-border shadow-[var(--fy-shadow)]">
        {body}
      </div>
    );
  }

  return (
    <div
      style={{ width: isFullscreen ? "100%" : `${panelWidth}px` }}
      className={cn(
        "relative flex h-full max-w-full flex-none flex-col overflow-hidden rounded-[22px] border border-border bg-card shadow-[var(--fy-pop)] transition-[width] duration-150",
        isFullscreen && "fixed inset-3 z-[65] !w-auto",
      )}
    >
      {!isFullscreen ? (
        <div
          onMouseDown={startResizing}
          title="Drag to resize panel"
          className="absolute bottom-0 left-0 top-0 z-20 hidden w-2 cursor-ew-resize items-center justify-center hover:bg-[var(--fy-700)]/15 lg:flex"
        >
          <span className="h-8 w-1 rounded-full bg-border" />
        </div>
      ) : null}
      {body}
    </div>
  );
}
