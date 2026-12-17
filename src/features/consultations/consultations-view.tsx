"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Plus, Video } from "lucide-react";
import {
  Card,
  ConfirmDialog,
  EmptyState,
  FieldShell,
  MagneticButton,
  PageHeader,
  RoleGate,
  SelectInput,
  StatusBadge,
  TextInput,
} from "@/components/shared/ui-kit";
import { useCIPStore } from "@/store/cip-store";
import { formatDateValue } from "@/utils/format";

export function ConsultationsView() {
  const {
    consultations,
    masterData,
    preferences,
    openBookingModal,
    cancelConsultation,
    addCounsellorAppointmentNote,
    notifyToast,
  } = useCIPStore();

  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    return consultations.filter((c) => {
      if (categoryFilter && c.category !== categoryFilter) return false;
      if (statusFilter && c.status !== statusFilter) return false;
      return true;
    });
  }, [categoryFilter, consultations, statusFilter]);

  return (
    <>
      <PageHeader
        title="My Consultations"
        subtitle="Book, reschedule, or manage appointments across Programme, Immigration, and Education Loan Counselling."
        breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "My Consultations" }]}
        actions={
          <MagneticButton
            variant="primary"
            onClick={() => openBookingModal({ category: "Programme Counselling" })}
          >
            <Plus className="h-4 w-4" />
            Book Consultation
          </MagneticButton>
        }
      />

      <Card className="mb-4">
        <div className="flex flex-wrap gap-3">
          <SelectInput
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-60"
          >
            <option value="">All Consultation Categories</option>
            <option value="Programme Counselling">Programme Counselling</option>
            <option value="Immigration Counselling">Immigration Counselling</option>
            <option value="Education Loan Counselling">Education Loan Counselling</option>
          </SelectInput>
          <SelectInput
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-48"
          >
            <option value="">All Statuses</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Rescheduled">Rescheduled</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </SelectInput>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No appointments found"
          description="Book a 1-on-1 counselling session or adjust your category/status filter."
          action={
            <button
              type="button"
              onClick={() => openBookingModal({ category: "Programme Counselling" })}
              className="fy-primary inline-flex h-10 items-center rounded-full px-5 text-sm font-medium"
            >
              Book Consultation
            </button>
          }
        />
      ) : (
        <div className="grid gap-4">
          {filtered.map((apt) => {
            const counsellor = masterData.counsellors.find((c) => c.id === apt.counsellorId);
            return (
              <Card key={apt.id}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold">{apt.category}</h2>
                      <StatusBadge
                        tone={
                          apt.status === "Scheduled" || apt.status === "Completed"
                            ? "success"
                            : apt.status === "Rescheduled"
                              ? "info"
                              : "danger"
                        }
                      >
                        {apt.status}
                      </StatusBadge>
                      <StatusBadge tone="neutral">{apt.meetingMode}</StatusBadge>
                    </div>
                    <p className="mt-1 text-sm font-medium text-[var(--fy-text)]">
                      {counsellor?.name ?? "Counsellor"} · {counsellor?.ratingLabel}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDateValue(apt.date, preferences.dateFormat)} · {apt.startTime}–
                      {apt.endTime} ({apt.timezone}) · Language: {apt.preferredLanguage}
                    </p>
                    {apt.relatedRecordLabel ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Attached Record: <b className="text-foreground">{apt.relatedRecordLabel}</b>
                      </p>
                    ) : null}
                    {apt.notes ? (
                      <p className="mt-2 rounded-xl bg-muted p-2.5 text-xs text-muted-foreground">
                        Student Notes: {apt.notes}
                      </p>
                    ) : null}
                    {apt.counsellorSummaryNotes ? (
                      <p className="mt-2 rounded-xl bg-[var(--fy-soft)] p-2.5 text-xs">
                        <b>Counsellor Summary:</b> {apt.counsellorSummaryNotes}
                      </p>
                    ) : null}
                  </div>

                  {apt.status !== "Cancelled" && apt.status !== "Completed" ? (
                    <div className="flex flex-wrap items-center gap-2">
                      {apt.meetingMode === "Video Call" ? (
                        <button
                          type="button"
                          onClick={() =>
                            notifyToast(
                              `Joined simulated video meeting with ${counsellor?.name ?? "Counsellor"}`,
                              "info",
                            )
                          }
                          className="fy-primary fy-focus inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
                        >
                          <Video className="h-3.5 w-3.5" />
                          Join Meeting
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => openBookingModal({ rescheduleAppointmentId: apt.id })}
                        className="fy-ghost fy-focus h-9 rounded-full px-4 text-xs font-semibold"
                      >
                        Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => setCancelId(apt.id)}
                        className="fy-focus h-9 rounded-full bg-[var(--fy-rose-bg)] px-4 text-xs font-semibold text-[var(--fy-rose)]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : null}
                </div>

                <RoleGate action="manage_appointments">
                  <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-border pt-3">
                    <FieldShell label="Counsellor Summary Note" className="min-w-[220px] flex-1">
                      <TextInput
                        value={noteDrafts[apt.id] ?? apt.counsellorSummaryNotes}
                        onChange={(e) =>
                          setNoteDrafts((p) => ({ ...p, [apt.id]: e.target.value }))
                        }
                        placeholder="Record consultation action items..."
                      />
                    </FieldShell>
                    <button
                      type="button"
                      onClick={() =>
                        addCounsellorAppointmentNote(
                          apt.id,
                          noteDrafts[apt.id] ?? apt.counsellorSummaryNotes,
                          true,
                        )
                      }
                      className="fy-primary fy-focus h-11 rounded-full px-4 text-xs font-semibold"
                    >
                      Save &amp; Mark Completed
                    </button>
                  </div>
                </RoleGate>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={cancelId !== null}
        title="Cancel Consultation?"
        description="This releases the time slot and notifies participants."
        confirmLabel="Cancel Appointment"
        danger
        onConfirm={() => {
          if (cancelId) cancelConsultation(cancelId);
          setCancelId(null);
        }}
        onCancel={() => setCancelId(null)}
      />
    </>
  );
}
