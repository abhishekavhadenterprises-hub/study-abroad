"use client";

import Link from "next/link";
import { Compass, RefreshCw } from "lucide-react";
import {
  Card,
  EmptyState,
  PageHeader,
  SelectInput,
  StatusBadge,
} from "@/components/shared/ui-kit";
import { buildLoanInputFromProfileAndProgramme, calculateLoanSummary } from "@/services/loan.service";
import { useCIPStore } from "@/store/cip-store";
import { formatCurrency } from "@/utils/format";

export function CompareScenariosView() {
  const {
    simulations,
    compareSimulationIds,
    toggleCompareSimulation,
    saveSimulation,
    masterData,
    profile,
  } = useCIPStore();

  const selected = simulations.filter((s) => compareSimulationIds.includes(s.id)).slice(0, 3);

  const tweakWorkAssumption = (id: string, nextYears: number) => {
    const src = simulations.find((s) => s.id === id);
    if (!src) return;
    saveSimulation(
      { ...src.input, projectedCanadianWorkYears: nextYears },
      src.id,
    );
  };

  return (
    <>
      <PageHeader
        title="Compare PR Scenarios"
        subtitle="Compare up to three saved Study-to-PR scenarios, distinguishing actual student facts from future assumptions."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Saved Scenarios", href: "/pr-simulator/saved" },
          { label: "Compare Scenarios" },
        ]}
      />

      <Card className="mb-4">
        <p className="mb-2 text-xs font-semibold text-muted-foreground">
          Select up to 3 scenarios to compare:
        </p>
        <div className="flex flex-wrap gap-2">
          {simulations.map((s) => {
            const on = compareSimulationIds.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => toggleCompareSimulation(s.id)}
                className={`fy-focus rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  on
                    ? "fy-primary text-[#f2f8f4]"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {s.scenarioName}
              </button>
            );
          })}
        </div>
      </Card>

      {selected.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No scenarios selected"
          description="Select 1–3 scenarios above or create a new simulation."
          action={
            <Link
              href="/pr-simulator/new"
              className="fy-primary inline-flex h-10 items-center rounded-full px-5 text-sm font-medium"
            >
              New Simulation
            </Link>
          }
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="w-52 py-3 pr-4 text-xs uppercase text-muted-foreground">Attribute</th>
                {selected.map((s) => (
                  <th key={s.id} className="min-w-[210px] py-3 px-3">
                    <p className="text-sm font-semibold">{s.scenarioName}</p>
                    <StatusBadge tone={s.supported ? "success" : "warning"} className="mt-1">
                      {s.status}
                    </StatusBadge>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs sm:text-sm">
              <tr>
                <td className="py-3 pr-4 font-medium text-muted-foreground">Programme</td>
                {selected.map((s) => (
                  <td key={s.id} className="py-3 px-3 font-medium">
                    {masterData.programmes.find((p) => p.id === s.input.programmeId)?.name ?? "—"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-muted-foreground">University &amp; Province</td>
                {selected.map((s) => {
                  const u = masterData.universities.find((x) => x.id === s.input.universityId);
                  const pr = masterData.provinces.find((x) => x.id === s.input.provinceId);
                  return (
                    <td key={s.id} className="py-3 px-3">
                      {u?.name} ({pr?.code})
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-muted-foreground">Study Duration</td>
                {selected.map((s) => (
                  <td key={s.id} className="py-3 px-3">
                    {s.input.durationMonths} months
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-muted-foreground">Est. Study Cost</td>
                {selected.map((s) => {
                  const prog = masterData.programmes.find((p) => p.id === s.input.programmeId);
                  const l = calculateLoanSummary(
                    buildLoanInputFromProfileAndProgramme(profile, masterData, prog),
                    masterData,
                  );
                  return (
                    <td key={s.id} className="py-3 px-3 font-semibold">
                      {formatCurrency(l.totalEducationCost, profile.financialCurrency || "CAD")}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-muted-foreground">
                  Language (Profile / Assumed)
                </td>
                {selected.map((s) => (
                  <td key={s.id} className="py-3 px-3">
                    {s.input.languageTestCode} ({s.input.listening}/{s.input.reading}/
                    {s.input.writing}/{s.input.speaking})
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-muted-foreground">
                  Canadian Work Assumption (Quick Adjust)
                </td>
                {selected.map((s) => (
                  <td key={s.id} className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      <SelectInput
                        aria-label={`Projected Canadian work years for ${s.scenarioName}`}
                        value={s.input.projectedCanadianWorkYears}
                        onChange={(e) => tweakWorkAssumption(s.id, Number(e.target.value))}
                        className="h-9 w-40 text-xs font-semibold"
                      >
                        <option value={0}>0 yr (Assumption)</option>
                        <option value={1}>1 yr (Assumption)</option>
                        <option value={2}>2 yrs (Assumption)</option>
                        <option value={3}>3 yrs (Assumption)</option>
                      </SelectInput>
                      <RefreshCw className="h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                  </td>
                ))}
              </tr>
              <tr className="bg-[var(--fy-soft)]/35">
                <td className="py-3 pr-4 font-semibold">Estimated CRS Score (Demo)</td>
                {selected.map((s) => (
                  <td key={s.id} className="py-3 px-3 text-lg font-bold text-[var(--fy-text)]">
                    {s.supported && s.estimatedCrsScore !== null
                      ? s.estimatedCrsScore
                      : "Unavailable"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-muted-foreground">Potential Pathways</td>
                {selected.map((s) => (
                  <td key={s.id} className="py-3 px-3 text-xs">
                    {s.potentialPathways.join(" · ")}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-muted-foreground">Missing Requirements</td>
                {selected.map((s) => (
                  <td key={s.id} className="py-3 px-3 text-xs text-[var(--fy-amber)]">
                    {s.missingInformation.length ? s.missingInformation.join(", ") : "None"}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </Card>
      )}
    </>
  );
}
