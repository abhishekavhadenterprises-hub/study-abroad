"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRightLeft,
  Compass,
  Copy,
  Edit3,
  Eye,
  MessageSquarePlus,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  Card,
  ConfirmDialog,
  EmptyState,
  MagneticButton,
  PageHeader,
  StatusBadge,
  TextInput,
} from "@/components/shared/ui-kit";
import { useCIPStore } from "@/store/cip-store";
import { formatDateValue } from "@/utils/format";

export function SavedScenariosView() {
  const router = useRouter();
  const {
    simulations,
    masterData,
    preferences,
    setActiveSimulation,
    setPrDraftInput,
    duplicateSimulation,
    renameSimulation,
    recalculateSimulation,
    deleteSimulation,
    toggleCompareSimulation,
    compareSimulationIds,
    openBookingModal,
    notifyToast,
  } = useCIPStore();

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const exportReport = (id: string) => {
    setActiveSimulation(id);
    router.push("/pr-simulator/results");
    window.setTimeout(() => {
      if (typeof window !== "undefined") window.print();
    }, 350);
  };

  return (
    <>
      <PageHeader
        title="Saved PR Scenarios"
        subtitle="Reopen, duplicate, rename, recalculate, compare, or export your saved Study-to-PR simulations."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "PR Pathway Simulator" },
          { label: "Saved Scenarios" },
        ]}
        actions={
          <MagneticButton variant="primary" onClick={() => router.push("/pr-simulator/new")}>
            <Plus className="h-4 w-4" />
            New Simulation
          </MagneticButton>
        }
      />

      {simulations.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No saved scenarios"
          description="Create your first Study-to-PR simulation to compare pathways and scores."
          action={
            <Link
              href="/pr-simulator/new"
              className="fy-primary inline-flex h-10 items-center rounded-full px-5 text-sm font-medium"
            >
              Create Simulation
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4">
          {simulations.map((s) => {
            const prog = masterData.programmes.find((p) => p.id === s.input.programmeId);
            const prov = masterData.provinces.find((pr) => pr.id === s.input.provinceId);
            const isCompared = compareSimulationIds.includes(s.id);

            return (
              <Card key={s.id}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    {renamingId === s.id ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <TextInput
                          value={renameText}
                          onChange={(e) => setRenameText(e.target.value)}
                          className="h-9 max-w-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const res = renameSimulation(s.id, renameText);
                            if (!res.ok) {
                              notifyToast(res.error ?? "Rename failed", "error");
                              return;
                            }
                            setRenamingId(null);
                          }}
                          className="fy-primary h-9 rounded-full px-4 text-xs font-semibold"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingId(null)}
                          className="fy-ghost h-9 rounded-full px-3 text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold">{s.scenarioName}</h2>
                        <StatusBadge
                          tone={
                            s.status === "Up to date"
                              ? "success"
                              : s.status === "Requires Recalculation"
                                ? "warning"
                                : "danger"
                          }
                        >
                          {s.status}
                        </StatusBadge>
                        {s.supported && s.estimatedCrsScore !== null ? (
                          <StatusBadge tone="info">Demo CRS {s.estimatedCrsScore}</StatusBadge>
                        ) : null}
                      </div>
                    )}

                    <p className="mt-1 text-xs text-muted-foreground">
                      {prog?.name ?? "Programme"} · {prov?.name ?? "Province"} · Ruleset{" "}
                      {s.rulesVersion} · Updated {formatDateValue(s.updatedAt, preferences.dateFormat)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSimulation(s.id);
                        router.push("/pr-simulator/results");
                      }}
                      className="fy-primary fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3.5 text-xs font-semibold"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPrDraftInput(s.input);
                        router.push("/pr-simulator/new");
                      }}
                      className="fy-chip fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingId(s.id);
                        setRenameText(s.scenarioName);
                      }}
                      className="fy-chip fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateSimulation(s.id)}
                      className="fy-chip fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCompareSimulation(s.id)}
                      className="fy-chip fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5" />
                      {isCompared ? "Compared" : "Compare"}
                    </button>
                    <button
                      type="button"
                      onClick={() => recalculateSimulation(s.id)}
                      className="fy-chip fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Recalculate
                    </button>
                    <button
                      type="button"
                      onClick={() => exportReport(s.id)}
                      className="fy-chip fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      PDF Report
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openBookingModal({
                          category: "Immigration Counselling",
                          relatedType: "simulation",
                          relatedRecordId: s.id,
                          relatedRecordLabel: s.scenarioName,
                        })
                      }
                      className="fy-chip fy-focus inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                      Consult
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${s.scenarioName}`}
                      onClick={() => setDeleteId(s.id)}
                      className="fy-focus grid h-8 w-8 place-items-center rounded-full bg-[var(--fy-rose-bg)] text-[var(--fy-rose)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={deleteId !== null}
        title="Delete Saved Scenario?"
        description="This permanently removes the selected PR simulation scenario from your saved list."
        confirmLabel="Delete Scenario"
        danger
        onConfirm={() => {
          if (deleteId) deleteSimulation(deleteId);
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </>
  );
}
