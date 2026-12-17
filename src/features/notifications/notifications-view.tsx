"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Bell, CheckCheck, ExternalLink, Trash2 } from "lucide-react";
import {
  Card,
  EmptyState,
  MagneticButton,
  PageHeader,
  SelectInput,
  StatusBadge,
} from "@/components/shared/ui-kit";
import { useCIPStore } from "@/store/cip-store";
import { cn } from "@/lib/utils";
import { formatDateValue } from "@/utils/format";

export function NotificationsView() {
  const router = useRouter();
  const {
    notifications,
    preferences,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
  } = useCIPStore();

  const [categoryFilter, setCategoryFilter] = useState("");
  const [onlyUnread, setOnlyUnread] = useState(false);

  const visible = useMemo(() => {
    return notifications.filter((n) => {
      if (categoryFilter && n.category !== categoryFilter) return false;
      if (onlyUnread && !n.unread) return false;
      return true;
    });
  }, [categoryFilter, notifications, onlyUnread]);

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle="Stay on top of profile recalculations, intake deadlines, consultations, and financial or ruleset updates."
        breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "Notifications" }]}
        actions={
          <MagneticButton variant="primary" onClick={markAllNotificationsRead}>
            <CheckCheck className="h-4 w-4" />
            Mark All as Read
          </MagneticButton>
        }
      />

      <Card className="mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <SelectInput
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-52"
          >
            <option value="">All Categories</option>
            <option value="Profile">Profile</option>
            <option value="Programme">Programme</option>
            <option value="Deadline">Deadline</option>
            <option value="Consultation">Consultation</option>
            <option value="Loan">Loan</option>
            <option value="Simulation">Simulation</option>
            <option value="System">System</option>
          </SelectInput>
          <button
            type="button"
            aria-pressed={onlyUnread}
            onClick={() => setOnlyUnread((u) => !u)}
            className={cn(
              "fy-focus h-11 rounded-xl border-[1.5px] px-4 text-sm font-medium",
              onlyUnread
                ? "border-[var(--fy-600)] bg-[var(--fy-soft)]"
                : "border-border bg-muted text-muted-foreground",
            )}
          >
            {onlyUnread ? "Unread Only: ON" : "Showing All"}
          </button>
        </div>
      </Card>

      {visible.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="No notifications match the selected filter."
        />
      ) : (
        <div className="grid gap-3">
          {visible.map((n) => (
            <Card
              key={n.id}
              className={cn(
                "flex flex-wrap items-center justify-between gap-4",
                n.unread && "ring-1 ring-[var(--fy-600)]/40",
              )}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={n.unread ? "success" : "neutral"}>{n.category}</StatusBadge>
                  {n.unread ? <StatusBadge tone="info">Unread</StatusBadge> : null}
                  <span className="text-xs text-muted-foreground">
                    {formatDateValue(n.createdAt, preferences.dateFormat)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-semibold">{n.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{n.message}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    markNotificationRead(n.id);
                    router.push(n.route);
                  }}
                  className="fy-primary fy-focus inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
                >
                  Open
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={() => dismissNotification(n.id)}
                  className="fy-focus grid h-9 w-9 place-items-center rounded-full bg-muted text-muted-foreground hover:bg-[var(--fy-rose-bg)] hover:text-[var(--fy-rose)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
