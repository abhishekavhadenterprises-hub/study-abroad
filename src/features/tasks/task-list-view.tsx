"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns,
  Filter,
  List,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import {
  Card,
  ChipButton,
  ConfirmDialog,
  EmptyState,
  PaginationBar,
  SegmentedPills,
  SelectInput,
} from "@/components/shared/ui-kit";
import { TASK_PROJECTS } from "@/mock-data/oms-modules";
import { cn } from "@/lib/utils";
import {
  getDueBucket,
  getEffectiveTaskStatus,
  PRIORITY_WEIGHT,
} from "@/services/tasks.service";
import { useCIPStore } from "@/store/cip-store";
import type { OmsTask, TaskStatus, TaskViewMode } from "@/types/cip";
import {
  TaskAssigneeStack,
  TaskPriorityBadge,
  TaskProgressBar,
  TasksModuleHeader,
  TaskStatusBadge,
} from "./task-badges";
import { TaskDetailPanel } from "./task-detail-panel";
import {
  TaskExportModal,
  TaskViewsModal,
  type TaskPresetFilter,
} from "./task-modals";

const PAGE_SIZE = 8;

const KANBAN_STATUSES: TaskStatus[] = [
  "Planning",
  "Active",
  "In Review",
  "On Hold",
  "Completed",
];

function getWeekDays(weekOffset: number): { key: string; dayName: string; dateNum: string; isToday: boolean }[] {
  const base = new Date();
  const day = base.getDay();
  const diffToMon = (day === 0 ? -6 : 1) - day;
  const monday = new Date(base);
  monday.setDate(base.getDate() + diffToMon + weekOffset * 7);
  const todayKey = new Date().toISOString().slice(0, 10);

  return Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    return {
      key,
      dayName: d.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase(),
      dateNum: String(d.getDate()),
      isToday: key === todayKey,
    };
  });
}

