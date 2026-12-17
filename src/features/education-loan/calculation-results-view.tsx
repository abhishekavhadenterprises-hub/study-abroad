"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Building2,
  Calculator,
  Edit3,
  MessageSquarePlus,
  Printer,
  RefreshCw,
  Table2,
} from "lucide-react";
import {
  CostBreakdownDonut,
  PrincipalVsInterestChart,
  SemicircularGauge,
  YearlyRepaymentChart,
} from "@/components/charts/cip-charts";
import {
  Card,
  CardTitle,
  EmptyState,
  FieldShell,
  MagneticButton,
  PageHeader,
  PaginationBar,
  RightDrawer,
  RoleGate,
  SelectInput,
  StatusBadge,
  TextInput,
} from "@/components/shared/ui-kit";
import { useCIPStore } from "@/store/cip-store";
import { formatCurrency } from "@/utils/format";

const SCHEDULE_PAGE_SIZE = 12;

export function CalculationResultsView() {
  const router = useRouter();
  const {
    loanCalculations,
    activeLoanCalculationId,
    setActiveLoanCalculation,
    setLoanDraftInput,
    saveLoanCalculation,
    addCounsellorLoanReview,
    openBookingModal,
    masterData,
  } = useCIPStore();

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [schedPage, setSchedPage] = useState(1);
  const [counsellorNote, setCounsellorNote] = useState("");

  const calc =
    loanCalculations.find((l) => l.id === activeLoanCalculationId) ?? loanCalculations[0];

  const yearlyBreakdown = useMemo(() => {
    if (!calc) return [];
    const years: { year: number; principalPaid: number; interestPaid: number }[] = [];
    calc.summary.schedule.forEach((row, idx) => {
      const yIdx = Math.floor(idx / 12);
      if (!years[yIdx]) {
        years[yIdx] = { year: yIdx + 1, principalPaid: 0, interestPaid: 0 };
      }
      years[yIdx].principalPaid += row.principalComponent;
      years[yIdx].interestPaid += row.interestComponent;
    });
    return years;
  }, [calc]);

  if (!calc) {
    return (
      <EmptyState
        icon={Calculator}
        title="No saved loan calculation yet"
        description="Run the Education Cost & Loan Calculator to view cost breakdowns, funding gaps, and EMI schedules."
        action={
          <Link
            href="/education-loan/calculator"
            className="fy-primary inline-flex h-10 items-center rounded-full px-5 text-sm font-medium"
          >
            Open Calculator
          </Link>
        }
      />
    );
  }

  const prog = masterData.programmes.find((p) => p.id === calc.input.programmeId);
  const curr = calc.input.currency;
  const s = calc.summary;
  const totalSchedPages = Math.max(1, Math.ceil(s.schedule.length / SCHEDULE_PAGE_SIZE));
  const safeSchedPage = Math.min(schedPage, totalSchedPages);
  const schedRows = s.schedule.slice(
    (safeSchedPage - 1) * SCHEDULE_PAGE_SIZE,
    safeSchedPage * SCHEDULE_PAGE_SIZE,
  );

  return (
    <>
      <PageHeader
        title={calc.calculationName}
        subtitle={`${prog?.name ?? "Study Plan"} · ${calc.input.durationMonths} months · Normalised in ${curr}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Saved Calculations", href: "/education-loan/saved" },
          { label: "Results" },
        ]}
        actions={
          <>
            <MagneticButton
              variant="ghost"
              onClick={() => {
                setLoanDraftInput(calc.input);
                router.push("/education-loan/calculator");
              }}
            >
              <Edit3 className="h-4 w-4" />
              Edit Expenses
            </MagneticButton>
            <MagneticButton
              variant="primary"
              onClick={() =>
                openBookingModal({
                  category: "Education Loan Counselling",
                  relatedType: "loan",
                  relatedRecordId: calc.id,
                  relatedRecordLabel: calc.calculationName,
                })
              }
            >
              <MessageSquarePlus className="h-4 w-4" />
              Financial Consultation
            </MagneticButton>
          </>
        }
      />

      {/* Selector & Quick Actions */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="w-full max-w-sm">
          <SelectInput
            aria-label="Select saved loan calculation"
            value={calc.id}
            onChange={(e) => setActiveLoanCalculation(e.target.value)}
          >
            {loanCalculations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.calculationName} ({formatCurrency(l.summary.fundingGap, l.input.currency)} gap)
              </option>
            ))}
          </SelectInput>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={calc.status === "Up to date" ? "success" : "warning"}>
            {calc.status}
          </StatusBadge>
          {calc.status === "Requires Recalculation" ? (
            <button
              type="button"
              onClick={() => saveLoanCalculation(calc.input, calc.id)}
              className="fy-primary fy-focus inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Recalculate
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setScheduleOpen(true)}
            className="fy-ghost fy-focus inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
          >
            <Table2 className="h-3.5 w-3.5" />
            EMI Schedule ({s.schedule.length})
          </button>
          <Link
            href="/education-loan/lenders"
            className="fy-ghost fy-focus inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
          >
            <Building2 className="h-3.5 w-3.5" />
            Compare Lenders
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="fy-ghost fy-focus inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
          >
            <Printer className="h-3.5 w-3.5" />
            Download Report
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="fy-hero">
          <p className="text-xs text-[#b9e6cb]">Total Education Cost</p>
          <p className="mt-1.5 text-2xl font-semibold">
            {formatCurrency(s.totalEducationCost, curr)}
          </p>
          <p className="mt-1 text-xs text-[#b9e6cb]">
            Tuition {formatCurrency(s.totalTuitionFees, curr)} · Living/Other{" "}
            {formatCurrency(s.totalLivingAndOtherExpenses, curr)}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-muted-foreground">Available Funds</p>
          <p className="mt-1.5 text-2xl font-semibold text-[var(--fy-text)]">
            {formatCurrency(s.totalAvailableFunds, curr)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {s.fundingPercentageRaw}% of total cost
            {s.fundingSurplus > 0 ? ` (+${formatCurrency(s.fundingSurplus, curr)} surplus)` : ""}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-muted-foreground">Funding Gap &amp; Unfunded</p>
          <p className="mt-1.5 text-2xl font-semibold text-[var(--fy-rose)]">
            {formatCurrency(s.fundingGap, curr)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Proposed loan {formatCurrency(s.proposedLoanAmount, curr)} · Remaining unfunded{" "}
            {formatCurrency(s.remainingUnfundedAmount, curr)}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-muted-foreground">Estimated Monthly EMI</p>
          <p className="mt-1.5 text-2xl font-semibold">{formatCurrency(s.estimatedEmi, curr)}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Total Repayment {formatCurrency(s.totalRepayment, curr)} · POF Gap{" "}
            {formatCurrency(s.proofOfFundsGapEstimate, curr)}
          </p>
        </Card>
      </div>

      {/* Charts */}
      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>Education Cost Breakdown</CardTitle>
          <div className="mt-4">
            <CostBreakdownDonut
              centerLabel="Total Cost"
              centerValue={formatCurrency(s.totalEducationCost, curr)}
              slices={[
                { label: "Tuition Fees", value: s.totalTuitionFees, color: "var(--fy-700)" },
                {
                  label: "Living & Other",
                  value: s.totalLivingAndOtherExpenses,
                  color: "var(--fy-400)",
                },
              ]}
            />
          </div>
        </Card>

        <Card>
          <CardTitle>Available Funds Progress</CardTitle>
          <SemicircularGauge
            percentageCapped={s.fundingPercentageCapped}
            label={s.fundingSurplus > 0 ? "Fully Funded" : "Funds Available"}
          />
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Visual gauge caps at 100%.{" "}
            {s.fundingSurplus > 0
              ? `Surplus funds: ${formatCurrency(s.fundingSurplus, curr)}.`
              : `Remaining gap: ${formatCurrency(s.fundingGap, curr)}.`}
          </p>
        </Card>

        <Card>
          <CardTitle>Principal vs Interest &amp; Processing</CardTitle>
          <div className="mt-4">
            <PrincipalVsInterestChart
              principal={s.effectivePrincipalAfterMoratorium}
              interest={s.totalInterest}
              processing={s.processingCharges}
              formatFn={(v) => formatCurrency(v, curr)}
            />
          </div>
        </Card>

        <Card>
          <CardTitle>Year-wise Repayment Breakdown</CardTitle>
          <div className="mt-4">
            {yearlyBreakdown.length > 0 ? (
              <YearlyRepaymentChart
                years={yearlyBreakdown}
                formatFn={(v) => formatCurrency(v, curr)}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                No repayment schedule when proposed loan amount is zero.
              </p>
            )}
          </div>
        </Card>
      </div>

      {/* Assumptions & Counsellor Notes */}
      <Card>
        <CardTitle>Calculation Assumptions &amp; Counsellor Notes</CardTitle>
        <ul className="mt-3 grid gap-1 text-xs text-muted-foreground">
          {s.assumptions.map((a) => (
            <li key={a}>• {a}</li>
          ))}
        </ul>

        {calc.counsellorNotes.length > 0 ? (
          <div className="mt-4 rounded-xl bg-[var(--fy-soft)] p-3 text-xs">
            <p className="font-semibold text-[var(--fy-text)]">Financial Counsellor Review</p>
            {calc.counsellorNotes.map((n, idx) => (
              <p key={idx} className="mt-1">
                {n}
              </p>
            ))}
          </div>
        ) : null}

        <RoleGate action="review_loan_calculation">
          <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-border pt-4">
            <FieldShell label="Add Financial Counsellor Note" className="flex-1 min-w-[220px]">
              <TextInput
                value={counsellorNote}
                onChange={(e) => setCounsellorNote(e.target.value)}
                placeholder="Suggest secured vs unsecured lender or GIC split..."
              />
            </FieldShell>
            <button
              type="button"
              onClick={() => {
                addCounsellorLoanReview(calc.id, counsellorNote);
                setCounsellorNote("");
              }}
              className="fy-primary fy-focus h-11 rounded-full px-5 text-xs font-semibold"
            >
              Add Review Note
            </button>
          </div>
        </RoleGate>
      </Card>

      <RightDrawer
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        title="Monthly EMI Repayment Schedule"
        subtitle={`${calc.calculationName} · ${s.schedule.length} payments`}
      >
        {s.schedule.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Proposed loan amount is zero; no monthly repayment rows generated.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="py-2 pr-2">#</th>
                    <th className="py-2 px-2">Opening</th>
                    <th className="py-2 px-2">EMI</th>
                    <th className="py-2 px-2">Principal</th>
                    <th className="py-2 px-2">Interest</th>
                    <th className="py-2 pl-2">Closing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {schedRows.map((row) => (
                    <tr key={row.paymentNumber}>
                      <td className="py-2 pr-2 font-semibold">{row.paymentNumber}</td>
                      <td className="py-2 px-2">{formatCurrency(row.openingBalance, curr)}</td>
                      <td className="py-2 px-2 font-medium">{formatCurrency(row.emi, curr)}</td>
                      <td className="py-2 px-2 text-[var(--fy-text)]">
                        {formatCurrency(row.principalComponent, curr)}
                      </td>
                      <td className="py-2 px-2 text-muted-foreground">
                        {formatCurrency(row.interestComponent, curr)}
                      </td>
                      <td className="py-2 pl-2">{formatCurrency(row.closingBalance, curr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationBar
              page={safeSchedPage}
              totalPages={totalSchedPages}
              totalItems={s.schedule.length}
              onPageChange={setSchedPage}
            />
          </>
        )}
      </RightDrawer>
    </>
  );
}
