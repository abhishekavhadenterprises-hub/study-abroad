"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Calendar,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Kanban,
  LayoutGrid,
  List,
  X,
} from "lucide-react";
import { CheckboxField, E_OUT, MagneticButton } from "@/components/shared/ui-kit";
import { cn } from "@/lib/utils";
import { exportTasksToFormat } from "@/services/tasks.service";
import { useCIPStore } from "@/store/cip-store";
import type { TaskViewMode } from "@/types/cip";

export function TaskExportModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { tasks, teamMembers, notifyToast } = useCIPStore();
  const [selectedFormat, setSelectedFormat] = useState<"csv" | "pdf" | "json" | "excel">("csv");
  const [includeHistory, setIncludeHistory] = useState(false);
  const [includeSubtasks, setIncludeSubtasks] = useState(true);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const exportOptions = [
    {
      id: "csv" as const,
      label: "CSV Spreadsheet",
      description: "Best for spreadsheet analysis and external imports.",
      icon: FileSpreadsheet,
    },
    {
      id: "pdf" as const,
      label: "Printable Report",
      description: "Clean formatted report ready for PDF printing.",
      icon: FileText,
    },
    {
      id: "json" as const,
      label: "JSON Package",
      description: "Structured task graph for integrations & backups.",
      icon: FileJson,
    },
    {
      id: "excel" as const,
      label: "Excel Workbook",
      description: "Styled tabular workbook (.xls) with headers.",
      icon: FileSpreadsheet,
    },
  ];

  const handleExport = () => {
    if (tasks.length === 0) {
      notifyToast("No tasks in workspace to export", "error");
      return;
    }
    exportTasksToFormat(tasks, teamMembers, selectedFormat, {
      includeHistory,
      includeSubtasks,
    });
    notifyToast(`Exported ${tasks.length} tasks as ${selectedFormat.toUpperCase()}`, "success");
    onClose();
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[72] grid place-items-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            aria-label="Close export modal"
            className="absolute inset-0 bg-[rgb(13_24_17/0.45)] backdrop-blur-[3px]"
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Export Tasks"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.24, ease: E_OUT }}
            className="relative z-10 w-full max-w-2xl rounded-[24px] bg-card p-6 shadow-[var(--fy-pop)] sm:p-7"
          >
            <div className="mb-5 flex items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <h2 className="text-xl font-semibold tracking-[-0.02em]">Export Tasks</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Choose a format to download your {tasks.length} current workspace tasks.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="fy-focus grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {exportOptions.map((opt) => {
                const Icon = opt.icon;
                const active = selectedFormat === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedFormat(opt.id)}
                    className={cn(
                      "fy-focus flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-all",
                      active
                        ? "border-[var(--fy-700)] bg-[var(--fy-soft)] shadow-[inset_0_0_0_1px_var(--fy-700)]"
                        : "border-border bg-muted/40 hover:bg-muted",
                    )}
                  >
                    <span className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-card text-[var(--fy-700)] shadow-sm">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-foreground">{opt.label}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {opt.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mb-6 grid gap-2.5">
              <CheckboxField
                checked={includeHistory}
                onChange={setIncludeHistory}
                label="Include comment history and activity logs"
                description="Appends discussion notes and audit entries to supported exports."
              />
              <CheckboxField
                checked={includeSubtasks}
                onChange={setIncludeSubtasks}
                label="Include subtasks and dependency links"
                description="Includes completion ratios and predecessor task IDs."
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2.5 border-t border-border pt-4">
              <button
                type="button"
                onClick={onClose}
                className="fy-ghost fy-focus h-11 rounded-full px-5 text-sm font-medium"
              >
                Cancel
              </button>
              <MagneticButton onClick={handleExport}>
                <Download className="h-4 w-4" />
                Download Export
              </MagneticButton>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export interface TaskPresetFilter {
  id: string;
  label: string;
  status?: string;
  priority?: string;
  assigneeId?: string;
  showCompleted?: boolean;
}

export const TASK_SAVED_PRESETS: TaskPresetFilter[] = [
  { id: "open", label: "All Open Tasks", showCompleted: false },
  { id: "high", label: "Critical & High Priority", priority: "HIGH_PLUS", showCompleted: false },
  { id: "review", label: "Pending Approval", status: "In Review", showCompleted: false },
  { id: "mine", label: "My Tasks", assigneeId: "tm-self", showCompleted: true },
  { id: "done", label: "Recently Completed", status: "Completed", showCompleted: true },
];

export function TaskViewsModal({
  open,
  onClose,
  currentView,
  onSelectView,
  onApplyPreset,
}: {
  open: boolean;
  onClose: () => void;
  currentView: TaskViewMode;
  onSelectView: (mode: TaskViewMode) => void;
  onApplyPreset: (preset: TaskPresetFilter) => void;
}) {
  const { notifyToast } = useCIPStore();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const views: { id: TaskViewMode; label: string; description: string; icon: typeof List }[] = [
    {
      id: "list",
      label: "List View",
      description: "Structured table with grouping, inline subtasks, and column toggles.",
      icon: List,
    },
    {
      id: "kanban",
      label: "Kanban Board",
      description: "Visual columns grouped by status with drag-and-drop transitions.",
      icon: Kanban,
    },
    {
      id: "calendar",
      label: "Weekly Calendar",
      description: "Schedule-based weekly grid with inline task creation.",
      icon: Calendar,
    },
    {
      id: "grid",
      label: "Gallery Grid",
      description: "Card-based overview highlighting progress and connected modules.",
      icon: LayoutGrid,
    },
  ];

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[72] grid place-items-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            aria-label="Close views modal"
            className="absolute inset-0 bg-[rgb(13_24_17/0.45)] backdrop-blur-[3px]"
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Saved Views"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.24, ease: E_OUT }}
            className="relative z-10 w-full max-w-2xl rounded-[24px] bg-card p-6 shadow-[var(--fy-pop)] sm:p-7"
          >
            <div className="mb-5 flex items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <h2 className="text-xl font-semibold tracking-[-0.02em]">Saved Views &amp; Presets</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Switch between visual layouts or apply quick workspace filter presets.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="fy-focus grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {views.map((view) => {
                const Icon = view.icon;
                const active = currentView === view.id;
                return (
                  <button
                    key={view.id}
                    type="button"
                    onClick={() => {
                      onSelectView(view.id);
                      onClose();
                    }}
                    className={cn(
                      "fy-focus flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-all",
                      active
                        ? "border-[var(--fy-700)] bg-[var(--fy-soft)] shadow-[inset_0_0_0_1px_var(--fy-700)]"
                        : "border-border bg-muted/40 hover:bg-muted",
                    )}
                  >
                    <span className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-card text-[var(--fy-700)] shadow-sm">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-foreground">{view.label}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {view.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="border-t border-border pt-4">
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                Saved Filter Presets
              </p>
              <div className="flex flex-wrap gap-2">
                {TASK_SAVED_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onApplyPreset(preset);
                      notifyToast(`Applied "${preset.label}" filter`, "info");
                      onClose();
                    }}
                    className="fy-chip fy-focus rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:bg-[var(--fy-soft)]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5 border-t border-border pt-4">
              <button
                type="button"
                onClick={onClose}
                className="fy-ghost fy-focus h-10 rounded-full px-5 text-sm font-medium"
              >
                Close
              </button>
              <MagneticButton
                onClick={() => {
                  notifyToast(`Saved "${currentView}" as default task view`, "success");
                  onClose();
                }}
              >
                Save Default View
              </MagneticButton>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
