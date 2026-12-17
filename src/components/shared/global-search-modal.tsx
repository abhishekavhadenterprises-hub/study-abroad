"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Bookmark,
  Building2,
  Calculator,
  CheckSquare,
  Compass,
  GraduationCap,
  Megaphone,
  MessageSquare,
  Search,
  X,
} from "lucide-react";
import { E_OUT } from "@/components/shared/ui-kit";
import { useCIPStore } from "@/store/cip-store";

export function GlobalSearchModal() {
  const router = useRouter();
  const {
    globalSearchOpen,
    setGlobalSearchOpen,
    masterData,
    shortlist,
    simulations,
    loanCalculations,
    tasks,
    chatChannels,
    announcements,
    setActiveSimulation,
    setActiveLoanCalculation,
    setMatcherFilters,
  } = useCIPStore();

  const [rawQuery, setRawQuery] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(rawQuery.trim().toLowerCase()), 180);
    return () => window.clearTimeout(t);
  }, [rawQuery]);

  useEffect(() => {
    if (!globalSearchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setGlobalSearchOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [globalSearchOpen, setGlobalSearchOpen]);

  const results = useMemo(() => {
    const q = debounced;
    const universities = masterData.universities
      .filter((u) => u.active && (!q || `${u.name} ${u.shortName}`.toLowerCase().includes(q)))
      .slice(0, 4);

    const programmes = masterData.programmes
      .filter((p) => {
        if (!p.active) return false;
        const uni = masterData.universities.find((u) => u.id === p.universityId);
        return !q || `${p.name} ${uni?.name ?? ""}`.toLowerCase().includes(q);
      })
      .slice(0, 5);

    const savedShortlist = shortlist
      .filter((s) => {
        const p = masterData.programmes.find((x) => x.id === s.programmeId);
        return p && (!q || `${p.name} ${s.notes}`.toLowerCase().includes(q));
      })
      .slice(0, 3);

    const savedSims = simulations
      .filter((s) => !q || s.scenarioName.toLowerCase().includes(q))
      .slice(0, 3);

    const savedLoans = loanCalculations
      .filter((l) => !q || l.calculationName.toLowerCase().includes(q))
      .slice(0, 3);

    const matchedTasks = tasks
      .filter((t) => !q || `${t.title} ${t.project} ${t.subtitle}`.toLowerCase().includes(q))
      .slice(0, 4);

    const matchedChannels = chatChannels
      .filter((c) => !q || `${c.name} ${c.description}`.toLowerCase().includes(q))
      .slice(0, 3);

    const matchedAnnouncements = announcements
      .filter((a) => !q || `${a.title} ${a.category}`.toLowerCase().includes(q))
      .slice(0, 3);

    return {
      universities,
      programmes,
      savedShortlist,
      savedSims,
      savedLoans,
      matchedTasks,
      matchedChannels,
      matchedAnnouncements,
    };
  }, [
    announcements,
    chatChannels,
    debounced,
    loanCalculations,
    masterData.programmes,
    masterData.universities,
    shortlist,
    simulations,
    tasks,
  ]);

  const goTo = (href: string) => {
    setGlobalSearchOpen(false);
    router.push(href);
  };

  return (
    <AnimatePresence>
      {globalSearchOpen ? (
        <motion.div
          className="fixed inset-0 z-[75] flex items-start justify-center p-4 pt-16 sm:pt-20"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            aria-label="Close global search"
            className="absolute inset-0 bg-[rgb(13_24_17/0.45)] backdrop-blur-[3px]"
            onClick={() => setGlobalSearchOpen(false)}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Global Search"
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.25, ease: E_OUT }}
            className="relative z-10 w-full max-w-2xl overflow-hidden rounded-[24px] bg-card shadow-[var(--fy-pop)]"
          >
            <div className="flex items-center gap-3 border-b border-border px-4 py-3.5">
              <Search className="h-5 w-5 text-[var(--fy-700)]" />
              <input
                type="search"
                autoFocus
                value={rawQuery}
                onChange={(e) => setRawQuery(e.target.value)}
                placeholder="Search universities, programmes, shortlist, PR scenarios, or loan plans..."
                className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-[var(--fy-faint)] sm:text-[15px]"
              />
              <button
                type="button"
                onClick={() => setGlobalSearchOpen(false)}
                aria-label="Close"
                className="fy-focus grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="fy-scroll grid max-h-[65dvh] gap-4 overflow-y-auto p-4">
              {results.programmes.length > 0 ? (
                <div>
                  <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                    Programmes
                  </p>
                  <div className="grid gap-1">
                    {results.programmes.map((p) => {
                      const u = masterData.universities.find((x) => x.id === p.universityId);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => goTo(`/programme-matcher/${p.id}`)}
                          className="fy-focus flex items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
                        >
                          <GraduationCap className="h-4 w-4 flex-none text-[var(--fy-700)]" />
                          <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                          <span className="text-xs text-muted-foreground">{u?.shortName}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {results.universities.length > 0 ? (
                <div>
                  <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                    Universities
                  </p>
                  <div className="grid gap-1">
                    {results.universities.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => {
                          setMatcherFilters({ universityId: u.id });
                          goTo("/programme-matcher/matches");
                        }}
                        className="fy-focus flex items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
                      >
                        <Building2 className="h-4 w-4 flex-none text-[var(--fy-700)]" />
                        <span className="min-w-0 flex-1 truncate font-medium">{u.name}</span>
                        <span className="text-xs text-muted-foreground">{u.rankingBand}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {results.savedShortlist.length > 0 ? (
                <div>
                  <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                    My Shortlist
                  </p>
                  <div className="grid gap-1">
                    {results.savedShortlist.map((s) => {
                      const p = masterData.programmes.find((x) => x.id === s.programmeId);
                      if (!p) return null;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => goTo(`/programme-matcher/${p.id}`)}
                          className="fy-focus flex items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
                        >
                          <Bookmark className="h-4 w-4 flex-none text-[var(--fy-amber)]" />
                          <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                          <span className="text-xs text-muted-foreground">Shortlisted</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {results.savedSims.length > 0 ? (
                <div>
                  <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                    Saved PR Scenarios
                  </p>
                  <div className="grid gap-1">
                    {results.savedSims.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setActiveSimulation(s.id);
                          goTo("/pr-simulator/results");
                        }}
                        className="fy-focus flex items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
                      >
                        <Compass className="h-4 w-4 flex-none text-[var(--fy-700)]" />
                        <span className="min-w-0 flex-1 truncate font-medium">{s.scenarioName}</span>
                        <span className="text-xs text-muted-foreground">
                          {s.estimatedCrsScore !== null ? `CRS ${s.estimatedCrsScore}` : s.status}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {results.savedLoans.length > 0 ? (
                <div>
                  <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                    Saved Loan Calculations
                  </p>
                  <div className="grid gap-1">
                    {results.savedLoans.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => {
                          setActiveLoanCalculation(l.id);
                          goTo("/education-loan/results");
                        }}
                        className="fy-focus flex items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
                      >
                        <Calculator className="h-4 w-4 flex-none text-[var(--fy-700)]" />
                        <span className="min-w-0 flex-1 truncate font-medium">{l.calculationName}</span>
                        <span className="text-xs text-muted-foreground">{l.input.currency}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {results.matchedTasks.length > 0 ? (
                <div>
                  <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                    Tasks
                  </p>
                  <div className="grid gap-1">
                    {results.matchedTasks.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => goTo(`/tasks/${t.id}`)}
                        className="fy-focus flex items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
                      >
                        <CheckSquare className="h-4 w-4 flex-none text-[var(--fy-700)]" />
                        <span className="min-w-0 flex-1 truncate font-medium">{t.title}</span>
                        <span className="text-xs text-muted-foreground">{t.status}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {results.matchedChannels.length > 0 ? (
                <div>
                  <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                    Channels &amp; Direct Messages
                  </p>
                  <div className="grid gap-1">
                    {results.matchedChannels.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          goTo(c.type === "DM" ? `/chat/dm/${c.id}` : `/chat/channels/${c.id}`)
                        }
                        className="fy-focus flex items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
                      >
                        <MessageSquare className="h-4 w-4 flex-none text-[var(--fy-700)]" />
                        <span className="min-w-0 flex-1 truncate font-medium">
                          {c.type === "DM" ? c.name : `#${c.name}`}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {c.type === "DM" ? "Direct Message" : "Channel"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {results.matchedAnnouncements.length > 0 ? (
                <div>
                  <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                    Announcements
                  </p>
                  <div className="grid gap-1">
                    {results.matchedAnnouncements.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => goTo("/announcements")}
                        className="fy-focus flex items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
                      >
                        <Megaphone className="h-4 w-4 flex-none text-[var(--fy-amber)]" />
                        <span className="min-w-0 flex-1 truncate font-medium">{a.title}</span>
                        <span className="text-xs text-muted-foreground">{a.category}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {results.programmes.length === 0 &&
              results.universities.length === 0 &&
              results.savedShortlist.length === 0 &&
              results.savedSims.length === 0 &&
              results.savedLoans.length === 0 &&
              results.matchedTasks.length === 0 &&
              results.matchedChannels.length === 0 &&
              results.matchedAnnouncements.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No matching universities, programmes, scenarios, or loan plans found for &ldquo;{rawQuery}&rdquo;.
                </p>
              ) : null}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
