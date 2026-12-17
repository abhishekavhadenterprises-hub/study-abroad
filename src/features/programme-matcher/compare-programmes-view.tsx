"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRightLeft, Plus, Trash2 } from "lucide-react";
import {
  Card,
  CheckboxField,
  EmptyState,
  PageHeader,
  SearchableSelect,
  StatusBadge,
} from "@/components/shared/ui-kit";
import { buildLoanInputFromProfileAndProgramme, calculateLoanSummary } from "@/services/loan.service";
import { useCIPStore } from "@/store/cip-store";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/utils/format";

export function CompareProgrammesView() {
  const {
    masterData,
    profile,
    matchResults,
    compareProgrammeIds,
    toggleCompareProgramme,
    removeCompareProgramme,
  } = useCIPStore();

  const [diffOnly, setDiffOnly] = useState(false);
  const [addProgId, setAddProgId] = useState("");

  const items = compareProgrammeIds
    .map((id) => {
      const prog = masterData.programmes.find((p) => p.id === id);
      const match = matchResults.find((m) => m.programmeId === id);
      if (!prog || !match) return null;
      const uni = masterData.universities.find((u) => u.id === prog.universityId);
      const country = masterData.countries.find((c) => c.id === prog.countryId);
      const elig = masterData.eligibilities.find((e) => e.id === prog.eligibilityId);
      const lang = masterData.languageRules.find((l) => l.id === prog.languageRuleId);
      const intake = masterData.intakes.find((i) => i.id === prog.intakeIds[0]);
      const loanInput = buildLoanInputFromProfileAndProgramme(profile, masterData, prog);
      const loanSummary = calculateLoanSummary(loanInput, masterData);
      return { prog, match, uni, country, elig, lang, intake, loanSummary, currency: loanInput.currency };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const rows: { label: string; values: string[] }[] = [
    { label: "University", values: items.map((x) => x.uni?.name ?? "—") },
    { label: "Country", values: items.map((x) => x.country?.name ?? "—") },
    { label: "Programme", values: items.map((x) => x.prog.name) },
    {
      label: "Annual Tuition",
      values: items.map((x) => formatCurrency(x.match.normalizedAnnualTuition, x.match.displayCurrency)),
    },
    {
      label: "Total Est. Study Cost",
      values: items.map((x) => formatCurrency(x.loanSummary.totalEducationCost, x.currency)),
    },
    {
      label: "Funding Gap",
      values: items.map((x) => formatCurrency(x.loanSummary.fundingGap, x.currency)),
    },
    { label: "Duration", values: items.map((x) => `${x.prog.durationMonths} months`) },
    { label: "Next Intake", values: items.map((x) => x.intake?.label ?? "—") },
    { label: "Eligibility Status", values: items.map((x) => x.match.eligibilityStatus) },
    { label: "Language Requirement", values: items.map((x) => `IELTS ${x.lang?.minOverall ?? 6.5}+`) },
    { label: "Academic Requirement", values: items.map((x) => `${x.elig?.minPercentage ?? 60}%+`) },
    { label: "Scholarships", values: items.map((x) => (x.prog.scholarshipIds.length ? `${x.prog.scholarshipIds.length} available` : "None listed")) },
    { label: "Match Score", values: items.map((x) => `${x.match.compatibilityScore}%`) },
    {
      label: "Potential Immigration Pathway",
      values: items.map((x) =>
        x.prog.pgwpEligibleDemo
          ? "Canada PGWP + Express Entry Demo"
          : x.country?.postStudyWorkSummary ?? "Consult Advisor",
      ),
    },
  ];

  const visibleRows = diffOnly
    ? rows.filter((r) => new Set(r.values).size > 1)
    : rows;

  const availableToAdd = masterData.programmes.filter(
    (p) => p.active && !compareProgrammeIds.includes(p.id),
  );

  return (
    <>
      <PageHeader
        title="Compare Programmes"
        subtitle="Compare up to three programmes side-by-side across academics, cost, funding gap, and post-study options."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Matched Programmes", href: "/programme-matcher/matches" },
          { label: "Compare Programmes" },
        ]}
      />

      <Card className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="w-full max-w-sm">
              <SearchableSelect
                value={addProgId}
                onChange={(val) => {
                  if (!val) return;
                  toggleCompareProgramme(val);
                  setAddProgId("");
                }}
                allowEmpty={false}
                placeholder={
                  compareProgrammeIds.length >= 3
                    ? "Max 3 programmes selected — remove one to add"
                    : "Add programme to compare..."
                }
                options={availableToAdd.map((p) => {
                  const u = masterData.universities.find((x) => x.id === p.universityId);
                  return { value: p.id, label: p.name, sub: u?.shortName };
                })}
              />
            </div>
            <Link
              href="/programme-matcher/matches"
              className="fy-ghost fy-focus inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
            >
              <Plus className="h-4 w-4" />
              Browse Matches
            </Link>
          </div>

          <CheckboxField
            checked={diffOnly}
            label="Show differences only"
            onChange={setDiffOnly}
          />
        </div>
      </Card>

      {items.length === 0 ? (
        <EmptyState
          icon={ArrowRightLeft}
          title="No programmes selected for comparison"
          description="Select 2 or 3 programmes from Matched Programmes or the dropdown above."
          action={
            <Link
              href="/programme-matcher/matches"
              className="fy-primary inline-flex h-10 items-center rounded-full px-5 text-sm font-medium"
            >
              Browse Matched Programmes
            </Link>
          }
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="w-52 py-3 pr-4 text-xs uppercase text-muted-foreground">
                  Comparison Attribute
                </th>
                {items.map(({ prog, uni }) => (
                  <th key={prog.id} className="min-w-[200px] py-3 px-3 align-top">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          href={`/programme-matcher/${prog.id}`}
                          className="text-sm font-semibold hover:underline"
                        >
                          {prog.name}
                        </Link>
                        <p className="text-xs font-normal text-muted-foreground">{uni?.name}</p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${prog.name}`}
                        onClick={() => removeCompareProgramme(prog.id)}
                        className="grid h-7 w-7 flex-none place-items-center rounded-full text-muted-foreground hover:bg-[var(--fy-rose-bg)] hover:text-[var(--fy-rose)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visibleRows.map((row) => {
                const differs = new Set(row.values).size > 1;
                return (
                  <tr
                    key={row.label}
                    className={cn(differs && "bg-[var(--fy-soft)]/35")}
                  >
                    <td className="py-3 pr-4 text-xs font-semibold text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <span>{row.label}</span>
                        {differs ? <StatusBadge tone="info">Differs</StatusBadge> : null}
                      </div>
                    </td>
                    {row.values.map((val, i) => (
                      <td key={i} className="py-3 px-3 text-sm font-medium">
                        {val}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </>
  );
}
