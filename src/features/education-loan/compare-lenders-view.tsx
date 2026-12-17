"use client";

import { useMemo, useState } from "react";
import { Building2 } from "lucide-react";
import {
  Card,
  CardTitle,
  EmptyState,
  FieldShell,
  NumberInput,
  PageHeader,
  SelectInput,
  StatusBadge,
} from "@/components/shared/ui-kit";
import { estimateSchemeOffer } from "@/services/loan.service";
import { useCIPStore } from "@/store/cip-store";
import { formatCurrency } from "@/utils/format";

export function CompareLendersView() {
  const { masterData, preferences, loanCalculations, activeLoanCalculationId, notifyToast } =
    useCIPStore();

  const activeLoan =
    loanCalculations.find((l) => l.id === activeLoanCalculationId) ?? loanCalculations[0];

  const [destCountryId, setDestCountryId] = useState(
    activeLoan?.input.destinationCountryId ?? "c-ca",
  );
  const [sourceCountry, setSourceCountry] = useState("IN");
  const [loanAmount, setLoanAmount] = useState(activeLoan?.input.desiredLoanAmount ?? 45000);
  const [maxRate, setMaxRate] = useState(15);
  const [tenureMonths, setTenureMonths] = useState(activeLoan?.input.loanTenureMonths ?? 84);
  const [collateralFilter, setCollateralFilter] = useState<"all" | "no" | "yes">("all");
  const [coAppFilter, setCoAppFilter] = useState<"all" | "no" | "yes">("all");
  const [selectedIds, setSelectedIds] = useState<string[]>(["ls-1", "ls-2", "ls-6"]);

  const displayCurrency = activeLoan?.input.currency || preferences.preferredCurrency || "CAD";

  const schemes = useMemo(() => {
    return masterData.loanSchemes
      .filter((s) => {
        if (!s.active) return false;
        if (destCountryId && !s.supportedDestinationCountryIds.includes(destCountryId)) return false;
        if (sourceCountry && !s.sourceCountryCodes.includes(sourceCountry)) return false;
        if (s.interestRatePercent > maxRate) return false;
        if (collateralFilter === "no" && s.collateralRequired) return false;
        if (collateralFilter === "yes" && !s.collateralRequired) return false;
        if (coAppFilter === "no" && s.coApplicantRequired) return false;
        if (coAppFilter === "yes" && !s.coApplicantRequired) return false;
        return true;
      })
      .map((s) => ({
        scheme: s,
        lender: masterData.lenders.find((l) => l.id === s.lenderId),
        estimate: estimateSchemeOffer(s, loanAmount, displayCurrency, tenureMonths, masterData),
      }));
  }, [coAppFilter, collateralFilter, destCountryId, displayCurrency, loanAmount, masterData, maxRate, sourceCountry, tenureMonths]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) {
        notifyToast("Compare up to 3 lender offers at once.", "error");
        return prev;
      }
      return [...prev, id];
    });
  };

  const compared = schemes.filter((s) => selectedIds.includes(s.scheme.id));

  return (
    <>
      <PageHeader
        title="Compare Education Lenders (Demo Offers)"
        subtitle="Fictional demo lender schemes for planning purposes only until verified lender integrations are connected."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Education Loan", href: "/education-loan/calculator" },
          { label: "Compare Lenders" },
        ]}
      />

      <Card className="mb-4">
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <FieldShell label="Source Country">
            <SelectInput value={sourceCountry} onChange={(e) => setSourceCountry(e.target.value)}>
              <option value="IN">India</option>
              <option value="CA">Canada</option>
              <option value="GB">United Kingdom</option>
              <option value="">All</option>
            </SelectInput>
          </FieldShell>
          <FieldShell label="Destination">
            <SelectInput value={destCountryId} onChange={(e) => setDestCountryId(e.target.value)}>
              <option value="">All</option>
              {masterData.countries.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </SelectInput>
          </FieldShell>
          <FieldShell label={`Loan Amount (${displayCurrency})`}>
            <NumberInput
              min={0}
              value={loanAmount}
              onChange={(e) => setLoanAmount(Number(e.target.value || 0))}
            />
          </FieldShell>
          <FieldShell label="Tenure (Months)">
            <NumberInput
              min={12}
              value={tenureMonths}
              onChange={(e) => setTenureMonths(Number(e.target.value || 12))}
            />
          </FieldShell>
          <FieldShell label="Max Rate (%)">
            <NumberInput
              min={0}
              max={25}
              step="0.5"
              value={maxRate}
              onChange={(e) => setMaxRate(Number(e.target.value || 0))}
            />
          </FieldShell>
          <FieldShell label="Collateral / Co-app">
            <SelectInput
              value={`${collateralFilter}|${coAppFilter}`}
              onChange={(e) => {
                const [col, co] = e.target.value.split("|") as [
                  "all" | "no" | "yes",
                  "all" | "no" | "yes",
                ];
                setCollateralFilter(col);
                setCoAppFilter(co);
              }}
            >
              <option value="all|all">Any Collateral / Co-app</option>
              <option value="no|all">Non-Collateral Only</option>
              <option value="yes|all">Secured (Collateral) Only</option>
              <option value="no|no">No Collateral &amp; No Co-applicant</option>
            </SelectInput>
          </FieldShell>
        </div>
      </Card>

      {compared.length > 0 ? (
        <Card className="mb-4 overflow-x-auto">
          <CardTitle className="mb-3">Side-by-Side Comparison ({compared.length}/3)</CardTitle>
          <table className="w-full min-w-[640px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="w-48 py-2.5 pr-3 text-xs uppercase text-muted-foreground">Feature</th>
                {compared.map(({ scheme, lender }) => (
                  <th key={scheme.id} className="py-2.5 px-3">
                    <p className="font-semibold">{lender?.name}</p>
                    <p className="text-xs font-normal text-muted-foreground">{scheme.name}</p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr>
                <td className="py-2.5 pr-3 text-muted-foreground">Interest Rate</td>
                {compared.map(({ scheme }) => (
                  <td key={scheme.id} className="py-2.5 px-3 font-semibold">
                    {scheme.interestRatePercent}% p.a.
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-3 text-muted-foreground">Max Scheme Cap</td>
                {compared.map(({ scheme, estimate }) => (
                  <td key={scheme.id} className="py-2.5 px-3">
                    {formatCurrency(estimate.maxLoanInDisplay, displayCurrency)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-3 text-muted-foreground">Processing Fee</td>
                {compared.map(({ scheme, estimate }) => (
                  <td key={scheme.id} className="py-2.5 px-3">
                    {scheme.processingFeePercent}% ({formatCurrency(estimate.processingFeeAmount, displayCurrency)})
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-3 text-muted-foreground">Collateral / Co-Applicant</td>
                {compared.map(({ scheme }) => (
                  <td key={scheme.id} className="py-2.5 px-3">
                    {scheme.collateralRequired ? "Collateral Req." : "Unsecured"} ·{" "}
                    {scheme.coApplicantRequired ? "Co-applicant Req." : "No Co-applicant"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-3 text-muted-foreground">Moratorium / Max Tenure</td>
                {compared.map(({ scheme }) => (
                  <td key={scheme.id} className="py-2.5 px-3">
                    {scheme.moratoriumMonths} mo · up to {scheme.maxTenureMonths} mo
                  </td>
                ))}
              </tr>
              <tr className="bg-[var(--fy-soft)]/35">
                <td className="py-2.5 pr-3 font-semibold">Est. Monthly EMI</td>
                {compared.map(({ scheme, estimate }) => (
                  <td key={scheme.id} className="py-2.5 px-3 font-bold text-[var(--fy-text)]">
                    {formatCurrency(estimate.estimatedEmi, displayCurrency)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-3 text-muted-foreground">Est. Total Repayment</td>
                {compared.map(({ scheme, estimate }) => (
                  <td key={scheme.id} className="py-2.5 px-3 font-medium">
                    {formatCurrency(estimate.estimatedTotalRepayment, displayCurrency)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </Card>
      ) : null}

      {schemes.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No demo lender schemes match your filters"
          description="Try raising the maximum interest rate or relaxing collateral / co-applicant filters."
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {schemes.map(({ scheme, lender, estimate }) => {
            const on = selectedIds.includes(scheme.id);
            return (
              <Card key={scheme.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">{lender?.name}</p>
                    <h3 className="text-sm font-semibold">{scheme.name}</h3>
                  </div>
                  <StatusBadge tone="info">{scheme.interestRatePercent}% p.a.</StatusBadge>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-muted p-2.5">
                    <span className="text-muted-foreground">Est. EMI</span>
                    <p className="font-semibold">
                      {formatCurrency(estimate.estimatedEmi, displayCurrency)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-muted p-2.5">
                    <span className="text-muted-foreground">Max Cap</span>
                    <p className="font-semibold">
                      {formatCurrency(estimate.maxLoanInDisplay, displayCurrency)}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[11px] text-muted-foreground">
                    {scheme.collateralRequired ? "Secured" : "Unsecured"} ·{" "}
                    {scheme.coApplicantRequired ? "Co-applicant" : "No co-applicant"}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleSelect(scheme.id)}
                    className={`fy-focus rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                      on ? "fy-primary text-[#f2f8f4]" : "fy-chip"
                    }`}
                  >
                    {on ? "Selected" : "Compare"}
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
