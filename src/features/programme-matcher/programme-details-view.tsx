"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRightLeft,
  Bookmark,
  BookmarkCheck,
  Calculator,
  Compass,
  MessageSquarePlus,
} from "lucide-react";
import {
  Avatar,
  Card,
  CardTitle,
  EmptyState,
  MagneticButton,
  PageHeader,
  SegmentedPills,
  StatusBadge,
} from "@/components/shared/ui-kit";
import { useCIPStore } from "@/store/cip-store";
import { convertCurrency, formatCurrency, formatDateValue } from "@/utils/format";

type DetailTab =
  | "overview"
  | "eligibility"
  | "fees"
  | "curriculum"
  | "scholarships"
  | "careers"
  | "immigration"
  | "documents";

export function ProgrammeDetailsView({ programmeId }: { programmeId: string }) {
  const router = useRouter();
  const {
    masterData,
    matchResults,
    shortlist,
    compareProgrammeIds,
    preferences,
    toggleShortlist,
    toggleCompareProgramme,
    transferToPrSimulator,
    transferToLoanCalculator,
    openBookingModal,
  } = useCIPStore();

  const [tab, setTab] = useState<DetailTab>("overview");

  const prog = masterData.programmes.find((p) => p.id === programmeId);
  const match = matchResults.find((m) => m.programmeId === programmeId);

  if (!prog || !match) {
    return (
      <EmptyState
        icon={Compass}
        title="Programme not found"
        description="This programme ID does not exist or may have been removed."
        action={
          <Link
            href="/programme-matcher/matches"
            className="fy-primary inline-flex h-10 items-center rounded-full px-5 text-sm font-medium"
          >
            Back to Matched Programmes
          </Link>
        }
      />
    );
  }

  const uni = masterData.universities.find((u) => u.id === prog.universityId);
  const country = masterData.countries.find((c) => c.id === prog.countryId);
  const province = masterData.provinces.find((pr) => pr.id === prog.provinceId);
  const city = masterData.cities.find((ct) => ct.id === prog.cityId);
  const level = masterData.studyLevels.find((sl) => sl.id === prog.studyLevelId);
  const cat = masterData.subjectCategories.find((sc) => sc.id === prog.subjectCategoryId);
  const tuition = masterData.tuitionFees.find((t) => t.id === prog.tuitionFeeId);
  const living = masterData.livingExpenses.find((l) => l.id === prog.livingExpenseId);
  const intakes = prog.intakeIds
    .map((id) => masterData.intakes.find((i) => i.id === id))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
  const scholarships = prog.scholarshipIds
    .map((id) => masterData.scholarships.find((s) => s.id === id))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
  const docs = prog.requiredDocumentIds
    .map((id) => masterData.documentRequirements.find((d) => d.id === id))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const isShortlisted = shortlist.some((s) => s.programmeId === prog.id);
  const isCompared = compareProgrammeIds.includes(prog.id);

  const dispCurr = preferences.preferredCurrency || match.displayCurrency;
  const appFeeDisp = tuition
    ? Math.round(convertCurrency(tuition.applicationFee, tuition.currencyCode, dispCurr, masterData.exchangeRates).value)
    : 0;

  return (
    <>
      <PageHeader
        title={prog.name}
        subtitle={`${uni?.name ?? "University"} · ${city?.name ?? ""}, ${province?.name ?? ""}, ${country?.name ?? ""}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Matched Programmes", href: "/programme-matcher/matches" },
          { label: uni?.shortName ?? "Details" },
        ]}
        actions={
          <>
            <MagneticButton variant="ghost" onClick={() => toggleShortlist(prog.id)}>
              {isShortlisted ? (
                <>
                  <BookmarkCheck className="h-4 w-4" />
                  Shortlisted
                </>
              ) : (
                <>
                  <Bookmark className="h-4 w-4" />
                  Shortlist
                </>
              )}
            </MagneticButton>
            <MagneticButton
              variant="primary"
              onClick={() => {
                transferToLoanCalculator(prog.id);
                router.push("/education-loan/calculator");
              }}
            >
              <Calculator className="h-4 w-4" />
              Calculate Loan
            </MagneticButton>
          </>
        }
      />

      {/* Summary Banner */}
      <Card className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Avatar name={uni?.shortName ?? "UN"} tint="#cdeedb" size={54} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  tone={
                    match.eligibilityStatus === "Meets listed requirements"
                      ? "success"
                      : match.eligibilityStatus === "Requirements not met"
                        ? "danger"
                        : "warning"
                  }
                >
                  {match.eligibilityStatus}
                </StatusBadge>
                <StatusBadge tone="success">{match.compatibilityScore}% Profile Match</StatusBadge>
                <StatusBadge tone="neutral">{level?.name}</StatusBadge>
                <StatusBadge tone="neutral">{cat?.name}</StatusBadge>
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Duration: {prog.durationMonths} months · Admission Probability:{" "}
                <b>{match.admissionProbabilityLabel}</b>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => toggleCompareProgramme(prog.id)}
              className="fy-chip fy-focus inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium"
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              {isCompared ? "Remove from Compare" : "Add to Compare"}
            </button>
            <button
              type="button"
              onClick={() => {
                transferToPrSimulator(prog.id);
                router.push("/pr-simulator/new");
              }}
              className="fy-chip fy-focus inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium"
            >
              <Compass className="h-3.5 w-3.5" />
              Check PR Pathway
            </button>
            <button
              type="button"
              onClick={() =>
                openBookingModal({
                  category: "Programme Counselling",
                  relatedType: "programme",
                  relatedRecordId: prog.id,
                  relatedRecordLabel: prog.name,
                })
              }
              className="fy-chip fy-focus inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              Request Counselling
            </button>
          </div>
        </div>
      </Card>

      <div className="mb-4">
        <SegmentedPills<DetailTab>
          id="prog-detail-tabs"
          label="Programme detail tabs"
          value={tab}
          onChange={setTab}
          options={[
            { id: "overview", label: "Overview" },
            { id: "eligibility", label: "Eligibility" },
            { id: "fees", label: "Fees & Expenses" },
            { id: "curriculum", label: "Curriculum" },
            { id: "scholarships", label: "Scholarships" },
            { id: "careers", label: "Career Opportunities" },
            { id: "immigration", label: "Immigration Info" },
            { id: "documents", label: "Required Documents" },
          ]}
        />
      </div>

      <Card>
        {tab === "overview" ? (
          <div className="grid gap-5">
            <div>
              <CardTitle>Programme Overview (Demo Master Record)</CardTitle>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{prog.overview}</p>
            </div>

            <div>
              <h3 className="text-sm font-semibold">Match Score Breakdown (Weighted Demo Scoring)</h3>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {match.breakdown.map((b) => (
                  <div key={b.criterion} className="rounded-2xl bg-muted/65 p-3.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>
                        {b.criterion} ({b.weightPercent}%)
                      </span>
                      <span className="text-[var(--fy-text)]">
                        {b.weightedContribution}/{b.weightPercent}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-card">
                      <div
                        className="h-full rounded-full bg-[var(--fy-700)]"
                        style={{ width: `${b.scoreOutOf100}%` }}
                      />
                    </div>
                    <p className="mt-2 text-[11.5px] text-muted-foreground">{b.explanation}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold">Upcoming Intakes &amp; Deadlines</h3>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {intakes.map((i) => (
                  <div key={i.id} className="flex items-center justify-between rounded-xl bg-muted p-3 text-xs">
                    <div>
                      <p className="font-semibold">{i.label}</p>
                      <p className="text-muted-foreground">
                        Starts {formatDateValue(i.startDate, preferences.dateFormat)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-muted-foreground">Deadline</p>
                      <p className="font-semibold">
                        {formatDateValue(i.applicationDeadline, preferences.dateFormat)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {tab === "eligibility" ? (
          <div className="grid gap-4">
            <CardTitle>Student Eligibility Comparison</CardTitle>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="py-2.5 pr-3">Requirement</th>
                    <th className="py-2.5 px-3">Programme Requirement</th>
                    <th className="py-2.5 px-3">Student Qualification</th>
                    <th className="py-2.5 pl-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {match.eligibilityComparison.map((row) => (
                    <tr key={row.requirement}>
                      <td className="py-3 pr-3 font-medium">{row.requirement}</td>
                      <td className="py-3 px-3 text-muted-foreground">{row.programmeRequirement}</td>
                      <td className="py-3 px-3">{row.studentQualification}</td>
                      <td className="py-3 pl-3">
                        <StatusBadge
                          tone={
                            row.status === "Met"
                              ? "success"
                              : row.status === "Not Met"
                                ? "danger"
                                : "warning"
                          }
                        >
                          {row.status}
                        </StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {tab === "fees" ? (
          <div className="grid gap-4">
            <CardTitle>Tuition &amp; Estimated Living Expenses (Normalised to {match.displayCurrency})</CardTitle>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl bg-muted p-4">
                <p className="text-xs text-muted-foreground">Annual Tuition Fee</p>
                <p className="mt-1 text-xl font-semibold">
                  {formatCurrency(match.normalizedAnnualTuition, match.displayCurrency)}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Source: {tuition?.annualAmount.toLocaleString()} {tuition?.currencyCode}
                </p>
              </div>
              <div className="rounded-2xl bg-muted p-4">
                <p className="text-xs text-muted-foreground">Application Fee (One-time)</p>
                <p className="mt-1 text-xl font-semibold">
                  {formatCurrency(appFeeDisp, dispCurr)}
                </p>
              </div>
              <div className="rounded-2xl bg-muted p-4">
                <p className="text-xs text-muted-foreground">Estimated Annual Living</p>
                <p className="mt-1 text-xl font-semibold">
                  {formatCurrency(match.normalizedLivingCost, match.displayCurrency)}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Includes housing, food, transit, insurance ({living?.currencyCode})
                </p>
              </div>
              <div className="rounded-2xl bg-[var(--fy-soft)] p-4">
                <p className="text-xs text-[var(--fy-text)]">Est. Total First Year</p>
                <p className="mt-1 text-xl font-semibold">
                  {formatCurrency(
                    match.normalizedAnnualTuition + match.normalizedLivingCost + appFeeDisp,
                    match.displayCurrency,
                  )}
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {tab === "curriculum" ? (
          <div className="grid gap-3">
            <CardTitle>Curriculum Highlights</CardTitle>
            <ul className="grid gap-2 sm:grid-cols-2">
              {prog.curriculumHighlights.map((item) => (
                <li key={item} className="rounded-xl bg-muted p-3 text-sm font-medium">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {tab === "scholarships" ? (
          <div className="grid gap-3">
            <CardTitle>Available Demo Scholarships</CardTitle>
            {scholarships.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {scholarships.map((s) => (
                  <div key={s.id} className="rounded-2xl bg-muted p-4">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold">{s.name}</p>
                      <StatusBadge tone="info">{s.type}</StatusBadge>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-[var(--fy-text)]">
                      Up to {formatCurrency(s.maxAmount, s.currencyCode)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Illustrative merit guideline: {s.minPercentageRequired}%+ equivalent
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No partner scholarships listed for this programme.</p>
            )}
          </div>
        ) : null}

        {tab === "careers" ? (
          <div className="grid gap-3">
            <CardTitle>Career Opportunities</CardTitle>
            <ul className="grid gap-2 sm:grid-cols-3">
              {prog.careerOutcomes.map((roleName) => (
                <li key={roleName} className="rounded-xl bg-muted p-3 text-sm font-semibold">
                  {roleName}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {tab === "immigration" ? (
          <div className="grid gap-4">
            <CardTitle>Post-Study &amp; Immigration Information</CardTitle>
            <p className="text-sm text-muted-foreground">{prog.immigrationNotes}</p>
            <div className="rounded-2xl bg-muted p-4 text-xs">
              <p className="font-semibold">
                {country?.name}: {country?.postStudyWorkSummary}
              </p>
              <p className="mt-1 text-muted-foreground">
                PGWP Eligible (Demo): {prog.pgwpEligibleDemo ? "Yes — eligible public DLI model" : "Not applicable / verify individually"}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => {
                  transferToPrSimulator(prog.id);
                  router.push("/pr-simulator/new");
                }}
                className="fy-primary fy-focus inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium"
              >
                <Compass className="h-4 w-4" />
                Simulate PR Pathway for This Programme
              </button>
            </div>
          </div>
        ) : null}

        {tab === "documents" ? (
          <div className="grid gap-3">
            <CardTitle>Required Application Documents</CardTitle>
            <ul className="grid gap-2 sm:grid-cols-2">
              {docs.map((d) => (
                <li key={d.id} className="rounded-xl bg-muted p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{d.name}</span>
                    <StatusBadge tone={d.mandatory ? "warning" : "neutral"}>
                      {d.mandatory ? "Mandatory" : "Optional"}
                    </StatusBadge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{d.description}</p>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Card>
    </>
  );
}
