"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Calculator, Plus, Trash2 } from "lucide-react";
import {
  Card,
  CardTitle,
  CheckboxField,
  CurrencyInput,
  FieldShell,
  MagneticButton,
  NumberInput,
  PageHeader,
  SearchableSelect,
  SelectInput,
  StepperBar,
  TextInput,
} from "@/components/shared/ui-kit";
import {
  buildLoanInputFromProfileAndProgramme,
  calculateLoanSummary,
  normaliseExpenseTotal,
} from "@/services/loan.service";
import { useCIPStore } from "@/store/cip-store";
import type { ExpenseFrequency, ExpenseRow, LoanCalculatorInput } from "@/types/cip";
import { formatCurrency } from "@/utils/format";
import { validateLoanInput } from "@/validations/cip";

const LOAN_STEPS = [
  { id: 1, title: "Programme Info" },
  { id: 2, title: "Expenses" },
  { id: 3, title: "Available Funds" },
  { id: 4, title: "Loan Terms" },
  { id: 5, title: "Calculate & Review" },
];

export function LoanCalculatorView() {
  const router = useRouter();
  const {
    profile,
    masterData,
    loanDraftInput,
    setLoanDraftInput,
    loanCalculations,
    activeLoanCalculationId,
    saveLoanCalculation,
    notifyToast,
  } = useCIPStore();

  const existingActive = loanCalculations.find((l) => l.id === activeLoanCalculationId);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<LoanCalculatorInput>(() => {
    if (loanDraftInput) return loanDraftInput;
    if (existingActive) return existingActive.input;
    return buildLoanInputFromProfileAndProgramme(profile, masterData);
  });
  const [error, setError] = useState<string | null>(null);

  const patch = (p: Partial<LoanCalculatorInput>) => setForm((prev) => ({ ...prev, ...p }));

  const previewSummary = useMemo(() => calculateLoanSummary(form, masterData), [form, masterData]);

  const handleProgrammeChange = (progId: string) => {
    const prog = masterData.programmes.find((p) => p.id === progId);
    if (!prog) return;
    const rebuilt = buildLoanInputFromProfileAndProgramme(profile, masterData, prog, form.calculationName);
    patch({
      programmeId: prog.id,
      universityId: prog.universityId,
      destinationCountryId: prog.countryId,
      durationMonths: prog.durationMonths,
      intakeId: prog.intakeIds[0] ?? form.intakeId,
      expenses: rebuilt.expenses,
    });
  };

  const addCustomExpense = () => {
    const row: ExpenseRow = {
      id: `exp-custom-${Date.now()}`,
      name: "Custom Study Expense",
      amount: 500,
      currency: form.currency,
      frequency: "One-time",
      periods: 1,
      category: "Other",
      isCustom: true,
    };
    patch({ expenses: [...form.expenses, row] });
  };

  const updateExpense = (id: string, rowPatch: Partial<ExpenseRow>) => {
    patch({
      expenses: form.expenses.map((r) => {
        if (r.id !== id) return r;
        const merged = { ...r, ...rowPatch };
        if (rowPatch.frequency === "One-time") merged.periods = 1;
        return merged;
      }),
    });
  };

  const handleSaveAndCalculate = () => {
    setError(null);
    const issues = validateLoanInput(form);
    if (issues.length > 0) {
      const msg = `${issues[0].message} ${issues[0].recovery}`;
      setError(msg);
      notifyToast(msg, "error");
      return;
    }
    const res = saveLoanCalculation(form);
    if (!res.ok) {
      setError(res.error ?? "Unable to save calculation.");
      notifyToast(res.error ?? "Validation error", "error");
      return;
    }
    setLoanDraftInput(null);
    router.push("/education-loan/results");
  };

  return (
    <>
      <PageHeader
        title="Education Cost & Loan Calculator"
        subtitle="Normalise multi-currency expenses, calculate funding gaps, and model reducing-balance or zero-interest EMIs."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Education Loan" },
          { label: "Loan Calculator" },
        ]}
        actions={
          <MagneticButton variant="primary" onClick={handleSaveAndCalculate}>
            <Calculator className="h-4 w-4" />
            Save &amp; View Results
          </MagneticButton>
        }
      />

      <StepperBar steps={LOAN_STEPS} currentStep={step} onStepClick={setStep} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card>
          {error ? (
            <div
              role="alert"
              className="mb-4 rounded-xl bg-[var(--fy-rose-bg)] px-4 py-3 text-xs font-medium text-[var(--fy-rose)]"
            >
              {error}
            </div>
          ) : null}

          {step === 1 ? (
            <div className="grid gap-4">
              <CardTitle>Step 1 — Programme &amp; Currency Information</CardTitle>
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldShell label="Calculation Name" required>
                  <TextInput
                    value={form.calculationName}
                    onChange={(e) => patch({ calculationName: e.target.value })}
                  />
                </FieldShell>
                <FieldShell label="Calculation Currency">
                  <SelectInput
                    value={form.currency}
                    onChange={(e) => patch({ currency: e.target.value })}
                  >
                    {masterData.currencies.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} — {c.name}
                      </option>
                    ))}
                  </SelectInput>
                </FieldShell>
                <FieldShell label="Source Country">
                  <TextInput
                    value={form.sourceCountry}
                    onChange={(e) => patch({ sourceCountry: e.target.value })}
                  />
                </FieldShell>
                <FieldShell label="Destination Country">
                  <SelectInput
                    value={form.destinationCountryId}
                    onChange={(e) => patch({ destinationCountryId: e.target.value })}
                  >
                    {masterData.countries.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </SelectInput>
                </FieldShell>
                <FieldShell label="Selected Programme (Auto-populates tuition & living)" className="sm:col-span-2">
                  <SearchableSelect
                    allowEmpty={false}
                    value={form.programmeId}
                    onChange={handleProgrammeChange}
                    options={masterData.programmes.map((p) => {
                      const u = masterData.universities.find((x) => x.id === p.universityId);
                      return { value: p.id, label: p.name, sub: u?.shortName };
                    })}
                  />
                </FieldShell>
                <FieldShell label="Programme Duration (Months)">
                  <NumberInput
                    min={6}
                    value={form.durationMonths}
                    onChange={(e) => patch({ durationMonths: Number(e.target.value || 12) })}
                  />
                </FieldShell>
                <FieldShell label="Intake">
                  <SelectInput
                    value={form.intakeId}
                    onChange={(e) => patch({ intakeId: e.target.value })}
                  >
                    {masterData.intakes.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.label}
                      </option>
                    ))}
                  </SelectInput>
                </FieldShell>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="grid gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>Step 2 — Education Expenses</CardTitle>
                  <p className="text-xs text-muted-foreground">
                    One-time fees count once; recurring expenses multiply by applicable periods and
                    convert into {form.currency}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addCustomExpense}
                  className="fy-primary fy-focus inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Custom Row
                </button>
              </div>

              <div className="grid gap-2.5">
                {form.expenses.map((row) => {
                  const totalDisp = normaliseExpenseTotal(row, form.currency, masterData);
                  return (
                    <div
                      key={row.id}
                      className="grid gap-2.5 rounded-2xl border border-border bg-muted/45 p-3 sm:grid-cols-12 sm:items-end"
                    >
                      <FieldShell label="Expense Name" className="sm:col-span-3">
                        <TextInput
                          value={row.name}
                          onChange={(e) => updateExpense(row.id, { name: e.target.value })}
                        />
                      </FieldShell>
                      <FieldShell label="Amount" className="sm:col-span-2">
                        <NumberInput
                          min={0}
                          value={row.amount}
                          onChange={(e) =>
                            updateExpense(row.id, { amount: Number(e.target.value || 0) })
                          }
                        />
                      </FieldShell>
                      <FieldShell label="Currency" className="sm:col-span-2">
                        <SelectInput
                          value={row.currency}
                          onChange={(e) => updateExpense(row.id, { currency: e.target.value })}
                        >
                          {masterData.currencies.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.code}
                            </option>
                          ))}
                        </SelectInput>
                      </FieldShell>
                      <FieldShell label="Frequency" className="sm:col-span-2">
                        <SelectInput
                          value={row.frequency}
                          onChange={(e) =>
                            updateExpense(row.id, {
                              frequency: e.target.value as ExpenseFrequency,
                            })
                          }
                        >
                          <option value="One-time">One-time</option>
                          <option value="Monthly">Monthly</option>
                          <option value="Semester">Semester</option>
                          <option value="Annual">Annual</option>
                        </SelectInput>
                      </FieldShell>
                      <FieldShell label="Periods" className="sm:col-span-1">
                        <NumberInput
                          min={1}
                          disabled={row.frequency === "One-time"}
                          value={row.frequency === "One-time" ? 1 : row.periods}
                          onChange={(e) =>
                            updateExpense(row.id, { periods: Number(e.target.value || 1) })
                          }
                        />
                      </FieldShell>
                      <div className="flex items-center justify-between gap-2 sm:col-span-2">
                        <span className="text-xs font-semibold">
                          {formatCurrency(totalDisp, form.currency)}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${row.name}`}
                          onClick={() =>
                            patch({ expenses: form.expenses.filter((x) => x.id !== row.id) })
                          }
                          className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-[var(--fy-rose-bg)] hover:text-[var(--fy-rose)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="grid gap-4">
              <CardTitle>Step 3 — Available Funding Sources ({form.currency})</CardTitle>
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldShell label="Personal Savings">
                  <CurrencyInput
                    currency={form.currency}
                    value={form.personalSavings}
                    onChange={(v) => patch({ personalSavings: Number(v || 0) })}
                  />
                </FieldShell>
                <FieldShell label="Family Contribution">
                  <CurrencyInput
                    currency={form.currency}
                    value={form.familyContribution}
                    onChange={(v) => patch({ familyContribution: Number(v || 0) })}
                  />
                </FieldShell>
                <FieldShell label="Confirmed Scholarships">
                  <CurrencyInput
                    currency={form.currency}
                    value={form.confirmedScholarships}
                    onChange={(v) => patch({ confirmedScholarships: Number(v || 0) })}
                  />
                </FieldShell>
                <FieldShell label="Grants">
                  <CurrencyInput
                    currency={form.currency}
                    value={form.grants}
                    onChange={(v) => patch({ grants: Number(v || 0) })}
                  />
                </FieldShell>
                <FieldShell label="Other Available Funding">
                  <CurrencyInput
                    currency={form.currency}
                    value={form.otherFunding}
                    onChange={(v) => patch({ otherFunding: Number(v || 0) })}
                  />
                </FieldShell>
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="grid gap-4">
              <CardTitle>Step 4 — Loan Assumptions</CardTitle>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <FieldShell
                  label="Desired Loan Amount"
                  hint={`Gap: ${formatCurrency(previewSummary.fundingGap, form.currency)}`}
                >
                  <CurrencyInput
                    currency={form.currency}
                    value={form.desiredLoanAmount}
                    onChange={(v) => patch({ desiredLoanAmount: Number(v || 0) })}
                  />
                </FieldShell>
                <FieldShell label="Annual Interest Rate (%)" hint="0% supported">
                  <NumberInput
                    min={0}
                    max={40}
                    step="0.1"
                    value={form.interestRatePercent}
                    onChange={(e) =>
                      patch({ interestRatePercent: Number(e.target.value || 0) })
                    }
                  />
                </FieldShell>
                <FieldShell label="Loan Tenure (Months)">
                  <NumberInput
                    min={1}
                    max={240}
                    value={form.loanTenureMonths}
                    onChange={(e) =>
                      patch({ loanTenureMonths: Number(e.target.value || 12) })
                    }
                  />
                </FieldShell>
                <FieldShell label="Moratorium Period (Months)">
                  <NumberInput
                    min={0}
                    max={48}
                    value={form.moratoriumMonths}
                    onChange={(e) =>
                      patch({ moratoriumMonths: Number(e.target.value || 0) })
                    }
                  />
                </FieldShell>
                <FieldShell label="Interest During Moratorium">
                  <SelectInput
                    value={form.interestDuringMoratorium}
                    onChange={(e) =>
                      patch({
                        interestDuringMoratorium: e.target.value as LoanCalculatorInput["interestDuringMoratorium"],
                      })
                    }
                  >
                    <option value="Simple Accrual">Simple Accrual (Not Capitalised)</option>
                    <option value="Capitalised">Capitalised into Principal</option>
                    <option value="Interest Serviced Monthly">Interest Serviced Monthly</option>
                  </SelectInput>
                </FieldShell>
                <FieldShell label="Processing Fee (%)">
                  <NumberInput
                    min={0}
                    max={10}
                    step="0.1"
                    value={form.processingFeePercent}
                    onChange={(e) =>
                      patch({ processingFeePercent: Number(e.target.value || 0) })
                    }
                  />
                </FieldShell>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <CheckboxField
                  checked={form.coApplicantAvailable}
                  label="Co-applicant available"
                  onChange={(c) => patch({ coApplicantAvailable: c })}
                />
                <CheckboxField
                  checked={form.collateralAvailable}
                  label="Collateral available"
                  onChange={(c) => patch({ collateralAvailable: c })}
                />
              </div>
            </div>
          ) : null}

          {step === 5 ? (
            <div className="grid gap-4">
              <CardTitle>Step 5 — Calculate &amp; Review</CardTitle>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-muted p-4">
                  <p className="text-xs text-muted-foreground">Total Education Cost</p>
                  <p className="mt-1 text-xl font-semibold">
                    {formatCurrency(previewSummary.totalEducationCost, form.currency)}
                  </p>
                </div>
                <div className="rounded-2xl bg-muted p-4">
                  <p className="text-xs text-muted-foreground">Available Funds</p>
                  <p className="mt-1 text-xl font-semibold text-[var(--fy-text)]">
                    {formatCurrency(previewSummary.totalAvailableFunds, form.currency)}
                  </p>
                </div>
                <div className="rounded-2xl bg-[var(--fy-soft)] p-4">
                  <p className="text-xs text-[var(--fy-text)]">Funding Gap</p>
                  <p className="mt-1 text-xl font-semibold">
                    {formatCurrency(previewSummary.fundingGap, form.currency)}
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Save this calculation to inspect full donut &amp; repayment charts, year-wise
                schedules, and sync with your Dashboard Funding Progress.
              </p>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="fy-ghost fy-focus inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium disabled:opacity-45"
            >
              <ArrowLeft className="h-4 w-4" />
              Previous
            </button>
            {step < 5 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(5, s + 1))}
                className="fy-primary fy-focus inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium"
              >
                Next
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSaveAndCalculate}
                className="fy-primary fy-focus inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium"
              >
                <Calculator className="h-4 w-4" />
                Save &amp; View Results
              </button>
            )}
          </div>
        </Card>

        {/* Live Calculation Preview Sidebar */}
        <Card className="fy-swirl h-fit">
          <h2 className="text-base font-semibold">Live Estimate ({form.currency})</h2>
          <p className="mt-1 text-xs text-[#b9d4c3]">Updates instantaneously as you edit</p>

          <dl className="mt-4 grid gap-3 text-xs">
            <div className="flex justify-between">
              <dt className="text-[#b9d4c3]">Total Cost</dt>
              <dd className="font-semibold">
                {formatCurrency(previewSummary.totalEducationCost, form.currency)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#b9d4c3]">Available Funds</dt>
              <dd className="font-semibold">
                {formatCurrency(previewSummary.totalAvailableFunds, form.currency)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#b9d4c3]">Funding Gap</dt>
              <dd className="font-semibold">
                {formatCurrency(previewSummary.fundingGap, form.currency)}
              </dd>
            </div>
            {previewSummary.fundingSurplus > 0 ? (
              <div className="flex justify-between">
                <dt className="text-[#b9d4c3]">Funding Surplus</dt>
                <dd className="font-semibold">
                  {formatCurrency(previewSummary.fundingSurplus, form.currency)}
                </dd>
              </div>
            ) : null}
            <div className="border-t border-white/15 pt-2 flex justify-between">
              <dt className="text-[#b9d4c3]">Est. Monthly EMI</dt>
              <dd className="text-base font-bold">
                {formatCurrency(previewSummary.estimatedEmi, form.currency)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#b9d4c3]">Total Interest</dt>
              <dd className="font-semibold">
                {formatCurrency(previewSummary.totalInterest, form.currency)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#b9d4c3]">Processing Charges</dt>
              <dd className="font-semibold">
                {formatCurrency(previewSummary.processingCharges, form.currency)}
              </dd>
            </div>
          </dl>
        </Card>
      </div>
    </>
  );
}
