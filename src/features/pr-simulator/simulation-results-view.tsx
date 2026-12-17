"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  ExternalLink,
  MessageSquarePlus,
  Printer,
  RefreshCw,
} from "lucide-react";
import {
  Card,
  CardTitle,
  EmptyState,
  FieldShell,
  MagneticButton,
  PageHeader,
  RightDrawer,
  RoleGate,
  SelectInput,
  StatusBadge,
  TextInput,
} from "@/components/shared/ui-kit";
import { useCIPStore } from "@/store/cip-store";
import type { PathwayStageDetail } from "@/types/cip";
import { formatDateValue } from "@/utils/format";

export function SimulationResultsView() {
  const {
    simulations,
    activeSimulationId,
    setActiveSimulation,
    recalculateSimulation,
    addCounsellorPrReview,
    openBookingModal,
    masterData,
    preferences,
  } = useCIPStore();

  const [drawerStage, setDrawerStage] = useState<PathwayStageDetail | null>(null);
  const [counsellorNote, setCounsellorNote] = useState("");
  const [flagText, setFlagText] = useState("");

  const sim = simulations.find((s) => s.id === activeSimulationId) ?? simulations[0];

  if (!sim) {
    return (
      <EmptyState
        icon={Compass}
        title="No PR simulation saved yet"
        description="Run a new Study-to-PR simulation to inspect stage-by-stage timelines and illustrative CRS breakdowns."
        action={
          <Link
            href="/pr-simulator/new"
            className="fy-primary inline-flex h-10 items-center rounded-full px-5 text-sm font-medium"
          >
            New Simulation
          </Link>
        }
      />
    );
  }

  const prog = masterData.programmes.find((p) => p.id === sim.input.programmeId);
  const prov = masterData.provinces.find((pr) => pr.id === sim.input.provinceId);

  return (
    <>
      <PageHeader
        title={sim.scenarioName}
        subtitle={`${prog?.name ?? "Programme"} · ${prov?.name ?? "Province"} · Ruleset ${sim.rulesVersion}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Saved Scenarios", href: "/pr-simulator/saved" },
          { label: "Results" },
        ]}
        actions={
          <>
            <MagneticButton variant="ghost" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Print / Save PDF
            </MagneticButton>
            <MagneticButton
              variant="primary"
              onClick={() =>
                openBookingModal({
                  category: "Immigration Counselling",
                  relatedType: "simulation",
                  relatedRecordId: sim.id,
                  relatedRecordLabel: sim.scenarioName,
                })
              }
            >
              <MessageSquarePlus className="h-4 w-4" />
              Consult Immigration Expert
            </MagneticButton>
          </>
        }
      />

      {/* Scenario Selector + Recalculation Alert */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="w-full max-w-sm">
          <SelectInput
            aria-label="Select saved simulation"
            value={sim.id}
            onChange={(e) => setActiveSimulation(e.target.value)}
          >
            {simulations.map((s) => (
              <option key={s.id} value={s.id}>
                {s.scenarioName} ({s.estimatedCrsScore !== null ? `CRS ${s.estimatedCrsScore}` : s.status})
              </option>
            ))}
          </SelectInput>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            tone={
              sim.status === "Up to date"
                ? "success"
                : sim.status === "Requires Recalculation"
                  ? "warning"
                  : "danger"
            }
          >
            {sim.status}
          </StatusBadge>
          {sim.status === "Requires Recalculation" ? (
            <button
              type="button"
              onClick={() => recalculateSimulation(sim.id)}
              className="fy-primary fy-focus inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Recalculate Now
            </button>
          ) : null}
        </div>
      </div>

      {/* Top Assessment Cards */}
      <div className="mb-4 grid gap-4 md:grid-cols-3">
        <Card className="fy-hero">
          <p className="text-xs font-medium text-[#b9e6cb]">Projected Scenario Score (Demo)</p>
          <p className="mt-2 text-4xl font-semibold tracking-[-0.03em]">
            {sim.supported && sim.estimatedCrsScore !== null
              ? sim.estimatedCrsScore
              : "Unavailable"}
          </p>
          <p className="mt-1 text-xs text-[#b9e6cb]">
            {sim.supported
              ? "Illustrative CRS estimate combining profile + study/work assumptions"
              : "Automated CRS calculation is unavailable for this destination"}
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium text-muted-foreground">Current Profile Baseline (Demo)</p>
          <p className="mt-2 text-4xl font-semibold tracking-[-0.03em]">
            {sim.supported && sim.currentProfileScore !== null
              ? sim.currentProfileScore
              : "Unavailable"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Excludes future Canadian credential &amp; projected post-study work points
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium text-muted-foreground">Rules Verification &amp; Source</p>
          <p className="mt-2 text-sm font-semibold">Version {sim.rulesVersion}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Last verified: {formatDateValue(sim.lastVerifiedDate, preferences.dateFormat)}
          </p>
          <a
            href={sim.officialSourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--fy-text)] hover:underline"
          >
            Official Immigration Reference
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </Card>
      </div>

      {/* Interactive 7-Stage Visual Pathway Timeline */}
      <Card className="mb-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Study-to-PR Pathway Timeline</CardTitle>
            <p className="text-xs text-muted-foreground">
              Click any stage to inspect requirements, documents, conditions, and dependencies.
            </p>
          </div>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-7">
          {sim.stages.map((st, idx) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setDrawerStage(st)}
              className="fy-focus group flex flex-col justify-between rounded-2xl bg-muted/70 p-3 text-left transition-colors hover:bg-[var(--fy-soft)]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-[var(--fy-700)] text-[11px] font-bold text-white">
                    {st.order}
                  </span>
                  {idx < sim.stages.length - 1 ? (
                    <ArrowRight className="hidden h-3.5 w-3.5 text-muted-foreground lg:block" />
                  ) : null}
                </div>
                <p className="mt-2.5 text-xs font-semibold leading-snug">{st.title}</p>
              </div>
              <p className="mt-2 text-[10.5px] font-medium text-[var(--fy-text)]">
                {st.estimatedDuration}
              </p>
            </button>
          ))}
        </div>
      </Card>

      {/* Breakdown & Guidance */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>Score Breakdown (Actual vs Assumed)</CardTitle>
          {sim.breakdown.length > 0 ? (
            <ul className="mt-4 grid gap-3">
              {sim.breakdown.map((row) => (
                <li key={row.factor} className="rounded-xl bg-muted/60 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{row.factor}</span>
                    <div className="flex items-center gap-2">
                      <StatusBadge
                        tone={row.source === "Actual Profile" ? "success" : "info"}
                      >
                        {row.source}
                      </StatusBadge>
                      <span className="font-bold">
                        {row.points} / {row.maxPoints}
                      </span>
                    </div>
                  </div>
                  <p className="mt-1 text-muted-foreground">{row.note}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              Calculation Unavailable for this destination or incomplete mandatory fields.
            </p>
          )}
        </Card>

        <Card>
          <CardTitle>Pathways, Conditions &amp; Recommendations</CardTitle>
          <div className="mt-4 grid gap-4 text-xs">
            <div>
              <p className="font-semibold text-foreground">Potential Immigration Pathways</p>
              <ul className="mt-1.5 grid gap-1.5">
                {sim.potentialPathways.map((p) => (
                  <li key={p} className="flex items-start gap-2 text-muted-foreground">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 flex-none text-[var(--fy-700)]" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="font-semibold text-foreground">Work Permit Eligibility</p>
              <p className="mt-1 text-muted-foreground">{sim.workPermitEligibility}</p>
            </div>

            {sim.missingInformation.length > 0 ? (
              <div className="rounded-xl bg-[var(--fy-amber-bg)] p-3 text-[var(--fy-amber)]">
                <p className="font-semibold">Missing Profile Information</p>
                <ul className="mt-1 list-disc pl-4">
                  {sim.missingInformation.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div>
              <p className="font-semibold text-foreground">Recommendations &amp; Assumptions</p>
              <ul className="mt-1.5 grid gap-1 text-muted-foreground">
                {sim.recommendations.map((r) => (
                  <li key={r}>• {r}</li>
                ))}
                {sim.assumptions.map((a) => (
                  <li key={a} className="text-[11px] opacity-85">
                    • {a}
                  </li>
                ))}
              </ul>
            </div>

            {sim.counsellorNotes.length > 0 || sim.flaggedMissingByCounsellor.length > 0 ? (
              <div className="rounded-xl bg-[var(--fy-soft)] p-3">
                <p className="font-semibold text-[var(--fy-text)]">
                  Immigration Counsellor Review
                </p>
                {sim.counsellorNotes.map((n, i) => (
                  <p key={i} className="mt-1 text-foreground">
                    Note: {n}
                  </p>
                ))}
                {sim.flaggedMissingByCounsellor.map((f, i) => (
                  <p key={i} className="mt-1 flex items-center gap-1 text-[var(--fy-amber)]">
                    <AlertTriangle className="h-3.5 w-3.5" /> Flagged: {f}
                  </p>
                ))}
              </div>
            ) : null}
          </div>

          <RoleGate action="review_pr_simulation">
            <div className="mt-5 border-t border-border pt-4">
              <p className="mb-2 text-xs font-semibold">Counsellor Review Actions</p>
              <div className="grid gap-2">
                <FieldShell label="Add Recommendation Note">
                  <TextInput
                    value={counsellorNote}
                    onChange={(e) => setCounsellorNote(e.target.value)}
                    placeholder="e.g. Target CLB 9 before graduation..."
                  />
                </FieldShell>
                <FieldShell label="Flag Missing Information (Optional)">
                  <TextInput
                    value={flagText}
                    onChange={(e) => setFlagText(e.target.value)}
                    placeholder="e.g. Upload ECA reference..."
                  />
                </FieldShell>
                <button
                  type="button"
                  onClick={() => {
                    addCounsellorPrReview(sim.id, counsellorNote, flagText);
                    setCounsellorNote("");
                    setFlagText("");
                  }}
                  className="fy-primary fy-focus h-9 rounded-full px-4 text-xs font-semibold"
                >
                  Save Counsellor Review
                </button>
              </div>
            </div>
          </RoleGate>
        </Card>
      </div>

      <RightDrawer
        open={drawerStage !== null}
        onClose={() => setDrawerStage(null)}
        title={drawerStage ? `Stage ${drawerStage.order}: ${drawerStage.title}` : ""}
        subtitle={drawerStage ? `Estimated duration: ${drawerStage.estimatedDuration}` : undefined}
      >
        {drawerStage ? (
          <div className="grid gap-4 text-sm">
            <p className="text-muted-foreground">{drawerStage.description}</p>
            <div>
              <h3 className="text-xs font-semibold uppercase text-muted-foreground">Requirements</h3>
              <ul className="mt-1.5 list-disc pl-5 text-xs">
                {drawerStage.requirements.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase text-muted-foreground">Documents</h3>
              <ul className="mt-1.5 list-disc pl-5 text-xs">
                {drawerStage.documents.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase text-muted-foreground">Conditions</h3>
              <ul className="mt-1.5 list-disc pl-5 text-xs">
                {drawerStage.conditions.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase text-muted-foreground">Dependencies</h3>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {drawerStage.dependencies.map((dep) => (
                  <StatusBadge key={dep} tone="neutral">
                    {dep}
                  </StatusBadge>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </RightDrawer>
    </>
  );
}
