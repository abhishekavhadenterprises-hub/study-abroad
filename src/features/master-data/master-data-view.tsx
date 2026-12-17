"use client";

import { useMemo, useState } from "react";
import { Plus, Power, ShieldCheck, Trash2 } from "lucide-react";
import {
  Card,
  CardTitle,
  FieldShell,
  MagneticButton,
  PageHeader,
  PaginationBar,
  PermissionDeniedCard,
  RightDrawer,
  SelectInput,
  StatusBadge,
  TextInput,
} from "@/components/shared/ui-kit";
import { type MasterEntityKey } from "@/services/master-data.service";
import { useCIPStore } from "@/store/cip-store";
import type { MasterBase } from "@/types/cip";

const MASTER_ENTITIES: { key: MasterEntityKey; label: string }[] = [
  { key: "countries", label: "1. Country Master" },
  { key: "provinces", label: "2. Province & State Master" },
  { key: "cities", label: "3. City Master" },
  { key: "universities", label: "4. University Master" },
  { key: "programmes", label: "5. Programme Master" },
  { key: "studyLevels", label: "6. Study Level Master" },
  { key: "qualifications", label: "7. Qualification Master" },
  { key: "subjectCategories", label: "8. Subject Category Master" },
  { key: "eligibilities", label: "9. Academic Eligibility Master" },
  { key: "languageTests", label: "10. Language Test Master" },
  { key: "languageRules", label: "11. Language Score Rules" },
  { key: "intakes", label: "12. Intake Master" },
  { key: "tuitionFees", label: "13. Tuition Fee Master" },
  { key: "livingExpenses", label: "14. Living Expense Master" },
  { key: "scholarships", label: "15. Scholarship Master" },
  { key: "immigrationRules", label: "16. Immigration Rules Master" },
  { key: "crsRules", label: "17. CRS Rules Master" },
  { key: "lenders", label: "18. Lender Master" },
  { key: "loanSchemes", label: "19. Loan Scheme Master" },
  { key: "currencies", label: "20. Currency Master" },
  { key: "exchangeRates", label: "21. Exchange Rate Master" },
  { key: "counsellors", label: "22. Counsellor Master" },
  { key: "consultationSlots", label: "23. Consultation Slot Master" },
  { key: "documentRequirements", label: "24. Document Requirement Master" },
  { key: "rolePermissions", label: "25. User Role & Permission Master" },
];

const PAGE_SIZE = 10;

function summariseRecord(rec: Record<string, unknown>): { title: string; subtitle: string } {
  const title =
    String(
      rec.name ??
        rec.label ??
        rec.title ??
        rec.version ??
        rec.code ??
        (rec.fromCurrency ? `${rec.fromCurrency} → ${rec.toCurrency}` : rec.id),
    );
  const subtitleParts: string[] = [];
  if (rec.code && rec.code !== title) subtitleParts.push(String(rec.code));
  if (rec.annualAmount !== undefined) subtitleParts.push(`${rec.annualAmount} ${rec.currencyCode ?? ""}`);
  if (rec.annualLivingAmount !== undefined)
    subtitleParts.push(`${rec.annualLivingAmount} ${rec.currencyCode ?? ""}`);
  if (rec.rate !== undefined) subtitleParts.push(`Rate: ${rec.rate}`);
  if (rec.interestRatePercent !== undefined) subtitleParts.push(`${rec.interestRatePercent}% p.a.`);
  if (rec.date && rec.startTime) subtitleParts.push(`${rec.date} ${rec.startTime}`);
  if (rec.minPercentage !== undefined) subtitleParts.push(`Min ${rec.minPercentage}%`);
  if (rec.minOverall !== undefined) subtitleParts.push(`Min Overall ${rec.minOverall}`);
  if (rec.category && typeof rec.category === "string") subtitleParts.push(rec.category);
  return {
    title,
    subtitle: subtitleParts.join(" · ") || `ID: ${String(rec.id)}`,
  };
}

