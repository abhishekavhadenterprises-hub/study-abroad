"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowRightLeft,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  Compass,
  Calculator,
  Edit3,
  ExternalLink,
  Plus,
  Search,
  Trash2,
  Video,
} from "lucide-react";
import {
  ProgrammeAnalyticsBars,
  SemicircularGauge,
  type AnalyticsBarItem,
} from "@/components/charts/cip-charts";
import {
  Avatar,
  Card,
  CardTitle,
  ChipButton,
  ConfirmDialog,
  CountUp,
  EmptyState,
  MagneticButton,
  PageHeader,
  StatusBadge,
} from "@/components/shared/ui-kit";
import { cn } from "@/lib/utils";
import { DEFAULT_MATCHER_FILTERS, useCIPStore } from "@/store/cip-store";
import { formatCurrency, formatDateValue } from "@/utils/format";

export function DashboardView() {
  const router = useRouter();
  const {
    masterData,
    matchResults,
    shortlist,
    compareProgrammeIds,
    simulations,
    activeSimulationId,
    loanCalculations,
    activeLoanCalculationId,
    consultations,
    preferences,
    toggleShortlist,
    toggleCompareProgramme,
    transferToPrSimulator,
    transferToLoanCalculator,
    setMatcherFilters,
    openBookingModal,
    cancelConsultation,
    notifyToast,
  } = useCIPStore();

  const [analyticsDim, setAnalyticsDim] = useState<
    "country" | "level" | "eligibility" | "score" | "tuition"
  >("country");
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);

  const relevantMatches = useMemo(
    () => matchResults.filter((m) => m.eligibilityStatus !== "Requirements not met"),
    [matchResults],
  );

  const shortlistedDetails = useMemo(() => {
    return shortlist
      .map((entry) => {
        const prog = masterData.programmes.find((p) => p.id === entry.programmeId);
        const match = matchResults.find((m) => m.programmeId === entry.programmeId);
        const uni = masterData.universities.find((u) => u.id === prog?.universityId);
        const country = masterData.countries.find((c) => c.id === prog?.countryId);
        const intake = masterData.intakes.find((i) => i.id === prog?.intakeIds[0]);
        return prog && match && uni ? { entry, prog, match, uni, country, intake } : null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [masterData.countries, masterData.intakes, masterData.programmes, masterData.universities, matchResults, shortlist]);

  const shortlistedUniversityCount = useMemo(
    () => new Set(shortlistedDetails.map((s) => s.uni.id)).size,
    [shortlistedDetails],
  );

  const activeSim =
    simulations.find((s) => s.id === activeSimulationId) ?? simulations[0] ?? null;

  const activeLoan =
    loanCalculations.find((l) => l.id === activeLoanCalculationId) ?? loanCalculations[0] ?? null;

  const nextConsultation = useMemo(() => {
    return (
      consultations
        .filter((c) => c.status === "Scheduled" || c.status === "Rescheduled")
        .sort((a, b) => a.date.localeCompare(b.date))[0] ?? null
    );
  }, [consultations]);

  const nextCounsellor = nextConsultation
    ? masterData.counsellors.find((c) => c.id === nextConsultation.counsellorId)
    : undefined;

  const recommended = useMemo(() => {
    return matchResults.slice(0, 5).map((match) => {
      const prog = masterData.programmes.find((p) => p.id === match.programmeId)!;
      const uni = masterData.universities.find((u) => u.id === prog.universityId);
      const country = masterData.countries.find((c) => c.id === prog.countryId);
      const isShortlisted = shortlist.some((s) => s.programmeId === prog.id);
      return { match, prog, uni, country, isShortlisted };
    });
  }, [masterData.countries, masterData.programmes, masterData.universities, matchResults, shortlist]);

  // Analytics bars derived strictly from live matchResults & masterData
  const analyticsBars: AnalyticsBarItem[] = useMemo(() => {
    const kinds: ("dark" | "mid" | "light" | "plan")[] = ["dark", "mid", "light", "plan"];
    if (analyticsDim === "country") {
      return masterData.countries
        .filter((c) => c.active)
        .map((c, idx) => {
          const count = matchResults.filter((m) => {
            const p = masterData.programmes.find((x) => x.id === m.programmeId);
            return p?.countryId === c.id;
          }).length;
          return {
            key: c.id,
            shortLabel: c.code,
            fullLabel: c.name,
            value: count,
            count,
            kind: kinds[idx % kinds.length],
            filterPatch: { countryId: c.id },
          };
        });
    }
    if (analyticsDim === "level") {
      return masterData.studyLevels
        .filter((sl) => sl.active)
        .map((sl, idx) => {
          const count = matchResults.filter((m) => {
            const p = masterData.programmes.find((x) => x.id === m.programmeId);
            return p?.studyLevelId === sl.id;
          }).length;
          return {
            key: sl.id,
            shortLabel: sl.code,
            fullLabel: sl.name,
            value: count,
            count,
            kind: kinds[idx % kinds.length],
            filterPatch: { studyLevelId: sl.id },
          };
        });
    }
    if (analyticsDim === "eligibility") {
      const statuses = [
        { k: "Meets listed requirements", short: "Met" },
        { k: "Requires counsellor review", short: "Review" },
        { k: "Additional information required", short: "Info" },
        { k: "Requirements not met", short: "Not Met" },
      ];
      return statuses.map((s, idx) => {
        const count = matchResults.filter((m) => m.eligibilityStatus === s.k).length;
        return {
          key: s.k,
          shortLabel: s.short,
          fullLabel: s.k,
          value: count,
          count,
          kind: kinds[idx % kinds.length],
          filterPatch: { eligibility: s.k },
        };
      });
    }
    if (analyticsDim === "score") {
      const buckets = [
        { key: "80", short: "80%+", full: "Match 80%+", min: 80, max: 100 },
        { key: "65", short: "65–79", full: "Match 65–79%", min: 65, max: 79 },
        { key: "50", short: "50–64", full: "Match 50–64%", min: 50, max: 64 },
        { key: "0", short: "<50%", full: "Below 50%", min: 0, max: 49 },
      ];
      return buckets.map((b, idx) => {
        const count = matchResults.filter(
          (m) => m.compatibilityScore >= b.min && m.compatibilityScore <= b.max,
        ).length;
        return {
          key: b.key,
          shortLabel: b.short,
          fullLabel: b.full,
          value: count,
          count,
          kind: kinds[idx % kinds.length],
          filterPatch: { minScore: b.min },
        };
      });
    }
    // tuition ranges
    const tBuckets = [
      { key: "t1", short: "<20k", full: "Under 20k", max: 20000 },
      { key: "t2", short: "20-35k", full: "Up to 35k", max: 35000 },
      { key: "t3", short: "35-45k", full: "Up to 45k", max: 45000 },
      { key: "t4", short: "45k+", full: "All Tuition", max: 200000 },
    ];
    return tBuckets.map((b, idx) => {
      const count = matchResults.filter((m) => m.normalizedAnnualTuition <= b.max).length;
      return {
        key: b.key,
        shortLabel: b.short,
        fullLabel: b.full,
        value: count,
        count,
        kind: kinds[idx % kinds.length],
        filterPatch: { maxTuition: b.max },
      };
    });
  }, [analyticsDim, masterData.countries, masterData.programmes, masterData.studyLevels, matchResults]);

  const simProg = activeSim
    ? masterData.programmes.find((p) => p.id === activeSim.input.programmeId)
    : undefined;
  const simCountry = activeSim
    ? masterData.countries.find((c) => c.id === activeSim.input.destinationCountryId)
    : undefined;
  const simProvince = activeSim
    ? masterData.provinces.find((pr) => pr.id === activeSim.input.provinceId)
    : undefined;

  const loanProg = activeLoan
    ? masterData.programmes.find((p) => p.id === activeLoan.input.programmeId)
    : undefined;

  const loanPercentOfCost =
    activeLoan && activeLoan.summary.totalEducationCost > 0
      ? Math.min(
          100 - activeLoan.summary.fundingPercentageCapped,
          Math.round(
            (activeLoan.summary.proposedLoanAmount / activeLoan.summary.totalEducationCost) * 100,
          ),
        )
      : 0;

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Plan your international education journey."
        actions={
          <>
            <MagneticButton
              variant="primary"
              onClick={() => router.push("/programme-matcher/find")}
            >
              <Search className="h-4 w-4" />
              Find Programme
            </MagneticButton>
            <MagneticButton
              variant="ghost"
              onClick={() => openBookingModal({ category: "Programme Counselling" })}
            >
              <Plus className="h-4 w-4" />
              Book Consultation
            </MagneticButton>
          </>
        }
      />

      <div className="fy-grid">
        {/* CARD 1 — MATCHED PROGRAMMES */}
        <Card area="s1" lift className="fy-hero flex min-h-[154px] flex-col xl:min-h-[168px]">
          <div className="flex items-start justify-between gap-2.5">
            <h2 className="text-[14.5px] font-medium tracking-[-0.015em] sm:text-[16px]">
              Matched Programmes
            </h2>
            <Link
              href="/programme-matcher/matches"
              aria-label="Open Matched Programmes"
              className="fy-focus grid h-8 w-8 flex-none place-items-center rounded-full bg-[#f1f8f3] text-[var(--fy-950)] transition-transform duration-300 hover:rotate-45 sm:h-9 sm:w-9"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <p className="mb-1.5 mt-auto pt-3 text-[38px] font-semibold leading-none tracking-[-0.04em] sm:text-[46px]">
            <CountUp value={relevantMatches.length} />
          </p>
          <p className="text-[12px] text-[#b9e6cb]">
            Out of {matchResults.length} active programmes evaluated
          </p>
        </Card>

        {/* CARD 2 — SHORTLISTED PROGRAMMES */}
        <Card area="s2" lift className="flex min-h-[154px] flex-col xl:min-h-[168px]">
          <div className="flex items-start justify-between gap-2.5">
            <h2 className="text-[14.5px] font-medium tracking-[-0.015em] sm:text-[16px]">
              Shortlisted Programmes
            </h2>
            <Link
              href="/programme-matcher/shortlist"
              aria-label="Open My Shortlist"
              className="fy-focus grid h-8 w-8 flex-none place-items-center rounded-full shadow-[inset_0_0_0_1.5px_currentColor] transition-transform duration-300 hover:rotate-45 hover:bg-foreground hover:text-card sm:h-9 sm:w-9"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <p className="mb-1.5 mt-auto pt-3 text-[38px] font-semibold leading-none tracking-[-0.04em] sm:text-[46px]">
            <CountUp value={shortlist.length} />
          </p>
          <p className="text-[12px] text-muted-foreground">
            Across {shortlistedUniversityCount}{" "}
            {shortlistedUniversityCount === 1 ? "university" : "universities"}
          </p>
        </Card>

        {/* CARD 3 — ESTIMATED CRS SCORE */}
        <Card area="s3" lift className="flex min-h-[154px] flex-col xl:min-h-[168px]">
          <div className="flex items-start justify-between gap-2.5">
            <h2 className="text-[14.5px] font-medium tracking-[-0.015em] sm:text-[16px]">
              Estimated CRS Score
            </h2>
            <Link
              href={activeSim ? "/pr-simulator/results" : "/pr-simulator/new"}
              aria-label={activeSim ? "Open Simulation Results" : "Run PR Simulation"}
              className="fy-focus grid h-8 w-8 flex-none place-items-center rounded-full shadow-[inset_0_0_0_1.5px_currentColor] transition-transform duration-300 hover:rotate-45 hover:bg-foreground hover:text-card sm:h-9 sm:w-9"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          {activeSim && activeSim.supported && activeSim.estimatedCrsScore !== null ? (
            <>
              <p className="mb-1.5 mt-auto pt-3 text-[38px] font-semibold leading-none tracking-[-0.04em] sm:text-[46px]">
                <CountUp value={activeSim.estimatedCrsScore} />
              </p>
              <p className="truncate text-[12px] text-[var(--fy-text)]">
                {activeSim.scenarioName} (Demo)
              </p>
            </>
          ) : (
            <div className="mt-auto pt-3">
              <p className="text-sm font-medium text-muted-foreground">
                {activeSim ? activeSim.status : "No simulation saved"}
              </p>
              <Link
                href="/pr-simulator/new"
                className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--fy-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--fy-text)] hover:brightness-95"
              >
                Run Simulation
              </Link>
            </div>
          )}
        </Card>

        {/* CARD 4 — FUNDING GAP */}
        <Card area="s4" lift className="flex min-h-[154px] flex-col xl:min-h-[168px]">
          <div className="flex items-start justify-between gap-2.5">
            <h2 className="text-[14.5px] font-medium tracking-[-0.015em] sm:text-[16px]">
              Funding Gap
            </h2>
            <Link
              href={activeLoan ? "/education-loan/results" : "/education-loan/calculator"}
              aria-label={activeLoan ? "Open Loan Calculation" : "Calculate Funding"}
              className="fy-focus grid h-8 w-8 flex-none place-items-center rounded-full shadow-[inset_0_0_0_1.5px_currentColor] transition-transform duration-300 hover:rotate-45 hover:bg-foreground hover:text-card sm:h-9 sm:w-9"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          {activeLoan ? (
            <>
              <p className="mb-1.5 mt-auto pt-3 text-[28px] font-semibold leading-none tracking-[-0.03em] sm:text-[32px]">
                {formatCurrency(activeLoan.summary.fundingGap, activeLoan.input.currency)}
              </p>
              <p className="truncate text-[12px] text-muted-foreground">
                {activeLoan.input.currency} · {loanProg?.name ?? activeLoan.calculationName}
              </p>
            </>
          ) : (
            <div className="mt-auto pt-3">
              <p className="text-sm font-medium text-muted-foreground">No funding plan saved</p>
              <Link
                href="/education-loan/calculator"
                className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--fy-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--fy-text)]"
              >
                Calculate Funding
              </Link>
            </div>
          )}
        </Card>

        {/* PROGRAMME MATCH ANALYTICS */}
        <ProgrammeAnalyticsBars
          dimension={analyticsDim}
          onDimensionChange={setAnalyticsDim}
          bars={analyticsBars}
          onBarSelect={(bar) => {
            setMatcherFilters({
              ...DEFAULT_MATCHER_FILTERS,
              ...bar.filterPatch,
            });
            router.push("/programme-matcher/matches");
          }}
        />

        {/* UPCOMING COUNSELLING */}
        <Card area="re" className="flex flex-col" label="Upcoming Counselling">
          <div className="flex items-center justify-between gap-2">
            <CardTitle>Upcoming Counselling</CardTitle>
            <Link
              href="/consultations"
              className="text-xs font-semibold text-[var(--fy-text)] hover:underline"
            >
              All
            </Link>
          </div>

          {nextConsultation ? (
            <div className="mt-4 flex flex-1 flex-col">
              <div className="flex items-center justify-between gap-2">
                <StatusBadge tone="success">{nextConsultation.status}</StatusBadge>
                <span className="text-xs font-medium text-muted-foreground">
                  {nextConsultation.meetingMode}
                </span>
              </div>
              <p className="mt-3 text-[18px] font-semibold leading-snug tracking-[-0.02em] text-[var(--fy-text)]">
                {nextCounsellor?.name ?? "Assigned Counsellor"}
              </p>
              <p className="text-xs font-medium text-muted-foreground">
                {nextConsultation.category}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                {formatDateValue(nextConsultation.date, preferences.dateFormat)} ·{" "}
                {nextConsultation.startTime}–{nextConsultation.endTime}
              </p>
              <p className="text-[11px] text-[var(--fy-faint)]">{nextConsultation.timezone}</p>

              <div className="mt-auto grid gap-2 pt-4">
                {nextConsultation.meetingMode === "Video Call" ? (
                  <button
                    type="button"
                    onClick={() =>
                      notifyToast(
                        `Opening simulated video room with ${nextCounsellor?.name ?? "Counsellor"}`,
                        "info",
                      )
                    }
                    className="fy-primary fy-focus inline-flex h-10 w-full items-center justify-center gap-2 rounded-full text-sm font-medium"
                  >
                    <Video className="h-4 w-4" />
                    Join Meeting
                  </button>
                ) : null}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      openBookingModal({ rescheduleAppointmentId: nextConsultation.id })
                    }
                    className="fy-ghost fy-focus h-9 rounded-full text-xs font-semibold"
                  >
                    Reschedule
                  </button>
                  <button
                    type="button"
                    onClick={() => setCancelTargetId(nextConsultation.id)}
                    className="fy-focus h-9 rounded-full bg-[var(--fy-rose-bg)] text-xs font-semibold text-[var(--fy-rose)]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-1 flex-col justify-between gap-4">
              <p className="text-sm text-muted-foreground">
                No upcoming consultations booked. Schedule a 1-on-1 session with an advisor.
              </p>
              <button
                type="button"
                onClick={() => openBookingModal({ category: "Programme Counselling" })}
                className="fy-primary fy-focus inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-medium"
              >
                <CalendarDays className="h-4 w-4" />
                Book Consultation
              </button>
            </div>
          )}
        </Card>

        {/* SIDE COLUMN: RECOMMENDED PROGRAMMES + PR PATHWAY SUMMARY */}
        <div className="fy-side">
          <Card area="pr" className="fy-grow flex flex-col" label="Recommended Programmes">
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Recommended Programmes</CardTitle>
              <Link
                href="/programme-matcher/matches"
                className="text-xs font-semibold text-[var(--fy-text)] hover:underline"
              >
                View All
              </Link>
            </div>

            <ul className="fy-scroll mt-3.5 grid max-h-[280px] gap-3 overflow-y-auto pr-1">
              {recommended.map(({ match, prog, uni, country, isShortlisted }) => {
                const compared = compareProgrammeIds.includes(prog.id);
                return (
                  <li
                    key={prog.id}
                    className="flex items-start gap-3 rounded-2xl bg-muted/65 p-2.5 transition-colors hover:bg-muted"
                  >
                    <Avatar name={uni?.shortName ?? "UN"} tint="#cdeedb" size={38} />
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/programme-matcher/${prog.id}`}
                        className="block truncate text-[13.5px] font-semibold hover:underline"
                      >
                        {prog.name}
                      </Link>
                      <p className="truncate text-xs text-muted-foreground">
                        {uni?.name} · {country?.name}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11.5px]">
                        <span className="font-semibold text-foreground">
                          {formatCurrency(match.normalizedAnnualTuition, match.displayCurrency)}/yr
                        </span>
                        <StatusBadge tone="success">{match.compatibilityScore}% match</StatusBadge>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <button
                        type="button"
                        aria-label={isShortlisted ? "Remove from Shortlist" : "Add to Shortlist"}
                        onClick={() => toggleShortlist(prog.id)}
                        className={cn(
                          "fy-focus grid h-7 w-7 place-items-center rounded-full",
                          isShortlisted
                            ? "bg-[var(--fy-soft)] text-[var(--fy-700)]"
                            : "bg-card text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {isShortlisted ? (
                          <BookmarkCheck className="h-3.5 w-3.5" />
                        ) : (
                          <Bookmark className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label={compared ? "Remove from Compare" : "Add to Compare"}
                        onClick={() => toggleCompareProgramme(prog.id)}
                        className={cn(
                          "fy-focus grid h-7 w-7 place-items-center rounded-full",
                          compared
                            ? "bg-[var(--fy-700)] text-white"
                            : "bg-card text-muted-foreground hover:text-foreground",
                        )}
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>

          {/* PR PATHWAY SUMMARY (DARK GREEN SWIRL CARD) */}
          <section
            style={{ gridArea: "tr" }}
            aria-label="PR Pathway Summary"
            className="fy-swirl flex min-h-[210px] flex-col rounded-[20px] p-[18px] shadow-[var(--fy-shadow)] sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[18px] font-medium tracking-[-0.02em]">PR Pathway Summary</h2>
              {activeSim ? (
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
                  {activeSim.status}
                </span>
              ) : null}
            </div>

            {activeSim ? (
              <div className="mt-3 flex flex-1 flex-col">
                <p className="text-xs text-[#b9d4c3]">
                  {simCountry?.name ?? "Canada"} · {simProvince?.name ?? "Province"}
                </p>
                <p className="mt-0.5 truncate text-sm font-semibold">{simProg?.name ?? activeSim.scenarioName}</p>
                <div className="mt-3 flex items-baseline gap-3">
                  <span className="text-3xl font-semibold tracking-[-0.03em]">
                    {activeSim.supported && activeSim.estimatedCrsScore !== null
                      ? activeSim.estimatedCrsScore
                      : "N/A"}
                  </span>
                  <span className="text-xs text-[#b9d4c3]">
                    {activeSim.supported ? "Illustrative CRS (Demo)" : "Destination unsupported"}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#b9d4c3]">
                  Updated {formatDateValue(activeSim.updatedAt, preferences.dateFormat)}
                </p>

                <div className="mt-auto grid grid-cols-3 gap-2 pt-4">
                  <Link
                    href="/pr-simulator/new"
                    className="rounded-full bg-[var(--fy-800)] py-2 text-center text-[11.5px] font-semibold transition-colors hover:bg-[var(--fy-700)]"
                  >
                    Run New
                  </Link>
                  <Link
                    href="/pr-simulator/results"
                    className="rounded-full bg-[#eef6f1] py-2 text-center text-[11.5px] font-semibold text-[#071a10]"
                  >
                    View Pathway
                  </Link>
                  <Link
                    href="/pr-simulator/compare"
                    className="rounded-full bg-[var(--fy-800)] py-2 text-center text-[11.5px] font-semibold transition-colors hover:bg-[var(--fy-700)]"
                  >
                    Compare
                  </Link>
                </div>
              </div>
            ) : (
              <div className="mt-4 flex flex-1 flex-col justify-between">
                <p className="text-sm text-[#b9d4c3]">
                  Run an illustrative Study-to-PR simulation to explore pathways.
                </p>
                <Link
                  href="/pr-simulator/new"
                  className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#eef6f1] text-sm font-semibold text-[#071a10]"
                >
                  <Compass className="h-4 w-4" />
                  Run Simulation
                </Link>
              </div>
            )}
          </section>
        </div>

        {/* SHORTLISTED UNIVERSITIES */}
        <Card area="tm" label="Shortlisted Universities">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>Shortlisted Universities</CardTitle>
            <div className="flex items-center gap-2">
              <ChipButton
                icon={ArrowRightLeft}
                onClick={() => router.push("/programme-matcher/compare")}
              >
                Compare ({compareProgrammeIds.length})
              </ChipButton>
              <ChipButton
                icon={ExternalLink}
                onClick={() => router.push("/programme-matcher/shortlist")}
              >
                Manage Shortlist
              </ChipButton>
            </div>
          </div>

          {shortlistedDetails.length > 0 ? (
            <ul className="mt-4 grid gap-3">
              {shortlistedDetails.slice(0, 4).map(({ prog, match, uni, country, intake }) => (
                <li
                  key={prog.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/65 p-3"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar name={uni.shortName} tint="#cdeedb" size={40} />
                    <div className="min-w-0">
                      <Link
                        href={`/programme-matcher/${prog.id}`}
                        className="block truncate text-sm font-semibold hover:underline"
                      >
                        {prog.name}
                      </Link>
                      <p className="truncate text-xs text-muted-foreground">
                        {uni.name} · {country?.name} · {intake?.label ?? "Upcoming"}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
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
                        <span className="font-semibold">
                          {formatCurrency(match.normalizedAnnualTuition, match.displayCurrency)}/yr
                        </span>
                        <span className="text-[var(--fy-text)] font-semibold">
                          {match.compatibilityScore}% match
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        transferToPrSimulator(prog.id);
                        router.push("/pr-simulator/new");
                      }}
                      className="fy-chip fy-focus rounded-full px-3 py-1.5 text-xs font-medium"
                    >
                      Check PR
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        transferToLoanCalculator(prog.id);
                        router.push("/education-loan/calculator");
                      }}
                      className="fy-chip fy-focus rounded-full px-3 py-1.5 text-xs font-medium"
                    >
                      Calculate Loan
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCompareProgramme(prog.id)}
                      className="fy-chip fy-focus rounded-full px-3 py-1.5 text-xs font-medium"
                    >
                      {compareProgrammeIds.includes(prog.id) ? "In Compare" : "Compare"}
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${prog.name} from shortlist`}
                      onClick={() => toggleShortlist(prog.id)}
                      className="fy-focus grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-[var(--fy-rose-bg)] hover:text-[var(--fy-rose)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4">
              <EmptyState
                icon={Bookmark}
                title="No shortlisted programmes yet"
                description="Explore matched programmes and shortlist your preferred universities to compare funding and PR options here."
                action={
                  <Link
                    href="/programme-matcher/matches"
                    className="fy-primary inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium"
                  >
                    Explore Programmes
                  </Link>
                }
              />
            </div>
          )}
        </Card>

        {/* EDUCATION FUNDING PROGRESS */}
        <Card area="pg" className="flex flex-col" label="Education Funding Progress">
          <div className="flex items-center justify-between gap-2">
            <CardTitle>Education Funding Progress</CardTitle>
            <ChipButton
              icon={Edit3}
              onClick={() => router.push("/education-loan/calculator")}
            >
              Edit Calculation
            </ChipButton>
          </div>

          {activeLoan ? (
            <>
              <SemicircularGauge
                percentageCapped={activeLoan.summary.fundingPercentageCapped}
                secondaryPercent={loanPercentOfCost}
                label={
                  activeLoan.summary.fundingSurplus > 0
                    ? "Fully Funded"
                    : "Available Funds"
                }
              />

              <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-muted p-2.5">
                  <p className="text-muted-foreground">Total Cost</p>
                  <p className="mt-0.5 text-sm font-semibold">
                    {formatCurrency(activeLoan.summary.totalEducationCost, activeLoan.input.currency)}
                  </p>
                </div>
                <div className="rounded-xl bg-muted p-2.5">
                  <p className="text-muted-foreground">Available Funds</p>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--fy-text)]">
                    {formatCurrency(activeLoan.summary.totalAvailableFunds, activeLoan.input.currency)}
                  </p>
                </div>
                <div className="rounded-xl bg-muted p-2.5">
                  <p className="text-muted-foreground">Funding Gap</p>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--fy-rose)]">
                    {formatCurrency(activeLoan.summary.fundingGap, activeLoan.input.currency)}
                  </p>
                </div>
                <div className="rounded-xl bg-muted p-2.5">
                  <p className="text-muted-foreground">
                    {activeLoan.summary.fundingSurplus > 0 ? "Surplus" : "Est. Monthly EMI"}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold">
                    {activeLoan.summary.fundingSurplus > 0
                      ? formatCurrency(activeLoan.summary.fundingSurplus, activeLoan.input.currency)
                      : formatCurrency(activeLoan.summary.estimatedEmi, activeLoan.input.currency)}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="mt-4">
              <EmptyState
                icon={Calculator}
                title="No calculation selected"
                description="Calculate your tuition, living cost, funding gap, and EMI schedule."
                action={
                  <Link
                    href="/education-loan/calculator"
                    className="fy-primary inline-flex h-10 items-center rounded-full px-5 text-sm font-medium"
                  >
                    Open Calculator
                  </Link>
                }
              />
            </div>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={cancelTargetId !== null}
        title="Cancel Consultation?"
        description="Cancelling frees up the counsellor slot and sends a cancellation notification."
        confirmLabel="Cancel Appointment"
        danger
        onConfirm={() => {
          if (cancelTargetId) cancelConsultation(cancelTargetId);
          setCancelTargetId(null);
        }}
        onCancel={() => setCancelTargetId(null)}
      />
    </>
  );
}
