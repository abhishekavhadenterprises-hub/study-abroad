"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Search,
} from "lucide-react";
import {
  Avatar,
  Card,
  CardTitle,
  EmptyState,
  SelectInput,
  StatusBadge,
} from "@/components/shared/ui-kit";
import { useCIPStore } from "@/store/cip-store";
import { TaskPriorityBadge, TasksModuleHeader } from "./task-badges";

export function TaskApprovalsView() {
  const { tasks, teamMembers, approveTask, requestTaskRevision } = useCIPStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [revisionInputId, setRevisionInputId] = useState<string | null>(null);
  const [revisionNotes, setRevisionNotes] = useState<Record<string, string>>({});

  const pendingTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      const isPending = t.status === "In Review" || t.approvalStatus === "Pending Review";
      if (!isPending || t.status === "Completed") return false;
      if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
      if (q && !`${t.title} ${t.project}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [priorityFilter, searchQuery, tasks]);

  const reviewedTasks = useMemo(() => {
    return tasks.filter(
      (t) =>
        t.approvalStatus === "Approved" ||
        t.approvalStatus === "Revision Requested" ||
        t.status === "Completed",
    );
  }, [tasks]);

  const stats = useMemo(() => {
    const approvedCount = reviewedTasks.filter(
      (t) => t.approvalStatus === "Approved" || t.status === "Completed",
    ).length;
    const revisionCount = reviewedTasks.filter(
      (t) => t.approvalStatus === "Revision Requested",
    ).length;

    let totalHours = 0;
    let timedCount = 0;
    for (const t of reviewedTasks) {
      if (t.reviewStartedAt && t.reviewCompletedAt) {
        const diff =
          (new Date(t.reviewCompletedAt).getTime() - new Date(t.reviewStartedAt).getTime()) /
          (1000 * 60 * 60);
        if (!Number.isNaN(diff) && diff >= 0) {
          totalHours += diff;
          timedCount++;
        }
      }
    }
    const avgTime = timedCount > 0 ? `${(totalHours / timedCount).toFixed(1)} hrs` : "3.5 hrs";

    return {
      pending: pendingTasks.length,
      approved: approvedCount,
      revisions: revisionCount,
      avgTime,
    };
  }, [pendingTasks.length, reviewedTasks]);

  const getMember = (id: string) => teamMembers.find((m) => m.id === id);

  return (
    <div className="min-w-0 space-y-5">
      <TasksModuleHeader
        title="Task Approvals"
        subtitle="Counsellor and manager review queue for study abroad deliverables, CRS audits, and loan sanctions."
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Card lift>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
            Pending Review
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-[var(--fy-amber)]">
            {stats.pending}
          </p>
        </Card>
        <Card lift>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
            Approved
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-[var(--fy-text)]">
            {stats.approved}
          </p>
        </Card>
        <Card lift>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
            Revision Requested
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-[var(--fy-rose)]">
            {stats.revisions}
          </p>
        </Card>
        <Card lift>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
            Avg Review Time
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-[var(--fy-blue)]">
            {stats.avgTime}
          </p>
        </Card>
      </div>

      {/* Filter Bar */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search pending approvals..."
              className="h-10 w-full rounded-full border border-border bg-muted pl-9 pr-4 text-sm outline-none focus-visible:border-[var(--fy-600)]"
            />
          </div>
          <SelectInput
            aria-label="Filter approvals by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-10 w-44 text-xs"
          >
            <option value="all">All Priorities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </SelectInput>
        </div>
      </Card>

      {/* Pending Review Queue */}
      <Card className="overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <CardTitle>Tasks Pending Review ({pendingTasks.length})</CardTitle>
          <StatusBadge tone="warning">Counsellor Queue</StatusBadge>
        </div>

        {pendingTasks.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Check}
              title="All caught up!"
              description="There are no tasks currently waiting in the approval review queue."
            />
          </div>
        ) : (
          <div className="divide-y divide-border">
            {pendingTasks.map((task) => {
              const submitter = getMember(task.reporterId) ?? getMember(task.assigneeId);
              const isExpanded = expandedId === task.id;
              const showRevBox = revisionInputId === task.id;

              return (
                <div key={task.id} className="transition-colors hover:bg-muted/30">
                  <div
                    onClick={() => setExpandedId(isExpanded ? null : task.id)}
                    className="flex cursor-pointer flex-wrap items-center justify-between gap-4 px-5 py-4"
                  >
                    <div className="min-w-[240px] flex-1">
                      <p className="font-semibold text-foreground">{task.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-medium text-[var(--fy-text)]">{task.project}</span>
                        <span>·</span>
                        <span>Updated {task.updatedAt}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedId(isExpanded ? null : task.id);
                          }}
                          className="inline-flex items-center gap-1 font-semibold text-[var(--fy-text)] hover:underline"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronUp className="h-3.5 w-3.5" /> Collapse
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-3.5 w-3.5" /> Expand details
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {submitter ? (
                        <div className="flex items-center gap-2">
                          <Avatar name={submitter.name} tint={submitter.tint} size={28} />
                          <span className="text-xs font-medium">{submitter.name}</span>
                        </div>
                      ) : null}
                      <TaskPriorityBadge priority={task.priority} />
                      <StatusBadge tone="warning">Pending Review</StatusBadge>
                    </div>

                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          approveTask(task.id);
                          if (expandedId === task.id) setExpandedId(null);
                        }}
                        className="fy-primary fy-focus inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRevisionInputId(task.id);
                          setExpandedId(task.id);
                        }}
                        className="fy-chip fy-focus inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[var(--fy-amber)]"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Revision
                      </button>
                    </div>
                  </div>

                  {isExpanded ? (
                    <div className="border-t border-border bg-muted/40 px-5 py-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                        Submission Description
                      </p>
                      <p className="mt-1.5 rounded-2xl border border-border bg-card p-3.5 text-sm text-foreground">
                        {task.description}
                      </p>

                      {showRevBox ? (
                        <div className="mt-4 rounded-2xl border border-[var(--fy-amber)]/40 bg-[var(--fy-amber-bg)]/50 p-4">
                          <label className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fy-amber)]">
                            <AlertCircle className="h-4 w-4" />
                            Revision Requirements Notes
                          </label>
                          <textarea
                            rows={3}
                            value={revisionNotes[task.id] ?? ""}
                            onChange={(e) =>
                              setRevisionNotes((prev) => ({
                                ...prev,
                                [task.id]: e.target.value,
                              }))
                            }
                            placeholder="Explain clearly what needs updating before approval..."
                            className="mt-2 w-full rounded-xl border border-border bg-card p-3 text-sm outline-none focus-visible:border-[var(--fy-600)]"
                          />
                          <div className="mt-3 flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setRevisionInputId(null)}
                              className="fy-ghost h-9 rounded-full px-4 text-xs font-medium"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                requestTaskRevision(task.id, revisionNotes[task.id] ?? "");
                                setRevisionInputId(null);
                                setExpandedId(null);
                              }}
                              className="h-9 rounded-full bg-[var(--fy-amber)] px-4 text-xs font-semibold text-white"
                            >
                              Submit Request
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Recently Reviewed History */}
      <Card className="overflow-hidden p-0">
        <div className="border-b border-border px-5 py-4">
          <CardTitle>Recently Reviewed ({reviewedTasks.length})</CardTitle>
        </div>
        <div className="fy-scroll overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                <th className="px-5 py-3">Task</th>
                <th className="px-3 py-3">Project</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Review Notes</th>
                <th className="px-5 py-3 text-right">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {reviewedTasks.map((t) => {
                const isRevision = t.approvalStatus === "Revision Requested";
                return (
                  <tr key={t.id} className="hover:bg-muted/35">
                    <td className="px-5 py-3 font-semibold">{t.title}</td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">{t.project}</td>
                    <td className="px-3 py-3">
                      <StatusBadge tone={isRevision ? "danger" : "success"}>
                        {isRevision ? "Revision Requested" : "Approved"}
                      </StatusBadge>
                    </td>
                    <td className="max-w-xs truncate px-3 py-3 text-xs text-muted-foreground">
                      {t.revisionNotes || "Verified and signed off"}
                    </td>
                    <td className="px-5 py-3 text-right text-xs text-muted-foreground">
                      {t.updatedAt}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