export function MasterDataView() {
  const {
    can,
    masterData,
    activityLogs,
    addMasterRecord,
    updateMasterRecord,
    toggleMasterRecordActive,
    deleteMasterRecord,
    notifyToast,
  } = useCIPStore();

  const [entityKey, setEntityKey] = useState<MasterEntityKey>("countries");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [page, setPage] = useState(1);
  const [editingJson, setEditingJson] = useState<string>("");
  const [editingMode, setEditingMode] = useState<"add" | "edit" | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  const records = useMemo(
    () => (masterData[entityKey] as unknown as (MasterBase & Record<string, unknown>)[]) ?? [],
    [entityKey, masterData],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter === "active" && !r.active) return false;
      if (statusFilter === "inactive" && r.active) return false;
      if (q && !JSON.stringify(r).toLowerCase().includes(q)) return false;
      return true;
    });
  }, [records, search, statusFilter]);

  if (!can("manage_master_data")) {
    return (
      <>
        <PageHeader
          title="Master Data Management"
          subtitle="Centralised configuration for all 25 CIP study abroad, immigration, and lending master tables."
          breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "Admin" }]}
        />
        <PermissionDeniedCard actionLabel="Master Data Management" />
      </>
    );
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openAddDrawer = () => {
    const template = records[0]
      ? {
          ...records[0],
          id: `${entityKey.slice(0, 3)}-${Date.now()}`,
          updatedAt: new Date().toISOString().slice(0, 10),
          active: true,
        }
      : { id: `${entityKey}-${Date.now()}`, active: true, updatedAt: new Date().toISOString().slice(0, 10) };
    setEditingJson(JSON.stringify(template, null, 2));
    setEditError(null);
    setEditingMode("add");
  };

  const openEditDrawer = (rec: Record<string, unknown>) => {
    setEditingJson(JSON.stringify(rec, null, 2));
    setEditError(null);
    setEditingMode("edit");
  };

  const saveDrawer = () => {
    try {
      const parsed = JSON.parse(editingJson) as MasterBase & Record<string, unknown>;
      if (!parsed.id || typeof parsed.id !== "string") {
        setEditError("Record must include a non-empty string id.");
        return;
      }
      parsed.updatedAt = new Date().toISOString().slice(0, 10);
      const res =
        editingMode === "add"
          ? addMasterRecord(entityKey, parsed as never)
          : updateMasterRecord(entityKey, parsed as never);
      if (!res.ok) {
        setEditError(res.error ?? "Operation failed.");
        return;
      }
      setEditingMode(null);
    } catch {
      setEditError("Invalid JSON syntax. Please check braces and quotes.");
    }
  };

  return (
    <>
      <PageHeader
        title="Master Data Management"
        subtitle="Manage all 25 centralised master tables. Referenced records cannot be deleted — deactivate them to preserve historical integrity."
        breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "Admin Master Data" }]}
        actions={
          <MagneticButton variant="primary" onClick={openAddDrawer}>
            <Plus className="h-4 w-4" />
            Add Record
          </MagneticButton>
        }
      />

      <Card className="mb-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <FieldShell label="Select Master Table (25 Entities)">
            <SelectInput
              value={entityKey}
              onChange={(e) => {
                setEntityKey(e.target.value as MasterEntityKey);
                setPage(1);
              }}
            >
              {MASTER_ENTITIES.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label} ({(masterData[m.key] as unknown[]).length})
                </option>
              ))}
            </SelectInput>
          </FieldShell>
          <FieldShell label="Search Records">
            <TextInput
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by name, code, ID..."
            />
          </FieldShell>
          <FieldShell label="Status Filter">
            <SelectInput
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as typeof statusFilter);
                setPage(1);
              }}
            >
              <option value="all">All ({records.length})</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </SelectInput>
          </FieldShell>
        </div>
      </Card>

      <Card className="mb-4 overflow-x-auto">
        <table className="w-full min-w-[620px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs uppercase text-muted-foreground">
              <th className="py-2.5 pr-3">Record</th>
              <th className="py-2.5 px-3">Details</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 pl-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {pageRows.map((rec) => {
              const sum = summariseRecord(rec);
              return (
                <tr key={rec.id}>
                  <td className="py-3 pr-3 font-semibold">{sum.title}</td>
                  <td className="py-3 px-3 text-xs text-muted-foreground">{sum.subtitle}</td>
                  <td className="py-3 px-3">
                    <StatusBadge tone={rec.active ? "success" : "neutral"}>
                      {rec.active ? "Active" : "Inactive"}
                    </StatusBadge>
                  </td>
                  <td className="py-3 pl-3">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditDrawer(rec)}
                        className="fy-chip fy-focus rounded-full px-3 py-1 text-xs font-medium"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleMasterRecordActive(entityKey, rec.id)}
                        className="fy-chip fy-focus inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium"
                      >
                        <Power className="h-3 w-3" />
                        {rec.active ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${sum.title}`}
                        onClick={() => {
                          const res = deleteMasterRecord(entityKey, rec.id);
                          if (!res.ok) {
                            notifyToast(res.error ?? "Delete blocked by dependency check", "error");
                          }
                        }}
                        className="fy-focus grid h-7 w-7 place-items-center rounded-full bg-[var(--fy-rose-bg)] text-[var(--fy-rose)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <PaginationBar
          page={safePage}
          totalPages={totalPages}
          totalItems={filtered.length}
          onPageChange={setPage}
        />
      </Card>

      {/* Activity Logs */}
      <Card>
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[var(--fy-700)]" />
          <CardTitle>Recent Admin &amp; Portal Activity Log</CardTitle>
        </div>
        <ul className="mt-3 grid gap-2 text-xs">
          {activityLogs.slice(0, 8).map((log) => (
            <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted px-3 py-2">
              <span>
                <b>{log.actorName}</b> ({log.actorRole}) — {log.action}
              </span>
              <span className="text-muted-foreground">
                {log.entityType} · {log.timestamp}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <RightDrawer
        open={editingMode !== null}
        onClose={() => setEditingMode(null)}
        title={editingMode === "add" ? `Add ${entityKey} Record` : `Edit ${entityKey} Record`}
        subtitle="Changes propagate immediately and flag downstream PR/Loan records when fees, rules, or FX rates change."
      >
        <div className="grid gap-3">
          {editError ? (
            <p className="rounded-xl bg-[var(--fy-rose-bg)] p-3 text-xs font-medium text-[var(--fy-rose)]">
              {editError}
            </p>
          ) : null}
          <FieldShell label="Record Payload (JSON)">
            <textarea
              rows={16}
              value={editingJson}
              onChange={(e) => setEditingJson(e.target.value)}
              className="w-full rounded-xl border border-border bg-muted p-3 font-mono text-xs outline-none focus-visible:border-[var(--fy-600)]"
            />
          </FieldShell>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingMode(null)}
              className="fy-ghost h-10 rounded-full px-4 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={saveDrawer}
              className="fy-primary h-10 rounded-full px-5 text-xs font-semibold"
            >
              Save Master Record
            </button>
          </div>
        </div>
      </RightDrawer>
    </>
  );
}
