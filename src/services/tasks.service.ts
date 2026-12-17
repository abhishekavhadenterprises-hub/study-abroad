import type { OmsTask, TaskPriority, TaskStatus, TeamMember } from "@/types/cip";

export type EffectiveTaskStatus = TaskStatus | "Blocked";

/**
 * Checks whether adding `blockerId -> targetTaskId` would create a dependency cycle.
 */
export function wouldCreateDependencyCycle(
  tasks: OmsTask[],
  blockerId: string,
  targetTaskId: string,
): boolean {
  if (blockerId === targetTaskId) return true;
  const map = new Map(tasks.map((t) => [t.id, t]));
  const visited = new Set<string>();
  const stack = [blockerId];

  while (stack.length > 0) {
    const currentId = stack.pop()!;
    if (currentId === targetTaskId) return true;
    if (visited.has(currentId)) continue;
    visited.add(currentId);
    const node = map.get(currentId);
    if (node) {
      for (const pred of node.dependsOnIds) {
        stack.push(pred);
      }
    }
  }
  return false;
}

/**
 * Computes topological levels (1..4) for the dependency flow diagram.
 */
export function computeTaskDependencyLevels(tasks: OmsTask[]): Map<string, number> {
  const levels = new Map<string, number>();
  tasks.forEach((t) => levels.set(t.id, 1));

  let changed = true;
  let guard = 0;
  while (changed && guard < tasks.length + 2) {
    changed = false;
    guard++;
    for (const t of tasks) {
      let maxPred = 0;
      for (const depId of t.dependsOnIds) {
        const depLevel = levels.get(depId) ?? 0;
        if (depLevel > maxPred) maxPred = depLevel;
      }
      const nextLevel = Math.min(4, Math.max(1, maxPred + 1));
      if (levels.get(t.id) !== nextLevel) {
        levels.set(t.id, nextLevel);
        changed = true;
      }
    }
  }
  return levels;
}

/**
 * A non-completed task with at least one incomplete prerequisite is effectively Blocked.
 */
export function getEffectiveTaskStatus(task: OmsTask, allTasks: OmsTask[]): EffectiveTaskStatus {
  if (task.status === "Completed") return "Completed";
  const hasIncompleteBlocker = task.dependsOnIds.some((depId) => {
    const pred = allTasks.find((t) => t.id === depId);
    return pred && pred.status !== "Completed";
  });
  return hasIncompleteBlocker ? "Blocked" : task.status;
}

export function getDueBucket(deadline: string): "Overdue" | "Today" | "Upcoming" | "No Due Date" {
  if (!deadline || deadline === "--") return "No Due Date";
  const todayStr = new Date().toISOString().slice(0, 10);
  if (deadline < todayStr) return "Overdue";
  if (deadline === todayStr) return "Today";
  return "Upcoming";
}

