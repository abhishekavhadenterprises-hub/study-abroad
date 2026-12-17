"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Calculator,
  Check,
  Copy,
  Edit3,
  Eye,
  Plus,
  Printer,
  Trash2,
} from "lucide-react";
import {
  Card,
  ConfirmDialog,
  EmptyState,
  MagneticButton,
  PageHeader,
  StatusBadge,
  TextInput,
} from "@/components/shared/ui-kit";
import { useCIPStore } from "@/store/cip-store";
import { formatCurrency, formatDateValue } from "@/utils/format";

export function SavedCalculationsView() {
  const router = useRouter();
  const {
    loanCalculations,
    activeLoanCalculationId,
    setActiveLoanCalculation,
    setLoanDraftInput,
    duplicateLoanCalculation,
    renameLoanCalculation,
    deleteLoanCalculation,
    masterData,
    preferences,
    notifyToast,
  } = useCIPStore();

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  return (
    <>
      <PageHeader
        title="Saved Loan Calculations"
        subtitle="Manage saved cost & EMI plans, set your active Dashboard calculation, or export printable reports."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Education Loan" },
          { label: "Saved Calculations" },
        ]}
        actions={
          <MagneticButton
            variant="primary"
            onClick={() => router.push("/education-loan/calculator")}
          >
            <Plus className="h-4 w-4" />
            New Calculation
          </MagneticButton>
        }
      />

      {loanCalculations.length === 0 ? (
        <EmptyState
          icon={Calculator}
          title="No saved calculations"
          description="Create an education funding calculation to track tuition, living costs, gap, and EMIs."
          action={
            <Link
              href="/education-loan/calculator"
              className="fy-primary inline-flex h-10 items-center rounded-full px-5 text-sm font-medium"
            >
              Open Calculator
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4">
          {loanCalculations.map((l) => {
            const prog = masterData.programmes.find((p) => p.id === l.input.programmeId);
            const uni = masterData.universities.find((u) => u.id === l.input.universityId);
            const isDashboard = l.id === activeLoanCalculationId;
            const curr = l.input.currency;

            return (
              <Card key={l.id}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    {renamingId === l.id ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <TextInput
                          value={renameText}
                          onChange={(e) => setRenameText(e.target.value)}
                          className="h-9 max-w-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const res = renameLoanCalculation(l.id, renameText);
                            if (!res.ok) {
                              notifyToast(res.error ?? "Rename failed", "error");
                              return;
                            }
                            setRenamingId(null);
                          }}
                          className="fy-primary h-9 rounded-full px-4 text-xs font-semibold"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingId(null)}
                          className="fy-ghost h-9 rounded-full px-3 text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold">{l.calculationName}</h2>
                        {isDashboard ? <StatusBadge tone="success">Dashboard Active</StatusBadge> : null}
                        <StatusBadge tone={l.status === "Up to date" ? "success" : "warning"}>
                          {l.status}
                        </StatusBadge>
                      </div>
                    )}

                    <p className="mt-1 text-xs text-muted-foreground">
                      {prog?.name ?? "Programme"} · {uni?.name ?? "University"} · Updated{" "}
                      {formatDateValue(l.updatedAt, preferences.dateFormat)}
                    </p>

                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                      <div className="rounded-xl bg-muted p-2.5">
                        <span className="text-muted-foreground">Total Cost</span>
                        <p className="font-semibold">
                          {formatCurrency(l.summary.totalEducationCost, curr)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-muted p-2.5">
                        <span className="text-muted-foreground">Available Funds</span>
                        <p className="font-semibold text-[var(--fy-text)]">
                          {formatCurrency(l.summary.totalAvailableFunds, curr)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-muted p-2.5">
                        <span className="text-muted-foreground">Funding Gap</span>
                        <p className="font-semibold text-[var(--fy-rose)]">
                          {formatCurrency(l.summary.fundingGap, curr)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-muted p-2.5">
                        <span className="text-muted-foreground">Estimated EMI</span>
                        <p className="font-semibold">
                          {formatCurrency(l.summary.estimatedEmi, curr)}/mo
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveLoanCalculation(l.id);
                        router.push("/education-loan/results");
                      }}
                      className="fy-primary fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3.5 text-xs font-semibold"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View
                    </button>
                    {!isDashboard ? (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveLoanCalculation(l.id);
                          notifyToast(`"${l.calculationName}" set as active Dashboard calculation`, "success");
                        }}
                        className="fy-chip fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Set as Dashboard
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        setLoanDraftInput(l.input);
                        router.push("/education-loan/calculator");
                      }}
                      className="fy-chip fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingId(l.id);
                        setRenameText(l.calculationName);
                      }}
                      className="fy-chip fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateLoanCalculation(l.id)}
                      className="fy-chip fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveLoanCalculation(l.id);
                        router.push("/education-loan/results");
                        window.setTimeout(() => {
                          if (typeof window !== "undefined") window.print();
                        }, 350);
                      }}
                      className="fy-chip fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      PDF
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${l.calculationName}`}
                      onClick={() => setDeleteId(l.id)}
                      className="fy-focus grid h-8 w-8 place-items-center rounded-full bg-[var(--fy-rose-bg)] text-[var(--fy-rose)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={deleteId !== null}
        title="Delete Saved Calculation?"
        description="This removes the selected funding plan permanently from your saved calculations."
        confirmLabel="Delete Calculation"
        danger
        onConfirm={() => {
          if (deleteId) deleteLoanCalculation(deleteId);
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </>
  );
}
