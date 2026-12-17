"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowRightLeft,
  Bookmark,
  Calculator,
  Compass,
  MessageSquarePlus,
  Trash2,
} from "lucide-react";
import {
  Avatar,
  Card,
  EmptyState,
  PageHeader,
  SelectInput,
  StatusBadge,
  TextInput,
} from "@/components/shared/ui-kit";
import { useCIPStore } from "@/store/cip-store";
import { formatCurrency } from "@/utils/format";

export function ShortlistView() {
  const router = useRouter();
  const {
    masterData,
    matchResults,
    shortlist,
    compareProgrammeIds,
    toggleShortlist,
    updateShortlistNotes,
    toggleCompareProgramme,
    transferToPrSimulator,
    transferToLoanCalculator,
    openBookingModal,
  } = useCIPStore();

  const [q, setQ] = useState("");
  const [countryFilter, setCountryFilter] = useState("");
  const [sortBy, setSortBy] = useState<"recent" | "match" | "tuition">("recent");

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase();
    const list = shortlist
      .map((entry) => {
        const prog = masterData.programmes.find((p) => p.id === entry.programmeId);
        const match = matchResults.find((m) => m.programmeId === entry.programmeId);
        if (!prog || !match) return null;
        const uni = masterData.universities.find((u) => u.id === prog.universityId);
        const country = masterData.countries.find((c) => c.id === prog.countryId);
        return { entry, prog, match, uni, country };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .filter(({ entry, prog, uni, country }) => {
        if (countryFilter && prog.countryId !== countryFilter) return false;
        if (
          query &&
          !`${prog.name} ${uni?.name ?? ""} ${country?.name ?? ""} ${entry.notes}`
            .toLowerCase()
            .includes(query)
        ) {
          return false;
        }
        return true;
      });

    list.sort((a, b) => {
      if (sortBy === "match") return b.match.compatibilityScore - a.match.compatibilityScore;
      if (sortBy === "tuition") return a.match.normalizedAnnualTuition - b.match.normalizedAnnualTuition;
      return b.entry.addedAt.localeCompare(a.entry.addedAt);
    });
    return list;
  }, [countryFilter, masterData.countries, masterData.programmes, masterData.universities, matchResults, q, shortlist, sortBy]);

  return (
    <>
      <PageHeader
        title="My Shortlist"
        subtitle="Manage saved programmes, add personal notes, compare options, and transfer directly to PR or Loan modules."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Programme Matcher", href: "/programme-matcher/matches" },
          { label: "My Shortlist" },
        ]}
      />

      <Card className="mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <TextInput
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search shortlisted programmes or notes..."
            className="w-64 sm:w-72"
          />
          <SelectInput
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="w-44"
          >
            <option value="">All Countries</option>
            {masterData.countries.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectInput>
          <SelectInput
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="w-44"
          >
            <option value="recent">Sort: Recently Added</option>
            <option value="match">Sort: Best Match</option>
            <option value="tuition">Sort: Lowest Tuition</option>
          </SelectInput>
        </div>
      </Card>

      {rows.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="Your shortlist is empty"
          description="Shortlist programmes from Matched Programmes to compare them and plan funding or immigration pathways."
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
        <div className="grid gap-4">
          {rows.map(({ entry, prog, match, uni, country }) => (
            <Card key={entry.id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <Avatar name={uni?.shortName ?? "UN"} tint="#cdeedb" size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/programme-matcher/${prog.id}`}
                        className="text-base font-semibold hover:underline"
                      >
                        {prog.name}
                      </Link>
                      {entry.counsellorRecommended ? (
                        <StatusBadge tone="info">Counsellor Recommended</StatusBadge>
                      ) : null}
                      <StatusBadge tone="success">{match.compatibilityScore}% Match</StatusBadge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {uni?.name} · {country?.name} ·{" "}
                      {formatCurrency(match.normalizedAnnualTuition, match.displayCurrency)}/yr ·
                      Added {entry.addedAt}
                    </p>

                    <div className="mt-3">
                      <label className="mb-1 block text-[11.5px] font-semibold text-muted-foreground">
                        Personal Notes
                      </label>
                      <textarea
                        rows={2}
                        value={entry.notes}
                        onChange={(e) => updateShortlistNotes(prog.id, e.target.value)}
                        placeholder="Add scholarship deadlines, supervisor names, or personal pros/cons..."
                        className="w-full resize-none rounded-xl border border-border bg-muted px-3 py-2 text-xs outline-none focus-visible:border-[var(--fy-600)]"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    href={`/programme-matcher/${prog.id}`}
                    className="fy-primary fy-focus inline-flex h-9 items-center rounded-full px-3.5 text-xs font-semibold"
                  >
                    View Details
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleCompareProgramme(prog.id)}
                    className="fy-chip fy-focus inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-medium"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" />
                    {compareProgrammeIds.includes(prog.id) ? "In Compare" : "Compare"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      transferToPrSimulator(prog.id);
                      router.push("/pr-simulator/new");
                    }}
                    className="fy-chip fy-focus inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-medium"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    Check PR
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      transferToLoanCalculator(prog.id);
                      router.push("/education-loan/calculator");
                    }}
                    className="fy-chip fy-focus inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-medium"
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
                    className="fy-chip fy-focus inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-medium"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    Consult
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${prog.name}`}
                    onClick={() => toggleShortlist(prog.id)}
                    className="fy-focus grid h-9 w-9 place-items-center rounded-full bg-[var(--fy-rose-bg)] text-[var(--fy-rose)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
