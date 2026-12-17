"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Link2, Plus, Trash2, X } from "lucide-react";
import {
  Avatar,
  Card,
  CardTitle,
  ChipButton,
  E_OUT,
  FieldShell,
  MagneticButton,
  SelectInput,
  TextInput,
} from "@/components/shared/ui-kit";
import { cn } from "@/lib/utils";
import {
  computeTaskDependencyLevels,
  getEffectiveTaskStatus,
} from "@/services/tasks.service";
import { useCIPStore } from "@/store/cip-store";
import type { TaskStatus } from "@/types/cip";
import { TasksModuleHeader, TaskStatusBadge } from "./task-badges";

export function TaskDependenciesView() {
  const {
    tasks,
    teamMembers,
    createTask,
    updateTask,
    deleteTask,
    addTaskDependency,
    removeTaskDependency,
    notifyToast,
  } = useCIPStore();

  const [selectedId, setSelectedId] = useState<string | null>(tasks[0]?.id ?? null);
  const [pendingBlockerId, setPendingBlockerId] = useState("");
  const [addModalOpen, setAddModalOpen] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newAssigneeId, setNewAssigneeId] = useState("tm-self");
  const [newDeadline, setNewDeadline] = useState("");
  const [newDescription, setNewDescription] = useState("");

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [dimensions, setDimensions] = useState({ width: 860, height: 440 });

  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setDimensions({
          width: Math.max(760, entry.contentRect.width),
          height: Math.max(420, entry.contentRect.height),
        });
      }
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  const levelsMap = useMemo(() => computeTaskDependencyLevels(tasks), [tasks]);

  const effectiveSelectedId =
    selectedId && tasks.some((t) => t.id === selectedId) ? selectedId : (tasks[0]?.id ?? null);
  const selectedTask = tasks.find((t) => t.id === effectiveSelectedId) ?? null;

  const taskCoords = useMemo(() => {
    const coords: Record<string, { x: number; y: number }> = {};
    const cardW = 188;
    const cardH = 88;
    const colGap = (dimensions.width - cardW - 36) / 3;
    const xCols = [18, colGap + 18, colGap * 2 + 18, dimensions.width - cardW - 18];

    [1, 2, 3, 4].forEach((lvl) => {
      const colTasks = tasks.filter((t) => (levelsMap.get(t.id) ?? 1) === lvl);
      const spacingY = 108;
      const totalH = Math.max(0, (colTasks.length - 1) * spacingY);
      const startY = Math.max(16, (dimensions.height - totalH - cardH) / 2);

      colTasks.forEach((t, idx) => {
        coords[t.id] = {
          x: xCols[lvl - 1],
          y: startY + idx * spacingY,
        };
      });
    });

    return coords;
  }, [dimensions.height, dimensions.width, levelsMap, tasks]);

  const handleAddBlocker = (blockerId: string) => {
    if (!blockerId || !selectedTask) return;
    const res = addTaskDependency(blockerId, selectedTask.id);
    if (!res.ok && res.error) notifyToast(res.error, "error");
    setPendingBlockerId("");
  };

  const handleCreateNode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created = createTask({
      title: newTitle.trim(),
      description: newDescription.trim() || "Dependency workflow node",
      assigneeId: newAssigneeId,
      deadline: newDeadline,
      status: "Planning",
      priority: "Medium",
    });
    setSelectedId(created.id);
    setNewTitle("");
    setNewDescription("");
    setNewDeadline("");
    setAddModalOpen(false);
  };

  const cardWidth = 188;
  const cardHeight = 88;

  return (
    <div className="min-w-0 space-y-5">
      <TasksModuleHeader
        title="Task Dependencies"
        subtitle="Manage prerequisite order, unblock downstream milestones, and detect circular chains automatically."
        extraActions={
          <ChipButton icon={Plus} onClick={() => setAddModalOpen(true)}>
            Create Node
          </ChipButton>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Flow Diagram Canvas */}
        <Card className="overflow-hidden p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Dependency Flow Map</CardTitle>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--fy-700)]" /> Completed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--fy-blue)]" /> Active
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--fy-rose)]" /> Blocked
              </span>
            </div>
          </div>

          <div className="fy-scroll overflow-x-auto rounded-2xl border border-border bg-muted/50 p-4">
            <div className="min-w-[780px]">
              <div className="mb-3 grid grid-cols-4 border-b border-border pb-2 text-center text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                <span>Level 1 · Prerequisites</span>
                <span>Level 2 · Core Prep</span>
                <span>Level 3 · Submissions</span>
                <span>Level 4 · Final Sign-off</span>
              </div>

              <div ref={containerRef} className="relative h-[440px] w-full">
                <svg className="pointer-events-none absolute inset-0 h-full w-full">
                  {tasks.map((task) => {
                    const end = taskCoords[task.id];
                    if (!end) return null;
                    return task.dependsOnIds.map((blockerId) => {
                      const start = taskCoords[blockerId];
                      const blocker = tasks.find((b) => b.id === blockerId);
                      if (!start || !blocker) return null;
                      const x1 = start.x + cardWidth;
                      const y1 = start.y + cardHeight / 2;
                      const x2 = end.x;
                      const y2 = end.y + cardHeight / 2;
                      const dx = Math.abs(x2 - x1) * 0.5;
                      const path = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;

                      const effBlocker = getEffectiveTaskStatus(blocker, tasks);
                      const stroke =
                        effBlocker === "Completed"
                          ? "var(--fy-700)"
                          : effBlocker === "Blocked"
                            ? "var(--fy-rose)"
                            : "var(--fy-blue)";
                      const highlighted =
                        effectiveSelectedId === task.id || effectiveSelectedId === blockerId;

                      return (
                        <path
                          key={`${blockerId}-${task.id}`}
                          d={path}
                          fill="none"
                          stroke={stroke}
                          strokeWidth={highlighted ? 2.8 : 1.8}
                          strokeDasharray={effBlocker === "Blocked" ? "5,4" : undefined}
                          opacity={highlighted ? 1 : 0.42}
                        />
                      );
                    });
                  })}
                </svg>

                {tasks.map((task) => {
                  const pos = taskCoords[task.id];
                  if (!pos) return null;
                  const effStatus = getEffectiveTaskStatus(task, tasks);
                  const member = teamMembers.find((m) => m.id === task.assigneeId);
                  const isSelected = effectiveSelectedId === task.id;

                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => setSelectedId(task.id)}
                      style={{ left: pos.x, top: pos.y, width: cardWidth, height: cardHeight }}
                      className={cn(
                        "fy-focus absolute flex flex-col justify-between rounded-2xl border bg-card p-3 text-left shadow-sm transition-all",
                        isSelected
                          ? "border-[var(--fy-700)] ring-2 ring-[var(--fy-600)]/30"
                          : "border-border hover:border-[var(--fy-hatch)]",
                        effStatus === "Blocked" && "bg-[var(--fy-rose-bg)]/35",
                      )}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <TaskStatusBadge status={effStatus} />
                        {member ? (
                          <Avatar name={member.name} tint={member.tint} size={22} />
                        ) : null}
                      </div>
                      <p className="line-clamp-2 text-xs font-semibold leading-snug text-foreground">
                        {task.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>

        {/* Inspector Panel */}
        <Card className="flex flex-col justify-between gap-4 p-5">
          {selectedTask ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                    Selected Node · Level {levelsMap.get(selectedTask.id) ?? 1}
                  </p>
                  <h2 className="mt-1 text-base font-semibold leading-snug">
                    {selectedTask.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => deleteTask(selectedTask.id)}
                  aria-label="Delete task node"
                  className="rounded-full p-1.5 text-[var(--fy-rose)] hover:bg-[var(--fy-rose-bg)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <p className="text-xs text-muted-foreground">{selectedTask.description}</p>

              <FieldShell label="Node Status">
                <SelectInput
                  value={selectedTask.status}
                  onChange={(e) =>
                    updateTask(
                      selectedTask.id,
                      { status: e.target.value as TaskStatus },
                      `updated status to ${e.target.value}`,
                    )
                  }
                >
                  <option value="Planning">Planning</option>
                  <option value="Active">Active</option>
                  <option value="In Review">In Review</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Completed">Completed</option>
                </SelectInput>
              </FieldShell>

              <div className="border-t border-border pt-4">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                  <Link2 className="h-3.5 w-3.5" />
                  Blocked By ({selectedTask.dependsOnIds.length})
                </p>

                <div className="space-y-2">
                  {selectedTask.dependsOnIds.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No prerequisites linked.</p>
                  ) : (
                    selectedTask.dependsOnIds.map((depId) => {
                      const dep = tasks.find((t) => t.id === depId);
                      if (!dep) return null;
                      return (
                        <div
                          key={depId}
                          className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs"
                        >
                          <span className="min-w-0 flex-1 truncate font-medium">{dep.title}</span>
                          <TaskStatusBadge status={dep.status} />
                          <button
                            type="button"
                            onClick={() => removeTaskDependency(depId, selectedTask.id)}
                            aria-label={`Remove blocker ${dep.title}`}
                            className="rounded-full p-1 text-muted-foreground hover:text-[var(--fy-rose)]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}

                  <SelectInput
                    aria-label="Add prerequisite task"
                    value={pendingBlockerId}
                    onChange={(e) => handleAddBlocker(e.target.value)}
                  >
                    <option value="">+ Add prerequisite blocker...</option>
                    {tasks
                      .filter(
                        (t) =>
                          t.id !== selectedTask.id &&
                          !selectedTask.dependsOnIds.includes(t.id),
                      )
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title} ({t.status})
                        </option>
                      ))}
                  </SelectInput>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Select a task node on the graph.</p>
          )}
        </Card>
      </div>

      {/* Create Node Modal */}
      <AnimatePresence>
        {addModalOpen ? (
          <motion.div
            className="fixed inset-0 z-[72] grid place-items-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button
              type="button"
              aria-label="Close modal"
              className="absolute inset-0 bg-[rgb(13_24_17/0.45)] backdrop-blur-[3px]"
              onClick={() => setAddModalOpen(false)}
            />
            <motion.form
              onSubmit={handleCreateNode}
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22, ease: E_OUT }}
              className="relative z-10 w-full max-w-md space-y-4 rounded-[24px] bg-card p-6 shadow-[var(--fy-pop)]"
            >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="text-lg font-semibold">Create Dependency Node</h2>
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <FieldShell label="Task Title" required>
                <TextInput
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. GIC Confirmation Receipt"
                  required
                />
              </FieldShell>
              <FieldShell label="Assignee">
                <SelectInput
                  value={newAssigneeId}
                  onChange={(e) => setNewAssigneeId(e.target.value)}
                >
                  {teamMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>
              <FieldShell label="Deadline">
                <TextInput
                  type="date"
                  value={newDeadline}
                  onChange={(e) => setNewDeadline(e.target.value)}
                />
              </FieldShell>
              <FieldShell label="Description">
                <TextInput
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Milestone notes..."
                />
              </FieldShell>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="fy-ghost h-10 rounded-full px-4 text-xs font-medium"
                >
                  Cancel
                </button>
                <MagneticButton type="submit" className="!h-10 !px-5 !text-sm">
                  Create Node
                </MagneticButton>
              </div>
            </motion.form>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
