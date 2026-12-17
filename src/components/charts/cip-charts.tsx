"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { CardTitle, E_INOUT, E_OUT, E_P4, useCountUp } from "@/components/shared/ui-kit";
import { cn } from "@/lib/utils";

export interface AnalyticsBarItem {
  key: string;
  shortLabel: string;
  fullLabel: string;
  value: number;
  count: number;
  kind: "dark" | "mid" | "light" | "plan";
  filterPatch: Record<string, string | number | boolean>;
}

export function ProgrammeAnalyticsBars({
  dimension,
  onDimensionChange,
  bars,
  onBarSelect,
}: {
  dimension: "country" | "level" | "eligibility" | "score" | "tuition";
  onDimensionChange: (d: "country" | "level" | "eligibility" | "score" | "tuition") => void;
  bars: AnalyticsBarItem[];
  onBarSelect: (item: AnalyticsBarItem) => void;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const barRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tipRef = useRef<HTMLDivElement | null>(null);
  const [sel, setSel] = useState(0);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [ready, setReady] = useState(false);
  const id = useId();

  const safeIdx = Math.min(sel, Math.max(0, bars.length - 1));
  const activeBar = bars[safeIdx];

  useLayoutEffect(() => {
    const place = () => {
      const c = cardRef.current;
      const b = barRefs.current[safeIdx];
      const t = tipRef.current;
      if (!c || !b || !t) return;
      const cr = c.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      setPos({
        x: Math.max(8, Math.min(cr.width - t.offsetWidth - 8, br.left + br.width / 2 - cr.left - t.offsetWidth / 2)),
        y: br.top - cr.top - t.offsetHeight - 10,
      });
    };
    place();
    const c = cardRef.current;
    if (!c) return;
    const ro = new ResizeObserver(place);
    ro.observe(c);
    return () => ro.disconnect();
  }, [safeIdx, ready, bars.length, dimension]);

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 450);
    return () => window.clearTimeout(t);
  }, []);

  const dims: { id: "country" | "level" | "eligibility" | "score" | "tuition"; label: string }[] = [
    { id: "country", label: "Country" },
    { id: "level", label: "Level" },
    { id: "eligibility", label: "Eligibility" },
    { id: "score", label: "Match %" },
    { id: "tuition", label: "Tuition" },
  ];

  const maxCount = Math.max(1, ...bars.map((b) => b.count));

  return (
    <section
      ref={cardRef}
      style={{ gridArea: "an" }}
      aria-labelledby={`${id}-h`}
      className="relative flex min-w-0 flex-col rounded-[20px] bg-card p-[18px] shadow-[var(--fy-shadow)] sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle id={`${id}-h`}>Programme Match Analytics</CardTitle>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Analytics dimension">
          {dims.map((d) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={dimension === d.id}
              onClick={() => {
                onDimensionChange(d.id);
                setSel(0);
              }}
              className={cn(
                "fy-focus rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors",
                dimension === d.id
                  ? "fy-primary text-[#f2f8f4]"
                  : "bg-muted text-muted-foreground hover:text-foreground",
              )}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      <p className="sr-only">
        Interactive programme distribution chart by {dimension}. Click any bar to open filtered
        matched programmes.
      </p>

      <ol
        className="mt-6 grid min-h-[165px] flex-1 gap-2 sm:gap-3"
        style={{ gridTemplateColumns: `repeat(${Math.max(1, bars.length)}, minmax(0, 1fr))` }}
      >
        {bars.map((bar, i) => {
          const heightPct = Math.max(22, Math.round((bar.count / maxCount) * 95));
          return (
            <li key={bar.key} className="grid min-w-0 grid-rows-[1fr_auto] gap-2">
              <button
                ref={(el) => {
                  barRefs.current[i] = el;
                }}
                type="button"
                aria-label={`${bar.fullLabel}: ${bar.count} programmes. Click to view matches.`}
                aria-pressed={safeIdx === i}
                onPointerEnter={() => setSel(i)}
                onFocus={() => setSel(i)}
                onClick={() => onBarSelect(bar)}
                style={{ height: `${heightPct}%` }}
                className="fy-focus relative min-h-10 w-full max-w-[54px] justify-self-center self-end overflow-hidden rounded-full"
              >
                <motion.span
                  initial={{ y: "101%" }}
                  animate={{ y: "0%" }}
                  transition={{ duration: 0.75, ease: E_P4, delay: 0.08 + i * 0.05 }}
                  className={cn(
                    "absolute inset-0 rounded-[inherit] transition-[filter] hover:brightness-110",
                    bar.kind === "plan"
                      ? "fy-hatch"
                      : bar.kind === "mid"
                        ? "bg-[var(--fy-700)]"
                        : bar.kind === "light"
                          ? "bg-[var(--fy-400)]"
                          : "bg-[var(--fy-strong)]",
                  )}
                />
              </button>
              <span
                aria-hidden="true"
                className={cn(
                  "truncate text-center text-xs",
                  safeIdx === i ? "font-semibold text-foreground" : "text-[var(--fy-faint)]",
                )}
              >
                {bar.shortLabel}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-muted-foreground">
        <span>Click any bar to open filtered Matched Programmes</span>
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--fy-700)]" />
            High count
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="fy-sw-hatch h-2.5 w-2.5 rounded-full" />
            Secondary
          </span>
        </span>
      </div>

      {activeBar ? (
        <motion.div
          ref={tipRef}
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ x: pos.x, y: pos.y, opacity: ready ? 1 : 0, scale: ready ? 1 : 0.85 }}
          transition={{
            x: { duration: 0.3, ease: E_OUT },
            y: { duration: 0.3, ease: E_OUT },
            opacity: { duration: 0.2 },
          }}
          className="fy-stem pointer-events-none absolute left-0 top-0 z-[2] whitespace-nowrap rounded-[7px] bg-card px-2.5 py-[3px] text-[11px] font-semibold shadow-[0_0_0_1px_var(--border),0_6px_16px_-8px_rgb(19_26_21/0.35)]"
        >
          {activeBar.fullLabel}: {activeBar.count}
        </motion.div>
      ) : null}
    </section>
  );
}

export function SemicircularGauge({
  percentageCapped,
  label = "Funded",
  secondaryPercent = 0,
  gapPercent = 0,
}: {
  percentageCapped: number;
  label?: string;
  secondaryPercent?: number;
  gapPercent?: number;
}) {
  const raw = useId();
  const pid = `fy-hatch-${raw.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const pct = useCountUp(Math.round(percentageCapped), { duration: 1.0, delay: 0.25 });

  const fundedLen = Math.min(100, Math.max(0, percentageCapped));
  const loanLen = Math.min(100 - fundedLen, Math.max(0, secondaryPercent));
  const gapLen = Math.max(0, 100 - fundedLen - loanLen);

  const segs = [
    { k: "funded", len: fundedLen, off: 0, stroke: "var(--fy-700)" },
    { k: "loan", len: loanLen, off: -fundedLen, stroke: "var(--fy-strong)" },
    { k: "gap", len: gapLen > 0 ? gapLen : Math.max(0, gapPercent), off: -(fundedLen + loanLen), stroke: `url(#${pid})` },
  ];

  const D = "M32 120a98 98 0 0 1 196 0";

  return (
    <div className="relative mx-auto mt-2 grid w-full max-w-[270px] place-items-end">
      <svg viewBox="0 0 260 142" className="h-auto w-full overflow-visible" aria-hidden="true">
        <defs>
          <pattern id={pid} patternUnits="userSpaceOnUse" width="8" height="8">
            <rect width="8" height="8" style={{ fill: "var(--card)" }} />
            <path d="M-2 2l4-4M0 8l8-8M6 10l4-4" style={{ stroke: "var(--fy-hatch)", strokeWidth: 2 }} />
          </pattern>
        </defs>
        <path
          d={D}
          pathLength={100}
          fill="none"
          strokeWidth={42}
          strokeLinecap="round"
          style={{ stroke: "var(--muted)" }}
        />
        {[...segs].reverse().map((s, i) => (
          <motion.path
            key={s.k}
            d={D}
            pathLength={100}
            fill="none"
            strokeWidth={42}
            strokeLinecap="round"
            style={{ stroke: s.stroke }}
            initial={{ strokeDasharray: "0 100", strokeDashoffset: 0, opacity: 0 }}
            animate={{
              strokeDasharray: `${s.len} 100`,
              strokeDashoffset: s.off,
              opacity: s.len < 0.5 ? 0 : 1,
            }}
            transition={{ duration: 1.0, ease: E_INOUT, delay: 0.2 + (2 - i) * 0.08 }}
          />
        ))}
      </svg>
      <p className="absolute inset-x-0 bottom-0 grid justify-items-center">
        <span className="text-[40px] font-semibold leading-none tracking-[-0.05em] xl:text-[44px]">
          {Math.round(pct)}%
        </span>
        <span className="mt-1 text-[12.5px] text-muted-foreground">{label}</span>
      </p>
    </div>
  );
}

export function CostBreakdownDonut({
  slices,
  centerLabel,
  centerValue,
}: {
  slices: { label: string; value: number; color: string }[];
  centerLabel: string;
  centerValue: string;
}) {
  const total = Math.max(1, slices.reduce((s, x) => s + Math.max(0, x.value), 0));
  const stops = slices
    .reduce<{ acc: number; parts: string[] }>(
      (state, s) => {
        const val = Math.max(0, s.value);
        const start = (state.acc / total) * 100;
        const nextAcc = state.acc + val;
        const end = (nextAcc / total) * 100;
        return {
          acc: nextAcc,
          parts: [...state.parts, `${s.color} ${start.toFixed(2)}% ${end.toFixed(2)}%`],
        };
      },
      { acc: 0, parts: [] },
    )
    .parts.join(", ");

  return (
    <div className="flex flex-wrap items-center gap-5">
      <div
        className="relative grid h-40 w-40 flex-none place-items-center rounded-full"
        style={{ background: `conic-gradient(${stops})` }}
        role="img"
        aria-label={`${centerLabel}: ${centerValue}`}
      >
        <div className="grid h-28 w-28 place-items-center rounded-full bg-card text-center">
          <div>
            <p className="text-[11px] font-medium text-muted-foreground">{centerLabel}</p>
            <p className="text-sm font-semibold">{centerValue}</p>
          </div>
        </div>
      </div>
      <ul className="grid flex-1 gap-2">
        {slices.map((s) => (
          <li key={s.label} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full" style={{ background: s.color }} />
              <span className="text-muted-foreground">{s.label}</span>
            </span>
            <span className="font-semibold">
              {Math.round((Math.max(0, s.value) / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PrincipalVsInterestChart({
  principal,
  interest,
  processing,
  formatFn,
}: {
  principal: number;
  interest: number;
  processing: number;
  formatFn: (v: number) => string;
}) {
  const maxVal = Math.max(1, principal, interest, processing);
  const bars = [
    { label: "Loan Principal", value: principal, color: "bg-[var(--fy-700)]" },
    { label: "Total Interest", value: interest, color: "bg-[var(--fy-400)]" },
    { label: "Processing Fees", value: processing, color: "fy-hatch" },
  ];

  return (
    <div className="grid gap-3">
      {bars.map((b) => (
        <div key={b.label} className="grid gap-1.5">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-muted-foreground">{b.label}</span>
            <span className="font-semibold text-foreground">{formatFn(b.value)}</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-muted">
            <div
              className={cn("h-full rounded-full transition-all duration-500", b.color)}
              style={{ width: `${Math.max(3, Math.round((b.value / maxVal) * 100))}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function YearlyRepaymentChart({
  years,
  formatFn,
}: {
  years: { year: number; principalPaid: number; interestPaid: number }[];
  formatFn: (v: number) => string;
}) {
  const maxTotal = Math.max(1, ...years.map((y) => y.principalPaid + y.interestPaid));
  return (
    <div className="grid gap-2.5">
      {years.map((y) => {
        const total = y.principalPaid + y.interestPaid;
        const pPct = Math.round((y.principalPaid / maxTotal) * 100);
        const iPct = Math.round((y.interestPaid / maxTotal) * 100);
        return (
          <div key={y.year} className="grid grid-cols-[62px_1fr_92px] items-center gap-3 text-xs">
            <span className="font-medium text-muted-foreground">Year {y.year}</span>
            <div className="flex h-3.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-[var(--fy-700)]" style={{ width: `${pPct}%` }} />
              <div className="h-full bg-[var(--fy-400)]" style={{ width: `${iPct}%` }} />
            </div>
            <span className="text-right font-semibold">{formatFn(total)}</span>
          </div>
        );
      })}
    </div>
  );
}
