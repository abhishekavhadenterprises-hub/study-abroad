"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { TasksModuleHeader } from "@/features/tasks/task-badges";
import { TaskDetailPanel } from "@/features/tasks/task-detail-panel";

export default function TaskDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const taskId = typeof params?.id === "string" ? params.id : "";

  return (
    <div className="space-y-6">
      <TasksModuleHeader
        title="Task Detail & Audit Trail"
        subtitle="Inspect full task properties, dependency chain, checklist hierarchy, comments, and activity history."
        extraActions={
          <Link
            href="/tasks/list"
            className="inline-flex h-10 items-center gap-2 rounded-[var(--fy-r-sm)] border border-[var(--fy-border)] bg-[var(--fy-surface)] px-3.5 text-sm font-medium text-[var(--fy-ink)] transition hover:bg-[var(--fy-bg-subtle)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to List
          </Link>
        }
      />

      <TaskDetailPanel
        taskId={taskId}
        mode="page"
        onDeleted={() => router.push("/tasks/list")}
      />
    </div>
  );
}