export function TaskListView() {
  const {
    tasks,
    teamMembers,
    taskViewMode,
    setTaskViewMode,
    taskVisibleColumns,
    setTaskVisibleColumns,
    createTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    toggleSubtaskComplete,
    notifyToast,
  } = useCIPStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [showCompleted, setShowCompleted] = useState(true);
  const [groupBy, setGroupBy] = useState<"section" | "dueDate" | "priority">("section");
  const [sortBy, setSortBy] = useState<"none" | "dueDate" | "priority">("none");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [columnsOpen, setColumnsOpen] = useState(false);

  const [expandedSubtasks, setExpandedSubtasks] = useState<Record<string, boolean>>({});
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const [inlineAddSection, setInlineAddSection] = useState<string | null>(null);
  const [inlineAddTitle, setInlineAddTitle] = useState("");

  const [page, setPage] = useState(1);
  const [panelMode, setPanelMode] = useState<null | { type: "create" } | { type: "detail"; taskId: string }>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [viewsOpen, setViewsOpen] = useState(false);

  const [confirmCompleteId, setConfirmCompleteId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Calendar view state
  const [weekOffset, setWeekOffset] = useState(0);
  const [editingCalKey, setEditingCalKey] = useState<string | null>(null);
  const [calInput, setCalInput] = useState("");

  // Kanban drag state
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = tasks.filter((t) => {
      if (!showCompleted && t.status === "Completed") return false;
      if (assigneeFilter !== "all" && t.assigneeId !== assigneeFilter) return false;
      if (projectFilter !== "all" && t.project !== projectFilter) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (priorityFilter === "HIGH_PLUS") {
        if (t.priority !== "Critical" && t.priority !== "High") return false;
      } else if (priorityFilter !== "all" && t.priority !== priorityFilter) {
        return false;
      }
      if (q && !`${t.title} ${t.subtitle} ${t.project}`.toLowerCase().includes(q)) return false;
      return true;
    });

    if (sortBy === "dueDate") {
      return [...list].sort((a, b) => {
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return a.deadline.localeCompare(b.deadline);
      });
    }
    if (sortBy === "priority") {
      return [...list].sort((a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority]);
    }
    return list;
  }, [
    assigneeFilter,
    priorityFilter,
    projectFilter,
    searchQuery,
    showCompleted,
    sortBy,
    statusFilter,
    tasks,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedTasks = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredTasks.slice(start, start + PAGE_SIZE);
  }, [filteredTasks, safePage]);

  const groupedTasks = useMemo(() => {
    const groups: Record<string, OmsTask[]> = {};
    if (groupBy === "dueDate") {
      groups["Overdue"] = [];
      groups["Today"] = [];
      groups["Upcoming"] = [];
      groups["No Due Date"] = [];
      for (const t of pagedTasks) {
        groups[getDueBucket(t.deadline)].push(t);
      }
    } else if (groupBy === "priority") {
      groups["Critical"] = [];
      groups["High"] = [];
      groups["Medium"] = [];
      groups["Low"] = [];
      for (const t of pagedTasks) {
        groups[t.priority].push(t);
      }
    } else {
      for (const t of pagedTasks) {
        const sec = t.section || "Recently assigned";
        if (!groups[sec]) groups[sec] = [];
        groups[sec].push(t);
      }
    }

    const nonEmpty: Record<string, OmsTask[]> = {};
    for (const [k, list] of Object.entries(groups)) {
      if (list.length > 0) nonEmpty[k] = list;
    }
    return nonEmpty;
  }, [groupBy, pagedTasks]);

  const handleResetFilters = () => {
    setSearchQuery("");
    setAssigneeFilter("all");
    setProjectFilter("all");
    setStatusFilter("all");
    setPriorityFilter("all");
    setShowCompleted(true);
    setGroupBy("section");
    setSortBy("none");
    setPage(1);
    notifyToast("Task filters reset", "info");
  };

  const applyPreset = (preset: TaskPresetFilter) => {
    setAssigneeFilter(preset.assigneeId ?? "all");
    setStatusFilter(preset.status ?? "all");
    setPriorityFilter(preset.priority ?? "all");
    setShowCompleted(preset.showCompleted ?? true);
    setPage(1);
  };

  const handleInlineAddSubmit = (section: string) => {
    if (inlineAddTitle.trim()) {
      createTask({ title: inlineAddTitle.trim(), section });
      setInlineAddTitle("");
    }
    setInlineAddSection(null);
  };

  const weekDays = useMemo(() => getWeekDays(weekOffset), [weekOffset]);
  const weekMonthLabel = useMemo(() => {
    const first = new Date(weekDays[0].key + "T00:00:00");
    return first.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }, [weekDays]);

  const confirmCompleteTask = tasks.find((t) => t.id === confirmCompleteId);
  const confirmDeleteTask = tasks.find((t) => t.id === confirmDeleteId);

  return (
    <div className="min-w-0">
      <TasksModuleHeader
        title="Global Tasks"
        subtitle="Centralised execution tracker for admissions milestones, PR audits, loan readiness, and counsellor follow-ups."
        onCreateTask={() => setPanelMode({ type: "create" })}
        onOpenExport={() => setExportOpen(true)}
        onOpenViews={() => setViewsOpen(true)}
      />

      <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-start">
        {/* Main Task Workspace */}
        <div className="min-w-0 flex-1 space-y-4">
          {/* Toolbar */}
          <Card className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
                <div className="relative min-w-[210px] flex-1 sm:max-w-xs">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search tasks, projects..."
                    className="h-10 w-full rounded-full border border-border bg-muted pl-9 pr-4 text-sm outline-none focus-visible:border-[var(--fy-600)]"
                  />
                </div>

                <SegmentedPills<TaskViewMode>
                  id="task-view-mode"
                  label="Task layout view"
                  value={taskViewMode}
                  onChange={setTaskViewMode}
                  options={[
                    { id: "list", label: "List" },
                    { id: "kanban", label: "Board" },
                    { id: "calendar", label: "Calendar" },
                    { id: "grid", label: "Grid" },
                  ]}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <ChipButton
                  icon={Filter}
                  onClick={() => setFiltersOpen((o) => !o)}
                  className={cn(filtersOpen && "bg-[var(--fy-soft)] text-[var(--fy-text)]")}
                >
                  Filters
                </ChipButton>

                {taskViewMode === "list" ? (
                  <div className="relative">
                    <ChipButton
                      icon={Columns}
                      onClick={() => setColumnsOpen((o) => !o)}
                      className={cn(columnsOpen && "bg-[var(--fy-soft)] text-[var(--fy-text)]")}
                    >
                      Columns
                    </ChipButton>
                    {columnsOpen ? (
                      <div className="absolute right-0 top-full z-30 mt-2 w-52 rounded-2xl border border-border bg-card p-3 shadow-[var(--fy-pop)]">
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                          Visible Columns
                        </p>
                        <div className="grid gap-1.5">
                          {(Object.entries(taskVisibleColumns) as [keyof typeof taskVisibleColumns, boolean][]).map(
                            ([key, visible]) => (
                              <label
                                key={key}
                                className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2 py-1.5 text-xs font-medium hover:bg-muted"
                              >
                                <input
                                  type="checkbox"
                                  checked={visible}
                                  onChange={() =>
                                    setTaskVisibleColumns({
                                      ...taskVisibleColumns,
                                      [key]: !visible,
                                    })
                                  }
                                  className="h-3.5 w-3.5 accent-[var(--fy-700)]"
                                />
                                <span className="capitalize">
                                  {key.replace(/([A-Z])/g, " $1")}
                                </span>
                              </label>
                            ),
                          )}
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>

            {/* Collapsible Filter Controls */}
            {filtersOpen ? (
              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
                <SelectInput
                  aria-label="Filter by Assignee"
                  value={assigneeFilter}
                  onChange={(e) => {
                    setAssigneeFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 text-xs"
                >
                  <option value="all">All Assignees</option>
                  {teamMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </SelectInput>

                <SelectInput
                  aria-label="Filter by Project"
                  value={projectFilter}
                  onChange={(e) => {
                    setProjectFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 text-xs"
                >
                  <option value="all">All Projects</option>
                  {TASK_PROJECTS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </SelectInput>

                <SelectInput
                  aria-label="Filter by Status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 text-xs"
                >
                  <option value="all">All Statuses</option>
                  {KANBAN_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </SelectInput>

                <SelectInput
                  aria-label="Filter by Priority"
                  value={priorityFilter}
                  onChange={(e) => {
                    setPriorityFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 text-xs"
                >
                  <option value="all">All Priorities</option>
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </SelectInput>

                <SelectInput
                  aria-label="Group tasks by"
                  value={groupBy}
                  onChange={(e) => setGroupBy(e.target.value as "section" | "dueDate" | "priority")}
                  className="h-9 text-xs"
                >
                  <option value="section">Group: Section</option>
                  <option value="dueDate">Group: Due Date</option>
                  <option value="priority">Group: Priority</option>
                </SelectInput>

                <SelectInput
                  aria-label="Sort tasks by"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as "none" | "dueDate" | "priority")}
                  className="h-9 text-xs"
                >
                  <option value="none">Sort: Default</option>
                  <option value="dueDate">Sort: Deadline</option>
                  <option value="priority">Sort: Priority</option>
                </SelectInput>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCompleted((s) => !s)}
                    className={cn(
                      "fy-focus h-9 flex-1 rounded-xl border border-border px-2.5 text-xs font-medium",
                      !showCompleted ? "bg-[var(--fy-soft)] text-[var(--fy-text)]" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {showCompleted ? "Showing All" : "Open Only"}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    title="Reset filters"
                    className="fy-focus grid h-9 w-9 flex-none place-items-center rounded-xl bg-muted text-muted-foreground hover:text-foreground"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : null}
          </Card>

          {/* VIEW 1: LIST VIEW */}
          {taskViewMode === "list" ? (
            filteredTasks.length === 0 ? (
              <EmptyState
                icon={List}
                title="No matching tasks"
                description="Adjust your search or filters, or create a new task to get started."
                action={
                  <ChipButton icon={RotateCcw} onClick={handleResetFilters}>
                    Reset Filters
                  </ChipButton>
                }
              />
            ) : (
              <>
                <Card className="overflow-hidden p-0">
                  <div className="fy-scroll overflow-x-auto">
                    <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/60 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                          <th className="py-3.5 pl-5 pr-3">Task</th>
                          {taskVisibleColumns.assignee ? <th className="px-3 py-3.5">Assignee</th> : null}
                          {taskVisibleColumns.project ? <th className="px-3 py-3.5">Project</th> : null}
                          {taskVisibleColumns.status ? <th className="px-3 py-3.5">Status</th> : null}
                          {taskVisibleColumns.priority ? <th className="px-3 py-3.5">Priority</th> : null}
                          {taskVisibleColumns.startDate ? <th className="px-3 py-3.5">Start</th> : null}
                          {taskVisibleColumns.deadline ? <th className="px-3 py-3.5">Deadline</th> : null}
                          {taskVisibleColumns.progress ? <th className="px-3 py-3.5 w-36">Progress</th> : null}
                          <th className="py-3.5 pl-2 pr-5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(groupedTasks).map(([sectionName, sectionTasks]) => {
                          const secCollapsed = Boolean(collapsedSections[sectionName]);
                          return (
                            <SectionGroupRows
                              key={sectionName}
                              sectionName={sectionName}
                              tasks={sectionTasks}
                              allTasks={tasks}
                              teamMembers={teamMembers}
                              visibleColumns={taskVisibleColumns}
                              collapsed={secCollapsed}
                              onToggleCollapse={() =>
                                setCollapsedSections((prev) => ({
                                  ...prev,
                                  [sectionName]: !secCollapsed,
                                }))
                              }
                              expandedSubtasks={expandedSubtasks}
                              onToggleSubtasks={(id) =>
                                setExpandedSubtasks((prev) => ({ ...prev, [id]: !prev[id] }))
                              }
                              onToggleSubtaskComplete={toggleSubtaskComplete}
                              onOpenTask={(id) => setPanelMode({ type: "detail", taskId: id })}
                              onRequestComplete={(t) => {
                                if (t.status === "Completed") {
                                  toggleTaskComplete(t.id);
                                } else {
                                  setConfirmCompleteId(t.id);
                                }
                              }}
                              onRequestDelete={(id) => setConfirmDeleteId(id)}
                              canInlineAdd={groupBy === "section"}
                              inlineEditing={inlineAddSection === sectionName}
                              inlineValue={inlineAddTitle}
                              onStartInlineAdd={() => {
                                setInlineAddSection(sectionName);
                                setInlineAddTitle("");
                              }}
                              onChangeInlineValue={setInlineAddTitle}
                              onSubmitInlineAdd={() => handleInlineAddSubmit(sectionName)}
                              onCancelInlineAdd={() => setInlineAddSection(null)}
                            />
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Card>
                <PaginationBar
                  page={safePage}
                  totalPages={totalPages}
                  totalItems={filteredTasks.length}
                  onPageChange={setPage}
                />
              </>
            )
          ) : null}

          {/* VIEW 2: KANBAN BOARD */}
          {taskViewMode === "kanban" ? (
            <div className="fy-scroll flex gap-3.5 overflow-x-auto pb-2">
              {KANBAN_STATUSES.map((colStatus) => {
                const colTasks = filteredTasks.filter((t) => t.status === colStatus);
                return (
                  <div
                    key={colStatus}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragTaskId) {
                        updateTask(
                          dragTaskId,
                          { status: colStatus },
                          `moved task to ${colStatus}`,
                        );
                        setDragTaskId(null);
                      }
                    }}
                    className="flex min-h-[420px] w-[280px] flex-none flex-col rounded-[20px] border border-border bg-card/70 p-3.5"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <TaskStatusBadge status={colStatus} />
                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                        {colTasks.length}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col gap-2.5">
                      {colTasks.map((t) => (
                        <div
                          key={t.id}
                          draggable
                          onDragStart={() => setDragTaskId(t.id)}
                          onClick={() => setPanelMode({ type: "detail", taskId: t.id })}
                          className="cursor-pointer rounded-2xl border border-border bg-card p-3.5 shadow-sm transition-all hover:border-[var(--fy-600)]"
                        >
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <span className="truncate text-[11px] font-semibold text-[var(--fy-text)]">
                              {t.project}
                            </span>
                            <TaskPriorityBadge priority={t.priority} />
                          </div>
                          <p className="text-sm font-semibold leading-snug">{t.title}</p>
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            {t.subtitle}
                          </p>
                          <div className="mt-3">
                            <TaskProgressBar
                              percentage={t.progress}
                              completed={t.status === "Completed"}
                            />
                          </div>
                          <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
                            <TaskAssigneeStack
                              assigneeId={t.assigneeId}
                              watcherIds={t.watcherIds}
                              members={teamMembers}
                            />
                            <span className="text-[11px] text-muted-foreground">
                              {t.deadline || "No date"}
                            </span>
                          </div>
                        </div>
                      ))}
                      {colTasks.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
                          Drop task here
                        </p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}

          {/* VIEW 3: WEEKLY CALENDAR */}
          {taskViewMode === "calendar" ? (
            <Card className="overflow-hidden p-0">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setWeekOffset((w) => w - 1)}
                    aria-label="Previous week"
                    className="fy-focus grid h-9 w-9 place-items-center rounded-full bg-muted hover:bg-[var(--fy-soft)]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setWeekOffset(0)}
                    className="fy-chip fy-focus h-9 rounded-full px-3.5 text-xs font-medium"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setWeekOffset((w) => w + 1)}
                    aria-label="Next week"
                    className="fy-focus grid h-9 w-9 place-items-center rounded-full bg-muted hover:bg-[var(--fy-soft)]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <h2 className="ml-2 text-base font-semibold">{weekMonthLabel}</h2>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Calendar className="h-4 w-4 text-[var(--fy-700)]" />
                  Click any day slot to quick-add a task
                </span>
              </div>

              <div className="fy-scroll grid min-w-[780px] grid-cols-7 overflow-x-auto divide-x divide-border">
                {weekDays.map((day) => {
                  const dayTasks = filteredTasks.filter(
                    (t) => t.deadline === day.key || t.calendarDayKey === day.key,
                  );
                  const isEditing = editingCalKey === day.key;
                  return (
                    <div key={day.key} className="flex min-h-[340px] flex-col">
                      <div className="border-b border-border bg-muted/40 px-3 py-2.5">
                        <p className="text-[10.5px] font-semibold tracking-[0.06em] text-[var(--fy-faint)]">
                          {day.dayName}
                        </p>
                        <span
                          className={cn(
                            "mt-1 inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold",
                            day.isToday ? "fy-primary text-white" : "text-foreground",
                          )}
                        >
                          {day.dateNum}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col gap-2 p-2.5">
                        {dayTasks.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setPanelMode({ type: "detail", taskId: t.id })}
                            className="rounded-xl border border-border bg-muted/50 p-2.5 text-left transition-colors hover:border-[var(--fy-600)] hover:bg-[var(--fy-soft)]"
                          >
                            <p className="line-clamp-2 text-xs font-semibold">{t.title}</p>
                            <p className="mt-1 text-[10.5px] text-muted-foreground">{t.priority}</p>
                          </button>
                        ))}
                        {isEditing ? (
                          <input
                            autoFocus
                            value={calInput}
                            onChange={(e) => setCalInput(e.target.value)}
                            placeholder="Task title..."
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && calInput.trim()) {
                                createTask({
                                  title: calInput.trim(),
                                  deadline: day.key,
                                  calendarDayKey: day.key,
                                });
                                setCalInput("");
                                setEditingCalKey(null);
                              } else if (e.key === "Escape") {
                                setEditingCalKey(null);
                              }
                            }}
                            onBlur={() => setEditingCalKey(null)}
                            className="rounded-xl border border-[var(--fy-600)] bg-card px-2.5 py-2 text-xs outline-none"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCalKey(day.key);
                              setCalInput("");
                            }}
                            className="mt-auto flex items-center justify-center gap-1 rounded-xl border border-dashed border-border py-2.5 text-[11px] font-medium text-muted-foreground hover:border-[var(--fy-600)] hover:text-foreground"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add task
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ) : null}

          {/* VIEW 4: GALLERY GRID */}
          {taskViewMode === "grid" ? (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
              {filteredTasks.map((t) => {
                const eff = getEffectiveTaskStatus(t, tasks);
                return (
                  <Card
                    key={t.id}
                    lift
                    className="flex cursor-pointer flex-col justify-between gap-3"
                  >
                    <div onClick={() => setPanelMode({ type: "detail", taskId: t.id })}>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="rounded-md bg-[var(--fy-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--fy-text)]">
                          {t.project}
                        </span>
                        <TaskPriorityBadge priority={t.priority} />
                      </div>
                      <h3 className="text-base font-semibold leading-snug">{t.title}</h3>
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {t.subtitle}
                      </p>
                    </div>
                    <div className="space-y-3 border-t border-border pt-3">
                      <TaskProgressBar
                        percentage={t.progress}
                        completed={t.status === "Completed"}
                      />
                      <div className="flex items-center justify-between gap-2">
                        <TaskAssigneeStack
                          assigneeId={t.assigneeId}
                          watcherIds={t.watcherIds}
                          members={teamMembers}
                        />
                        <TaskStatusBadge status={eff} />
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : null}
        </div>

        {/* Inline Resizable Right-Side Task Panel */}
        {panelMode ? (
          <div className="h-[78dvh] w-full lg:sticky lg:top-4 lg:w-auto">
            <TaskDetailPanel
              key={panelMode.type === "create" ? "create" : panelMode.taskId}
              taskId={panelMode.type === "create" ? null : panelMode.taskId}
              mode="panel"
              onClose={() => setPanelMode(null)}
              onCreated={(created) => setPanelMode({ type: "detail", taskId: created.id })}
              onDeleted={() => setPanelMode(null)}
            />
          </div>
        ) : null}
      </div>

      {/* Modals */}
      <TaskExportModal open={exportOpen} onClose={() => setExportOpen(false)} />
      <TaskViewsModal
        open={viewsOpen}
        onClose={() => setViewsOpen(false)}
        currentView={taskViewMode}
        onSelectView={setTaskViewMode}
        onApplyPreset={applyPreset}
      />

      <ConfirmDialog
        open={Boolean(confirmCompleteId)}
        title="Mark Task Complete?"
        description={`Mark "${confirmCompleteTask?.title ?? ""}" as Completed (100%)?`}
        confirmLabel="Complete Task"
        onConfirm={() => {
          if (confirmCompleteId) toggleTaskComplete(confirmCompleteId);
          setConfirmCompleteId(null);
        }}
        onCancel={() => setConfirmCompleteId(null)}
      />

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        title="Delete Task?"
        description={`Delete "${confirmDeleteTask?.title ?? ""}"? This cannot be undone.`}
        confirmLabel="Delete Task"
        danger
        onConfirm={() => {
          if (confirmDeleteId) {
            deleteTask(confirmDeleteId);
            if (panelMode?.type === "detail" && panelMode.taskId === confirmDeleteId) {
              setPanelMode(null);
            }
          }
          setConfirmDeleteId(null);
        }}
        onCancel={() => setConfirmDeleteId(null)}
      />
    </div>
  );
}

function SectionGroupRows({
  sectionName,
  tasks,
  allTasks,
  teamMembers,
  visibleColumns,
  collapsed,
  onToggleCollapse,
  expandedSubtasks,
  onToggleSubtasks,
  onToggleSubtaskComplete,
  onOpenTask,
  onRequestComplete,
  onRequestDelete,
  canInlineAdd,
  inlineEditing,
  inlineValue,
  onStartInlineAdd,
  onChangeInlineValue,
  onSubmitInlineAdd,
  onCancelInlineAdd,
}: {
  sectionName: string;
  tasks: OmsTask[];
  allTasks: OmsTask[];
  teamMembers: ReturnType<typeof useCIPStore>["teamMembers"];
  visibleColumns: ReturnType<typeof useCIPStore>["taskVisibleColumns"];
  collapsed: boolean;
  onToggleCollapse: () => void;
  expandedSubtasks: Record<string, boolean>;
  onToggleSubtasks: (id: string) => void;
  onToggleSubtaskComplete: (taskId: string, subId: string) => void;
  onOpenTask: (id: string) => void;
  onRequestComplete: (task: OmsTask) => void;
  onRequestDelete: (id: string) => void;
  canInlineAdd: boolean;
  inlineEditing: boolean;
  inlineValue: string;
  onStartInlineAdd: () => void;
  onChangeInlineValue: (v: string) => void;
  onSubmitInlineAdd: () => void;
  onCancelInlineAdd: () => void;
}) {
  const colSpan =
    2 +
    (visibleColumns.assignee ? 1 : 0) +
    (visibleColumns.project ? 1 : 0) +
    (visibleColumns.status ? 1 : 0) +
    (visibleColumns.priority ? 1 : 0) +
    (visibleColumns.startDate ? 1 : 0) +
    (visibleColumns.deadline ? 1 : 0) +
    (visibleColumns.progress ? 1 : 0);

  return (
    <>
      <tr className="border-b border-border bg-muted/35">
        <td colSpan={colSpan} className="px-5 py-2.5">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="flex items-center gap-2 text-xs font-semibold text-foreground"
          >
            <ChevronDown
              className={cn("h-4 w-4 transition-transform", collapsed && "-rotate-90")}
            />
            <span>{sectionName}</span>
            <span className="rounded-full bg-card px-2 py-0.5 text-[11px] text-muted-foreground">
              {tasks.length}
            </span>
          </button>
        </td>
      </tr>

      {!collapsed
        ? tasks.map((task) => {
            const done = task.status === "Completed";
            const effStatus = getEffectiveTaskStatus(task, allTasks);
            const hasSubs = task.subtasks.length > 0;
            const subsExpanded = Boolean(expandedSubtasks[task.id]);
            const subsDone = task.subtasks.filter((s) => s.completed).length;

            return (
              <TaskRowFragment
                key={task.id}
                task={task}
                done={done}
                effStatus={effStatus}
                hasSubs={hasSubs}
                subsExpanded={subsExpanded}
                subsDone={subsDone}
                colSpan={colSpan}
                teamMembers={teamMembers}
                visibleColumns={visibleColumns}
                onToggleSubtasks={() => onToggleSubtasks(task.id)}
                onToggleSubtaskComplete={onToggleSubtaskComplete}
                onOpenTask={() => onOpenTask(task.id)}
                onRequestComplete={() => onRequestComplete(task)}
                onRequestDelete={() => onRequestDelete(task.id)}
              />
            );
          })
        : null}

      {!collapsed && canInlineAdd ? (
        <tr className="border-b border-border/70">
          <td colSpan={colSpan} className="px-5 py-2.5">
            {inlineEditing ? (
              <div className="flex max-w-md items-center gap-2.5 pl-6">
                <input
                  autoFocus
                  value={inlineValue}
                  onChange={(e) => onChangeInlineValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") onSubmitInlineAdd();
                    if (e.key === "Escape") onCancelInlineAdd();
                  }}
                  onBlur={onSubmitInlineAdd}
                  placeholder="Write a task title and press Enter..."
                  className="h-9 flex-1 rounded-xl border border-[var(--fy-600)] bg-muted px-3 text-sm outline-none"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={onStartInlineAdd}
                className="flex items-center gap-2 pl-6 text-xs font-medium text-muted-foreground hover:text-[var(--fy-text)]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add task...
              </button>
            )}
          </td>
        </tr>
      ) : null}
    </>
  );
}

function TaskRowFragment({
  task,
  done,
  effStatus,
  hasSubs,
  subsExpanded,
  subsDone,
  colSpan,
  teamMembers,
  visibleColumns,
  onToggleSubtasks,
  onToggleSubtaskComplete,
  onOpenTask,
  onRequestComplete,
  onRequestDelete,
}: {
  task: OmsTask;
  done: boolean;
  effStatus: ReturnType<typeof getEffectiveTaskStatus>;
  hasSubs: boolean;
  subsExpanded: boolean;
  subsDone: number;
  colSpan: number;
  teamMembers: ReturnType<typeof useCIPStore>["teamMembers"];
  visibleColumns: ReturnType<typeof useCIPStore>["taskVisibleColumns"];
  onToggleSubtasks: () => void;
  onToggleSubtaskComplete: (taskId: string, subId: string) => void;
  onOpenTask: () => void;
  onRequestComplete: () => void;
  onRequestDelete: () => void;
}) {
  return (
    <>
      <tr
        onClick={onOpenTask}
        className={cn(
          "group cursor-pointer border-b border-border/70 transition-colors hover:bg-muted/50",
          done && "opacity-70",
        )}
      >
        <td className="py-3.5 pl-5 pr-3">
          <div className="flex items-center gap-2.5">
            {hasSubs ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSubtasks();
                }}
                aria-label="Expand subtasks"
                className="grid h-6 w-6 flex-none place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <ChevronRight
                  className={cn("h-3.5 w-3.5 transition-transform", subsExpanded && "rotate-90")}
                />
              </button>
            ) : (
              <span className="w-6 flex-none" />
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRequestComplete();
              }}
              aria-label={done ? `Reopen ${task.title}` : `Complete ${task.title}`}
              className={cn(
                "grid h-5 w-5 flex-none place-items-center rounded-full border-2 transition-colors",
                done
                  ? "border-[var(--fy-700)] bg-[var(--fy-700)] text-white"
                  : "border-border hover:border-[var(--fy-700)]",
              )}
            >
              {done ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className={cn("truncate font-semibold", done && "line-through text-muted-foreground")}>
                  {task.title}
                </span>
                {hasSubs ? (
                  <span className="rounded-full bg-[var(--fy-soft)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--fy-text)]">
                    {subsDone}/{task.subtasks.length}
                  </span>
                ) : null}
              </div>
              <p className="truncate text-xs text-muted-foreground">{task.subtitle}</p>
            </div>
          </div>
        </td>

        {visibleColumns.assignee ? (
          <td className="px-3 py-3.5">
            <TaskAssigneeStack
              assigneeId={task.assigneeId}
              watcherIds={task.watcherIds}
              members={teamMembers}
            />
          </td>
        ) : null}
        {visibleColumns.project ? (
          <td className="px-3 py-3.5">
            <span className="inline-block rounded-md bg-[var(--fy-soft)] px-2.5 py-1 text-xs font-medium text-[var(--fy-text)]">
              {task.project}
            </span>
          </td>
        ) : null}
        {visibleColumns.status ? (
          <td className="px-3 py-3.5">
            <TaskStatusBadge status={effStatus} />
          </td>
        ) : null}
        {visibleColumns.priority ? (
          <td className="px-3 py-3.5">
            <TaskPriorityBadge priority={task.priority} />
          </td>
        ) : null}
        {visibleColumns.startDate ? (
          <td className="px-3 py-3.5 text-xs text-muted-foreground">{task.startDate || "--"}</td>
        ) : null}
        {visibleColumns.deadline ? (
          <td className="px-3 py-3.5 text-xs font-semibold">{task.deadline || "--"}</td>
        ) : null}
        {visibleColumns.progress ? (
          <td className="px-3 py-3.5">
            <TaskProgressBar percentage={task.progress} completed={done} />
          </td>
        ) : null}
        <td className="py-3.5 pl-2 pr-5 text-right">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRequestDelete();
            }}
            aria-label={`Delete ${task.title}`}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-[var(--fy-rose-bg)] hover:text-[var(--fy-rose)]"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </td>
      </tr>

      {hasSubs && subsExpanded ? (
        <tr className="border-b border-border/70 bg-muted/25">
          <td colSpan={colSpan} className="px-5 py-2.5 pl-16">
            <div className="space-y-1.5">
              {task.subtasks.map((sub) => (
                <div
                  key={sub.id}
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center justify-between gap-3 rounded-xl px-2.5 py-1.5 hover:bg-card"
                >
                  <button
                    type="button"
                    onClick={() => onToggleSubtaskComplete(task.id, sub.id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={cn(
                        "grid h-4 w-4 flex-none place-items-center rounded-full border",
                        sub.completed
                          ? "border-[var(--fy-700)] bg-[var(--fy-700)] text-white"
                          : "border-border",
                      )}
                    >
                      {sub.completed ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
                    </span>
                    <span
                      className={cn(
                        "truncate text-xs font-medium",
                        sub.completed && "line-through text-muted-foreground",
                      )}
                    >
                      {sub.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenTask}
                    className="text-[11px] font-semibold text-[var(--fy-text)] hover:underline"
                  >
                    Open →
                  </button>
                </div>
              ))}
            </div>
          </td>
        </tr>
      ) : null}
    </>
  );
}
