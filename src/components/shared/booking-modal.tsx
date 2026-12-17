"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, X } from "lucide-react";
import { E_OUT, FieldShell, SelectInput } from "@/components/shared/ui-kit";
import { useCIPStore, type BookingModalPreset } from "@/store/cip-store";
import type { ConsultationAppointment, ConsultationCategory } from "@/types/cip";
import { formatDateValue } from "@/utils/format";

const CATEGORIES: ConsultationCategory[] = [
  "Programme Counselling",
  "Immigration Counselling",
  "Education Loan Counselling",
];

const MODES: ConsultationAppointment["meetingMode"][] = [
  "Video Call",
  "Phone Call",
  "In-Person",
];

function BookingModalForm({ preset }: { preset: BookingModalPreset }) {
  const {
    closeBookingModal,
    masterData,
    profile,
    consultations,
    preferences,
    bookConsultation,
    rescheduleConsultation,
  } = useCIPStore();

  const rescheduleTarget = preset.rescheduleAppointmentId
    ? consultations.find((c) => c.id === preset.rescheduleAppointmentId)
    : undefined;

  const initialCat =
    rescheduleTarget?.category ?? preset.category ?? "Programme Counselling";
  const initialCounsellor =
    rescheduleTarget?.counsellorId ??
    masterData.counsellors.find((c) => c.active && c.category === initialCat)?.id ??
    "";

  const [category, setCategory] = useState<ConsultationCategory>(initialCat);
  const [counsellorId, setCounsellorId] = useState<string>(initialCounsellor);
  const [slotId, setSlotId] = useState<string>("");
  const [preferredLanguage, setPreferredLanguage] = useState<string>(
    rescheduleTarget?.preferredLanguage ?? profile.preferredLanguage ?? "English",
  );
  const [meetingMode, setMeetingMode] = useState<ConsultationAppointment["meetingMode"]>(
    rescheduleTarget?.meetingMode ?? "Video Call",
  );
  const [notes, setNotes] = useState(rescheduleTarget?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const counsellorsForCat = masterData.counsellors.filter(
    (c) => c.active && c.category === category,
  );
  const activeCounsellorId = counsellorsForCat.some((c) => c.id === counsellorId)
    ? counsellorId
    : counsellorsForCat[0]?.id ?? "";

  const availableSlots = masterData.consultationSlots.filter(
    (s) => s.active && !s.booked && s.counsellorId === activeCounsellorId,
  );
  const activeSlotId = availableSlots.some((s) => s.id === slotId)
    ? slotId
    : availableSlots[0]?.id ?? "";

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    const res = rescheduleTarget
      ? rescheduleConsultation(rescheduleTarget.id, activeSlotId, activeCounsellorId)
      : bookConsultation({
          category,
          counsellorId: activeCounsellorId,
          slotId: activeSlotId,
          preferredLanguage,
          meetingMode,
          notes,
          relatedType: preset.relatedType,
          relatedRecordId: preset.relatedRecordId,
          relatedRecordLabel: preset.relatedRecordLabel,
        });

    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? "Unable to confirm appointment.");
      return;
    }
    closeBookingModal();
  };

  const selectedSlot = availableSlots.find((s) => s.id === activeSlotId);

  return (
    <motion.form
      role="dialog"
      aria-modal="true"
      aria-label={rescheduleTarget ? "Reschedule Consultation" : "Book Consultation"}
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.98 }}
      transition={{ duration: 0.28, ease: E_OUT }}
      className="fy-scroll relative z-10 grid max-h-[90dvh] w-full max-w-lg gap-4 overflow-y-auto rounded-[22px] bg-card p-6 shadow-[var(--fy-pop)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-[-0.02em]">
            {rescheduleTarget ? "Reschedule Consultation" : "Book Consultation"}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Simulated appointment booking service — slots update live.
          </p>
        </div>
        <button
          type="button"
          onClick={closeBookingModal}
          aria-label="Close"
          className="fy-focus grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl bg-[var(--fy-rose-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--fy-rose)] shadow-[inset_0_0_0_1px_currentColor]"
        >
          {error}
        </div>
      ) : null}

      <div className="grid gap-3 rounded-2xl bg-muted p-3.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-muted-foreground">Student:</span>
          <span className="font-semibold text-foreground">{profile.fullName}</span>
        </div>
        {preset.relatedRecordLabel || rescheduleTarget?.relatedRecordLabel ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-muted-foreground">Attached Record:</span>
            <span className="font-semibold text-[var(--fy-text)]">
              {preset.relatedRecordLabel ?? rescheduleTarget?.relatedRecordLabel}
            </span>
          </div>
        ) : null}
      </div>

      <FieldShell label="Consultation Category" required>
        <SelectInput
          disabled={Boolean(rescheduleTarget)}
          value={category}
          onChange={(e) => {
            const nextCat = e.target.value as ConsultationCategory;
            setCategory(nextCat);
            setCounsellorId("");
            setSlotId("");
          }}
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </SelectInput>
      </FieldShell>

      <div className="grid gap-3 sm:grid-cols-2">
        <FieldShell label="Assigned Counsellor" required>
          <SelectInput
            value={activeCounsellorId}
            onChange={(e) => {
              setCounsellorId(e.target.value);
              setSlotId("");
            }}
          >
            {counsellorsForCat.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectInput>
        </FieldShell>

        <FieldShell label="Preferred Language">
          <SelectInput
            disabled={Boolean(rescheduleTarget)}
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value)}
          >
            {["English", "Hindi", "French", "Mandarin", "German", "Spanish"].map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </SelectInput>
        </FieldShell>
      </div>

      <FieldShell
        label="Available Date & Time Slot"
        required
        hint={selectedSlot ? selectedSlot.timezone : undefined}
      >
        {availableSlots.length > 0 ? (
          <SelectInput value={activeSlotId} onChange={(e) => setSlotId(e.target.value)}>
            {availableSlots.map((s) => (
              <option key={s.id} value={s.id}>
                {formatDateValue(s.date, preferences.dateFormat)} · {s.startTime} – {s.endTime} (
                {s.timezone})
              </option>
            ))}
          </SelectInput>
        ) : (
          <p className="rounded-xl bg-[var(--fy-amber-bg)] p-3 text-xs font-medium text-[var(--fy-amber)]">
            No open slots remain for this counsellor. Choose another counsellor or category.
          </p>
        )}
      </FieldShell>

      <FieldShell label="Meeting Mode">
        <div className="grid grid-cols-3 gap-2">
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              disabled={Boolean(rescheduleTarget)}
              onClick={() => setMeetingMode(m)}
              className={`fy-focus rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                meetingMode === m
                  ? "bg-[var(--fy-soft)] text-foreground shadow-[inset_0_0_0_1.5px_var(--fy-600)]"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </FieldShell>

      {!rescheduleTarget ? (
        <FieldShell label="Discussion Notes (Optional)">
          <textarea
            rows={2}
            maxLength={240}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Share questions for your counsellor..."
            className="w-full resize-none rounded-xl border-[1.5px] border-border bg-muted px-3.5 py-2.5 text-sm outline-none focus-visible:border-[var(--fy-600)]"
          />
        </FieldShell>
      ) : null}

      <div className="mt-1 flex justify-end gap-2.5">
        <button
          type="button"
          onClick={closeBookingModal}
          className="fy-ghost fy-focus h-11 rounded-full px-5 text-sm font-medium"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting || !activeSlotId}
          className="fy-primary fy-focus inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium disabled:opacity-50"
        >
          <CalendarDays className="h-4 w-4" />
          {rescheduleTarget ? "Confirm Reschedule" : "Confirm Booking"}
        </button>
      </div>
    </motion.form>
  );
}

export function ConsultationBookingModal() {
  const { bookingModalPreset, closeBookingModal } = useCIPStore();
  const isOpen = bookingModalPreset !== null;

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeBookingModal();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [closeBookingModal, isOpen]);

  return (
    <AnimatePresence>
      {bookingModalPreset ? (
        <motion.div
          className="fixed inset-0 z-[70] grid place-items-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            aria-label="Close booking modal"
            className="absolute inset-0 bg-[rgb(13_24_17/0.45)] backdrop-blur-[3px]"
            onClick={closeBookingModal}
          />
          <BookingModalForm
            key={`${bookingModalPreset.rescheduleAppointmentId ?? ""}-${bookingModalPreset.category ?? ""}-${bookingModalPreset.relatedRecordId ?? ""}`}
            preset={bookingModalPreset}
          />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
