"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  Eye,
  LayoutGrid,
  Link2,
  Minus,
  Plus,
} from "lucide-react";
import {
  Avatar,
  ChipButton,
  MagneticButton,
  PageHeader,
  StatusBadge,
  type BadgeTone,
} from "@/components/shared/ui-kit";
import { cn } from "@/lib/utils";
import type { EffectiveTaskStatus } from "@/services/tasks.service";
import type { TaskPriority, TeamMember } from "@/types/cip";

export function getTaskStatusTone(status: EffectiveTaskStatus): BadgeTone {
  switch (status) {
    case "Completed":
      return "success";
    case "Active":
      return "info";
    case "In Review":
    case "Planning":
      return "warning";
    case "On Hold":
    case "Blocked":
      return "danger";
    default:
      return "neutral";
  }
}

export function TaskStatusBadge({ status }: { status: EffectiveTaskStatus }) {
  return <StatusBadge tone={getTaskStatusTone(status)}>{status}</StatusBadge>;
}

export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  const tone: BadgeTone =
    priority === "Critical"
      ? "danger"
      : priority === "High"
        ? "warning"
        : priority === "Medium"
          ? "info"
          : "neutral";

  const Icon =
    priority === "Critical"
      ? AlertTriangle
      : priority === "High"
        ? ArrowUp
        : priority === "Low"
          ? ArrowDown
          : Minus;

  return (
    <StatusBadge tone={tone}>
      <Icon className="h-3 w-3" strokeWidth={2.4} />
      {priority}
    </StatusBadge>
  );
}

export function TaskProgressBar({
  percentage,
  completed,
}: {
  percentage: number;
  completed?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, completed ? 100 : percentage));
  return (
    <div className="flex w-full items-center gap-2.5">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-300",
            completed || pct === 100 ? "bg-[var(--fy-700)]" : "bg-[var(--fy-600)]",
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-9 text-right text-xs font-semibold tabular-nums text-muted-foreground">
        {pct}%
      </span>
    </div>
  );
}

export function TaskAssigneeStack({
  assigneeId,
  watcherIds,
  members,
}: {
  assigneeId: string;
  watcherIds: string[];
  members: TeamMember[];
}) {
  const people: TeamMember[] = [];
  const main = members.find((m) => m.id === assigneeId);
  if (main) people.push(main);
  for (const wId of watcherIds) {
    if (wId === assigneeId) continue;
    const found = members.find((m) => m.id === wId);
    if (found) people.push(found);
  }

  if (people.length === 0) {
    return <span className="text-xs text-muted-foreground">Unassigned</span>;
  }

  return (
    <div className="flex items-center -space-x-2">
      {people.slice(0, 3).map((person) => (
        <span key={person.id} title={`${person.name} (${person.role})`} className="inline-flex">
          <Avatar name={person.name} tint={person.tint} size={30} ring="var(--card)" />
        </span>
      ))}
      {people.length > 3 ? (
        <span className="grid h-[30px] w-[30px] place-items-center rounded-full bg-muted text-[10.5px] font-semibold text-muted-foreground ring-2 ring-card">
          +{people.length - 3}
        </span>
      ) : null}
    </div>
  );
}

export function TasksModuleHeader({
  title,
  subtitle,
  onCreateTask,
  onOpenExport,
  onOpenViews,
  extraActions,
}: {
  title: string;
  subtitle: string;
  onCreateTask?: () => void;
  onOpenExport?: () => void;
  onOpenViews?: () => void;
  extraActions?: React.ReactNode;
}) {
  const pathname = usePathname();
  const tabs = [
    { href: "/tasks/list", label: "Global Tasks", icon: LayoutGrid },
    { href: "/tasks/approvals", label: "Task Approvals", icon: CheckCircle2 },
    { href: "/tasks/dependencies", label: "Task Dependencies", icon: Link2 },
  ];

  return (
    <div className="mb-5">
      <PageHeader
        title={title}
        subtitle={subtitle}
        breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "Tasks", href: "/tasks/list" }, { label: title }]}
        actions={
          <>
            {extraActions}
            {onOpenViews ? (
              <ChipButton icon={Eye} onClick={onOpenViews}>
                Views
              </ChipButton>
            ) : null}
            {onOpenExport ? (
              <ChipButton icon={Download} onClick={onOpenExport}>
                Export
              </ChipButton>
            ) : null}
            {onCreateTask ? (
              <MagneticButton onClick={onCreateTask}>
                <Plus className="h-4 w-4" />
                Add Task
              </MagneticButton>
            ) : null}
          </>
        }
      />

      <nav
        aria-label="Tasks sub-navigation"
        className="fy-noscroll inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-card p-1.5 shadow-[var(--fy-shadow)]"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active =
            pathname === tab.href ||
            (tab.href === "/tasks/list" && (pathname === "/tasks" || pathname.startsWith("/tasks/task-")));
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "fy-focus-in inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-full px-4 text-xs font-medium transition-colors sm:text-sm",
                active
                  ? "fy-primary text-[#f2f8f4]"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
