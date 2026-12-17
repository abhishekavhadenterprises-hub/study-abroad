"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowRightLeft,
  Bookmark,
  BookmarkCheck,
  Calculator,
  Compass,
  Filter,
  GraduationCap,
  LayoutGrid,
  List,
  MessageSquarePlus,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import {
  Avatar,
  Card,
  ChipButton,
  EmptyState,
  FieldShell,
  MagneticButton,
  NumberInput,
  PageHeader,
  PaginationBar,
  SelectInput,
  StatusBadge,
  TextInput,
} from "@/components/shared/ui-kit";
import { cn } from "@/lib/utils";
import { useCIPStore, type MatcherListFilters } from "@/store/cip-store";
import { formatCurrency, formatDateValue } from "@/utils/format";

const PAGE_SIZE = 9;

export function MatchedProgrammesView() {
  const router = useRouter();
  const {
    masterData,
    matchResults,
    matcherFilters,
    setMatcherFilters,
    resetMatcherFilters,
    matcherSearchInput,
    shortlist,
    compareProgrammeIds,
    toggleShortlist,
    toggleCompareProgramme,
    transferToPrSimulator,
    transferToLoanCalculator,
    openBookingModal,
    preferences,
  } = useCIPStore();

  const [keyword, setKeyword] = useState(matcherSearchInput.programmeQuery || "");
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [page, setPage] = useState(1);

  const enriched = useMemo(() => {
    return matchResults
      .map((match) => {
        const prog = masterData.programmes.find((p) => p.id === match.programmeId);
        if (!prog) return null;
        const uni = masterData.universities.find((u) => u.id === prog.universityId);
        const country = masterData.countries.find((c) => c.id === prog.countryId);
        const province = masterData.provinces.find((pr) => pr.id === prog.provinceId);
        const city = masterData.cities.find((ct) => ct.id === prog.cityId);
        const level = masterData.studyLevels.find((sl) => sl.id === prog.studyLevelId);
        const cat = masterData.subjectCategories.find((sc) => sc.id === prog.subjectCategoryId);
        const elig = masterData.eligibilities.find((e) => e.id === prog.eligibilityId);
        const langRule = masterData.languageRules.find((l) => l.id === prog.languageRuleId);
        const intakes = prog.intakeIds
          .map((id) => masterData.intakes.find((i) => i.id === id))
          .filter((x): x is NonNullable<typeof x> => Boolean(x));
        const scholarships = prog.scholarshipIds
          .map((id) => masterData.scholarships.find((s) => s.id === id))
          .filter((x): x is NonNullable<typeof x> => Boolean(x));

        return {
          match,
          prog,
          uni,
          country,
          province,
          city,
          level,
          cat,
          elig,
          langRule,
          intakes,
          scholarships,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [masterData, matchResults]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const list = enriched.filter(({ match, prog, uni, country, city }) => {
      if (q && !`${prog.name} ${uni?.name ?? ""} ${city?.name ?? ""} ${country?.name ?? ""}`.toLowerCase().includes(q)) {
        return false;
      }
      if (matcherFilters.countryId && prog.countryId !== matcherFilters.countryId) return false;
      if (matcherFilters.provinceId && prog.provinceId !== matcherFilters.provinceId) return false;
      if (matcherFilters.cityId && prog.cityId !== matcherFilters.cityId) return false;
      if (matcherFilters.universityId && prog.universityId !== matcherFilters.universityId) return false;
      if (matcherFilters.subjectCategoryId && prog.subjectCategoryId !== matcherFilters.subjectCategoryId) return false;
      if (matcherFilters.studyLevelId && prog.studyLevelId !== matcherFilters.studyLevelId) return false;
      if (matcherFilters.intakeId && !prog.intakeIds.includes(matcherFilters.intakeId)) return false;
      if (matcherFilters.eligibility && match.eligibilityStatus !== matcherFilters.eligibility) return false;
      if (matcherFilters.scholarshipOnly && prog.scholarshipIds.length === 0) return false;
      if (matcherFilters.minScore > 0 && match.compatibilityScore < matcherFilters.minScore) return false;
      if (matcherFilters.maxTuition !== "" && match.normalizedAnnualTuition > Number(matcherFilters.maxTuition)) {
        return false;
      }
      if (matcherFilters.maxDuration !== "" && prog.durationMonths > Number(matcherFilters.maxDuration)) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      switch (matcherFilters.sortBy) {
        case "lowest_tuition":
          return a.match.normalizedAnnualTuition - b.match.normalizedAnnualTuition;
        case "highest_tuition":
          return b.match.normalizedAnnualTuition - a.match.normalizedAnnualTuition;
        case "university_name":
          return (a.uni?.name ?? "").localeCompare(b.uni?.name ?? "");
        case "earliest_intake": {
          const da = a.intakes[0]?.startDate ?? "9999";
          const db = b.intakes[0]?.startDate ?? "9999";
          return da.localeCompare(db);
        }
        case "best_match":
        default:
          return b.match.compatibilityScore - a.match.compatibilityScore;
      }
    });
    return sorted;
  }, [enriched, keyword, matcherFilters]);

  const activeFilterCount = useMemo(() => {
    let c = keyword.trim() ? 1 : 0;
    if (matcherFilters.countryId) c++;
    if (matcherFilters.provinceId) c++;
    if (matcherFilters.cityId) c++;
    if (matcherFilters.universityId) c++;
    if (matcherFilters.subjectCategoryId) c++;
    if (matcherFilters.studyLevelId) c++;
    if (matcherFilters.intakeId) c++;
    if (matcherFilters.eligibility) c++;
    if (matcherFilters.scholarshipOnly) c++;
    if (matcherFilters.minScore > 0) c++;
    if (matcherFilters.maxTuition !== "") c++;
    if (matcherFilters.maxDuration !== "") c++;
    return c;
  }, [keyword, matcherFilters]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <>
      <PageHeader
        title="Matched Programmes"
        subtitle="Profile compatibility is computed transparently alongside mandatory eligibility checks. Not a live AI admission guarantee."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Programme Matcher" },
          { label: "Matched Programmes" },
        ]}
        actions={
          <>
            <MagneticButton
              variant="ghost"
              onClick={() => router.push("/programme-matcher/compare")}
            >
              <ArrowRightLeft className="h-4 w-4" />
              Compare ({compareProgrammeIds.length}/3)
            </MagneticButton>
            <MagneticButton
              variant="primary"
              onClick={() => router.push("/programme-matcher/find")}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Refine Wizard
            </MagneticButton>
          </>
        }
      />

      {/* Toolbar */}
      <Card className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <TextInput
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(1);
              }}
              placeholder="Search university, programme, city..."
              className="w-64 sm:w-72"
            />
            <ChipButton icon={Filter} onClick={() => setFiltersOpen((o) => !o)}>
              Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}
            </ChipButton>
            {activeFilterCount > 0 ? (
              <ChipButton
                icon={RotateCcw}
                onClick={() => {
                  setKeyword("");
                  resetMatcherFilters();
                  setPage(1);
                }}
              >
                Clear
              </ChipButton>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-medium text-muted-foreground">
              <b className="font-semibold text-foreground">{filtered.length}</b> results
            </span>
            <SelectInput
              aria-label="Sort programmes"
              value={matcherFilters.sortBy}
              onChange={(e) =>
                setMatcherFilters({
                  sortBy: e.target.value as MatcherListFilters["sortBy"],
                })
              }
              className="h-9 w-48 text-xs"
            >
              <option value="best_match">Sort: Best Match</option>
              <option value="lowest_tuition">Sort: Lowest Tuition Fees</option>
              <option value="highest_tuition">Sort: Highest Tuition Fees</option>
              <option value="earliest_intake">Sort: Earliest Intake</option>
              <option value="university_name">Sort: University Name</option>
            </SelectInput>

            <div className="inline-flex rounded-full bg-muted p-1">
              <button
                type="button"
                aria-label="Grid view"
                onClick={() => setMatcherFilters({ viewMode: "grid" })}
                className={cn(
                  "grid h-7 w-8 place-items-center rounded-full",
                  matcherFilters.viewMode === "grid" ? "bg-card shadow-sm" : "text-muted-foreground",
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="List view"
                onClick={() => setMatcherFilters({ viewMode: "list" })}
                className={cn(
                  "grid h-7 w-8 place-items-center rounded-full",
                  matcherFilters.viewMode === "list" ? "bg-card shadow-sm" : "text-muted-foreground",
                )}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {filtersOpen ? (
          <div className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <FieldShell label="Country">
              <SelectInput
                value={matcherFilters.countryId}
                onChange={(e) => {
                  setMatcherFilters({ countryId: e.target.value, provinceId: "", cityId: "" });
                  setPage(1);
                }}
              >
                <option value="">All Countries</option>
                {masterData.countries.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </SelectInput>
            </FieldShell>

            <FieldShell label="Province / State">
              <SelectInput
                value={matcherFilters.provinceId}
                onChange={(e) => {
                  setMatcherFilters({ provinceId: e.target.value, cityId: "" });
                  setPage(1);
                }}
              >
                <option value="">All Provinces</option>
                {masterData.provinces
                  .filter((p) => !matcherFilters.countryId || p.countryId === matcherFilters.countryId)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </SelectInput>
            </FieldShell>

            <FieldShell label="City">
              <SelectInput
                value={matcherFilters.cityId}
                onChange={(e) => {
                  setMatcherFilters({ cityId: e.target.value });
                  setPage(1);
                }}
              >
                <option value="">All Cities</option>
                {masterData.cities
                  .filter(
                    (c) =>
                      (!matcherFilters.countryId || c.countryId === matcherFilters.countryId) &&
                      (!matcherFilters.provinceId || c.provinceId === matcherFilters.provinceId),
                  )
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </SelectInput>
            </FieldShell>

            <FieldShell label="University">
              <SelectInput
                value={matcherFilters.universityId}
                onChange={(e) => {
                  setMatcherFilters({ universityId: e.target.value });
                  setPage(1);
                }}
              >
                <option value="">All Universities</option>
                {masterData.universities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </SelectInput>
            </FieldShell>

            <FieldShell label="Course Category">
              <SelectInput
                value={matcherFilters.subjectCategoryId}
                onChange={(e) => {
                  setMatcherFilters({ subjectCategoryId: e.target.value });
                  setPage(1);
                }}
              >
                <option value="">All Categories</option>
                {masterData.subjectCategories.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.name}
                  </option>
                ))}
              </SelectInput>
            </FieldShell>

            <FieldShell label="Study Level">
              <SelectInput
                value={matcherFilters.studyLevelId}
                onChange={(e) => {
                  setMatcherFilters({ studyLevelId: e.target.value });
                  setPage(1);
                }}
              >
                <option value="">All Study Levels</option>
                {masterData.studyLevels.map((sl) => (
                  <option key={sl.id} value={sl.id}>
                    {sl.name}
                  </option>
                ))}
              </SelectInput>
            </FieldShell>

            <FieldShell label="Intake">
              <SelectInput
                value={matcherFilters.intakeId}
                onChange={(e) => {
                  setMatcherFilters({ intakeId: e.target.value });
                  setPage(1);
                }}
              >
                <option value="">All Intakes</option>
                {masterData.intakes.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.label}
                  </option>
                ))}
              </SelectInput>
            </FieldShell>

            <FieldShell label="Eligibility Status">
              <SelectInput
                value={matcherFilters.eligibility}
                onChange={(e) => {
                  setMatcherFilters({ eligibility: e.target.value });
                  setPage(1);
                }}
              >
                <option value="">All Statuses</option>
                <option value="Meets listed requirements">Meets listed requirements</option>
                <option value="Requires counsellor review">Requires counsellor review</option>
                <option value="Additional information required">Additional information required</option>
                <option value="Requirements not met">Requirements not met</option>
              </SelectInput>
            </FieldShell>

            <FieldShell label="Max Annual Tuition">
              <NumberInput
                min={0}
                placeholder="No cap"
                value={matcherFilters.maxTuition}
                onChange={(e) => {
                  setMatcherFilters({
                    maxTuition: e.target.value === "" ? "" : Number(e.target.value),
                  });
                  setPage(1);
                }}
              />
            </FieldShell>

            <FieldShell label="Max Duration (Months)">
              <NumberInput
                min={6}
                placeholder="Any duration"
                value={matcherFilters.maxDuration}
                onChange={(e) => {
                  setMatcherFilters({
                    maxDuration: e.target.value === "" ? "" : Number(e.target.value),
                  });
                  setPage(1);
                }}
              />
            </FieldShell>

            <FieldShell label="Minimum Match %">
              <SelectInput
                value={matcherFilters.minScore}
                onChange={(e) => {
                  setMatcherFilters({ minScore: Number(e.target.value) });
                  setPage(1);
                }}
              >
                <option value={0}>Any match %</option>
                <option value={50}>50%+</option>
                <option value={65}>65%+</option>
                <option value={80}>80%+</option>
              </SelectInput>
            </FieldShell>

            <FieldShell label="Scholarships">
              <button
                type="button"
                aria-pressed={matcherFilters.scholarshipOnly}
                onClick={() => {
                  setMatcherFilters({ scholarshipOnly: !matcherFilters.scholarshipOnly });
                  setPage(1);
                }}
                className={cn(
                  "h-11 rounded-xl border-[1.5px] px-3.5 text-left text-sm font-medium transition-colors",
                  matcherFilters.scholarshipOnly
                    ? "border-[var(--fy-600)] bg-[var(--fy-soft)] text-foreground"
                    : "border-border bg-muted text-muted-foreground",
                )}
              >
                {matcherFilters.scholarshipOnly ? "Scholarships Only: ON" : "All Programmes"}
              </button>
            </FieldShell>
          </div>
        ) : null}
      </Card>

      {paginated.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No programmes match your current filters"
          description="Try clearing a tuition cap, expanding destination countries, or opening the Find Programmes wizard to adjust your inputs."
          action={
            <button
              type="button"
              onClick={() => {
                setKeyword("");
                resetMatcherFilters();
              }}
              className="fy-primary fy-focus h-10 rounded-full px-5 text-sm font-medium"
            >
              Reset All Filters
            </button>
          }
        />
      ) : (
        <div
          className={cn(
            "grid gap-4",
            matcherFilters.viewMode === "grid"
              ? "grid-cols-1 md:grid-cols-2 xl:grid-cols-3"
              : "grid-cols-1",
          )}
        >
          {paginated.map(({ match, prog, uni, country, city, level, elig, langRule, intakes, scholarships }) => {
            const isShortlisted = shortlist.some((s) => s.programmeId === prog.id);
            const isCompared = compareProgrammeIds.includes(prog.id);
            const nextIntake = intakes[0];

            return (
              <Card key={prog.id} lift className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={uni?.shortName ?? "UN"} tint="#cdeedb" size={42} />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-muted-foreground">
                          {uni?.name} · {city?.name}, {country?.name}
                        </p>
                        <Link
                          href={`/programme-matcher/${prog.id}`}
                          className="block text-[15.5px] font-semibold leading-snug hover:underline"
                        >
                          {prog.name}
                        </Link>
                      </div>
                    </div>
                    <span className="flex-none rounded-full bg-[var(--fy-soft)] px-2.5 py-1 text-xs font-bold text-[var(--fy-text)]">
                      {match.compatibilityScore}%
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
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
                    <StatusBadge tone="neutral">{level?.name}</StatusBadge>
                    <StatusBadge tone="neutral">{prog.durationMonths} mo</StatusBadge>
                    {scholarships.length > 0 ? (
                      <StatusBadge tone="info">Scholarship Eligible</StatusBadge>
                    ) : null}
                  </div>

                  <div className="mt-3.5 grid grid-cols-2 gap-2 rounded-2xl bg-muted/65 p-3 text-xs">
                    <div>
                      <span className="text-muted-foreground">Tuition / yr</span>
                      <p className="font-semibold">
                        {formatCurrency(match.normalizedAnnualTuition, match.displayCurrency)}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Est. Living / yr</span>
                      <p className="font-semibold">
                        {formatCurrency(match.normalizedLivingCost, match.displayCurrency)}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Next Intake</span>
                      <p className="font-semibold">{nextIntake?.label ?? "TBA"}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Deadline</span>
                      <p className="font-semibold">
                        {nextIntake ? formatDateValue(nextIntake.applicationDeadline, preferences.dateFormat) : "—"}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Min Academics</span>
                      <p className="font-semibold">{elig?.minPercentage ?? 60}%+</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Language Req.</span>
                      <p className="font-semibold">IELTS {langRule?.minOverall ?? 6.5}+</p>
                    </div>
                  </div>

                  <p className="mt-2.5 text-[11px] font-medium text-[var(--fy-faint)]">
                    Admission Odds: {match.admissionProbabilityLabel}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
                  <Link
                    href={`/programme-matcher/${prog.id}`}
                    className="fy-primary fy-focus inline-flex h-8 items-center rounded-full px-3.5 text-xs font-semibold"
                  >
                    View Details
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleShortlist(prog.id)}
                    className={cn(
                      "fy-chip fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium",
                      isShortlisted && "bg-[var(--fy-soft)] text-[var(--fy-text)]",
                    )}
                  >
                    {isShortlisted ? (
                      <>
                        <BookmarkCheck className="h-3.5 w-3.5" />
                        Shortlisted
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-3.5 w-3.5" />
                        Shortlist
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCompareProgramme(prog.id)}
                    className={cn(
                      "fy-chip fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium",
                      isCompared && "bg-[var(--fy-700)] text-white",
                    )}
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" />
                    {isCompared ? "Compared" : "Compare"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      transferToPrSimulator(prog.id);
                      router.push("/pr-simulator/new");
                    }}
                    className="fy-chip fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    PR Pathway
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      transferToLoanCalculator(prog.id);
                      router.push("/education-loan/calculator");
                    }}
                    className="fy-chip fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
                  >
                    <Calculator className="h-3.5 w-3.5" />
                    Loan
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
                    className="fy-chip fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    Counselling
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <PaginationBar
        page={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        onPageChange={setPage}
      />
    </>
  );
}