export const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export function triggerDownload(content: string, contentType: string, filename: string): void {
  if (typeof document === "undefined") return;
  const blob = new Blob([content], { type: contentType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportTasksToFormat(
  tasks: OmsTask[],
  members: TeamMember[],
  format: "csv" | "json" | "excel" | "pdf",
  options: { includeHistory: boolean; includeSubtasks: boolean },
): void {
  const memberName = (id: string) => members.find((m) => m.id === id)?.name ?? "Unassigned";
  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;

  if (format === "json") {
    const payload = tasks.map((t) => ({
      ...t,
      assigneeName: memberName(t.assigneeId),
      comments: options.includeHistory ? t.comments : undefined,
      activityLog: options.includeHistory ? t.activityLog : undefined,
      subtasks: options.includeSubtasks ? t.subtasks : undefined,
      dependsOnIds: options.includeSubtasks ? t.dependsOnIds : undefined,
    }));
    triggerDownload(JSON.stringify(payload, null, 2), "application/json", `cip_tasks_${Date.now()}.json`);
    return;
  }

  if (format === "csv") {
    const headers = [
      "ID",
      "Title",
      "Project",
      "Assignee",
      "Status",
      "Priority",
      "Progress",
      "Start Date",
      "Deadline",
      ...(options.includeSubtasks ? ["Subtasks Done/Total", "Dependencies"] : []),
      ...(options.includeHistory ? ["Comments Count"] : []),
    ];
    const rows = tasks.map((t) => {
      const doneCount = t.subtasks.filter((s) => s.completed).length;
      return [
        t.id,
        escapeCsv(t.title),
        escapeCsv(t.project),
        escapeCsv(memberName(t.assigneeId)),
        escapeCsv(t.status),
        escapeCsv(t.priority),
        `${t.progress}%`,
        t.startDate || "--",
        t.deadline || "--",
        ...(options.includeSubtasks
          ? [escapeCsv(`${doneCount}/${t.subtasks.length}`), escapeCsv(t.dependsOnIds.join("; "))]
          : []),
        ...(options.includeHistory ? [String(t.comments.length)] : []),
      ].join(",");
    });
    triggerDownload([headers.join(","), ...rows].join("\n"), "text/csv;charset=utf-8;", `cip_tasks_${Date.now()}.csv`);
    return;
  }

  if (format === "excel") {
    const headers = ["ID", "Title", "Project", "Assignee", "Status", "Priority", "Progress", "Start Date", "Deadline"];
    const headerRow = headers
      .map((h) => `<th style="background-color:#1d7347;color:white;padding:8px;border:1px solid #cbd5e1;">${h}</th>`)
      .join("");
    const dataRows = tasks
      .map((t) => {
        const cols = [
          t.id,
          t.title,
          t.project,
          memberName(t.assigneeId),
          t.status,
          t.priority,
          `${t.progress}%`,
          t.startDate || "--",
          t.deadline || "--",
        ];
        return `<tr>${cols.map((c) => `<td style="padding:6px;border:1px solid #cbd5e1;">${c}</td>`).join("")}</tr>`;
      })
      .join("");
    const html = `<html><head><meta charset="UTF-8" /></head><body><table style="border-collapse:collapse;font-family:sans-serif;"><thead><tr>${headerRow}</tr></thead><tbody>${dataRows}</tbody></table></body></html>`;
    triggerDownload(html, "application/vnd.ms-excel", `cip_tasks_${Date.now()}.xls`);
    return;
  }

  const rowsHtml = tasks
    .map(
      (t) => `<tr style="border-bottom:1px solid #e3e7e4;">
        <td style="padding:10px 8px;font-weight:600;">${t.title}</td>
        <td style="padding:10px 8px;">${t.project}</td>
        <td style="padding:10px 8px;">${memberName(t.assigneeId)}</td>
        <td style="padding:10px 8px;">${t.status}</td>
        <td style="padding:10px 8px;">${t.priority}</td>
        <td style="padding:10px 8px;">${t.progress}%</td>
        <td style="padding:10px 8px;">${t.deadline || "--"}</td>
      </tr>`,
    )
    .join("");
  const reportHtml = `<!doctype html><html><head><title>CIP Study Abroad — Tasks Report</title><style>body{font-family:system-ui,sans-serif;padding:36px;color:#131a15}table{width:100%;border-collapse:collapse;margin-top:20px}th{background:#f5f6f5;text-align:left;padding:10px 8px;font-size:11px;text-transform:uppercase;letter-spacing:.05em;border-bottom:2px solid #1d7347}</style></head><body><h1>CIP Study Abroad — Tasks Report</h1><p>Generated ${new Date().toLocaleString()} · ${tasks.length} tasks</p><table><thead><tr><th>Title</th><th>Track / Project</th><th>Assignee</th><th>Status</th><th>Priority</th><th>Progress</th><th>Deadline</th></tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`;
  triggerDownload(reportHtml, "text/html", `cip_tasks_report_${Date.now()}.html`);
}
