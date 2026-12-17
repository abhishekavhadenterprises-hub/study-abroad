"use client";

import Link from "next/link";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { Card, CardTitle, PageHeader, StatusBadge } from "@/components/shared/ui-kit";
import { evaluateLoanReadiness } from "@/services/loan.service";
import { useCIPStore } from "@/store/cip-store";

export function LoanReadinessView() {
  const { profile, loanCalculations, activeLoanCalculationId, masterData } = useCIPStore();
  const activeCalc =
    loanCalculations.find((l) => l.id === activeLoanCalculationId) ?? loanCalculations[0];

  const readiness = evaluateLoanReadiness(profile, activeCalc, masterData);

  return (
    <>
      <PageHeader
        title="Loan Readiness Checklist"
        subtitle="Tracks information and document completeness for loan preparation. Readiness % does not represent lender approval probability."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Education Loan", href: "/education-loan/calculator" },
          { label: "Loan Readiness" },
        ]}
      />

      <Card className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase text-muted-foreground">
              Information &amp; Document Completeness
            </p>
            <p className="mt-1 text-3xl font-semibold text-[var(--fy-text)]">
              {readiness.readinessPercentage}%
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {readiness.completedCount} of {readiness.totalCount} checklist requirements complete
            </p>
          </div>
          <div className="w-full max-w-sm">
            <div className="h-2.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-[var(--fy-700)] transition-all duration-500"
                style={{ width: `${readiness.readinessPercentage}%` }}
              />
            </div>
          </div>
        </div>
      </Card>

      {readiness.recommendedNextSteps.length > 0 ? (
        <Card className="mb-4">
          <CardTitle>Recommended Next Steps</CardTitle>
          <ul className="mt-3 grid gap-2 text-sm">
            {readiness.recommendedNextSteps.map((step) => (
              <li key={step} className="flex items-center gap-2 text-[var(--fy-amber)]">
                <CircleAlert className="h-4 w-4 flex-none" />
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {readiness.items.map((item) => (
          <Card key={item.id} className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              {item.completed ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none text-[var(--fy-700)]" />
              ) : (
                <CircleAlert className="mt-0.5 h-5 w-5 flex-none text-[var(--fy-amber)]" />
              )}
              <div>
                <p className="text-xs font-semibold text-muted-foreground">{item.category}</p>
                <p className="text-sm font-medium">{item.label}</p>
              </div>
            </div>
            {item.completed ? (
              <StatusBadge tone="success">Complete</StatusBadge>
            ) : (
              <Link
                href={item.missingActionRoute}
                className="fy-chip rounded-full px-3 py-1 text-xs font-semibold"
              >
                Complete
              </Link>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}
