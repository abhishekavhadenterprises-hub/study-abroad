"use client";

import { useState } from "react";
import { Check, Lock, Moon, RotateCcw, Sparkles, Sun } from "lucide-react";
import { ACCENT_OPTIONS, TIMEZONE_OPTIONS } from "@/constants/cip";
import {
  LOCKED_ADVANCED_SETTINGS,
  UnlockContactModal,
} from "@/components/shared/unlock-contact-modal";
import {
  Card,
  CardTitle,
  CheckboxField,
  ConfirmDialog,
  FieldShell,
  PageHeader,
  SelectInput,
} from "@/components/shared/ui-kit";
import { DEFAULT_MATCHER_FILTERS, useCIPStore } from "@/store/cip-store";
import type { DateFormatOption } from "@/types/cip";

export function SettingsView() {
  const {
    preferences,
    updatePreferences,
    masterData,
    setMatcherFilters,
    resetDemoData,
    notifyToast,
  } = useCIPStore();

  const [resetOpen, setResetOpen] = useState(false);
  const [unlockSettingsOpen, setUnlockSettingsOpen] = useState(false);

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="Personalise appearance, currency, date formatting, notifications, and demo workspace controls."
        breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "Settings" }]}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>Appearance &amp; Regional Format</CardTitle>
          <div className="mt-4 grid gap-5">
            <div>
              <p className="mb-2 text-xs font-semibold text-muted-foreground">Theme</p>
              <div className="flex flex-wrap gap-2.5">
                {[
                  { id: "light" as const, label: "Light", icon: Sun },
                  { id: "dark" as const, label: "Dark", icon: Moon },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const on = preferences.theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updatePreferences({ theme: opt.id })}
                      className={`fy-focus inline-flex h-11 items-center gap-2 rounded-full pl-2 pr-4 text-sm font-medium ${
                        on
                          ? "bg-[var(--fy-soft)] shadow-[inset_0_0_0_2px_var(--fy-600)]"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      <span
                        className={`grid h-7 w-7 place-items-center rounded-full ${
                          on ? "fy-primary text-white" : "bg-card"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-muted-foreground">Accent Palette</p>
              <div className="flex flex-wrap gap-2.5">
                {ACCENT_OPTIONS.map((a) => {
                  const on = preferences.accent.toLowerCase() === a.hex.toLowerCase();
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        updatePreferences({ accent: a.hex });
                        notifyToast(`Accent updated to ${a.label}`, "success");
                      }}
                      className={`fy-focus inline-flex h-11 items-center gap-2 rounded-full pl-2 pr-4 text-sm font-medium ${
                        on
                          ? "bg-[var(--fy-soft)] shadow-[inset_0_0_0_2px_var(--fy-600)]"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      <span
                        className="grid h-7 w-7 place-items-center rounded-full text-white"
                        style={{ background: a.hex }}
                      >
                        {on ? <Check className="h-4 w-4" /> : null}
                      </span>
                      {a.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FieldShell label="Preferred Currency">
                <SelectInput
                  value={preferences.preferredCurrency}
                  onChange={(e) => updatePreferences({ preferredCurrency: e.target.value })}
                >
                  {masterData.currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>

              <FieldShell label="Date Format">
                <SelectInput
                  value={preferences.dateFormat}
                  onChange={(e) =>
                    updatePreferences({ dateFormat: e.target.value as DateFormatOption })
                  }
                >
                  <option value="MMM d, yyyy">Dec 16, 2026</option>
                  <option value="dd/MM/yyyy">16/12/2026</option>
                  <option value="MM/dd/yyyy">12/16/2026</option>
                  <option value="yyyy-MM-dd">2026-12-16</option>
                </SelectInput>
              </FieldShell>

              <FieldShell label="Timezone" className="sm:col-span-2">
                <SelectInput
                  value={preferences.timezone}
                  onChange={(e) => updatePreferences({ timezone: e.target.value })}
                >
                  {TIMEZONE_OPTIONS.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>
            </div>
          </div>
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardTitle>Notification Preferences</CardTitle>
            <div className="mt-4 grid gap-2.5">
              <CheckboxField
                checked={preferences.notifications.profileRecalc}
                label="Profile updates requiring recalculation"
                onChange={(v) =>
                  updatePreferences({
                    notifications: { ...preferences.notifications, profileRecalc: v },
                  })
                }
              />
              <CheckboxField
                checked={preferences.notifications.deadlines}
                label="Upcoming programme deadlines"
                onChange={(v) =>
                  updatePreferences({
                    notifications: { ...preferences.notifications, deadlines: v },
                  })
                }
              />
              <CheckboxField
                checked={preferences.notifications.consultations}
                label="Consultation bookings & changes"
                onChange={(v) =>
                  updatePreferences({
                    notifications: { ...preferences.notifications, consultations: v },
                  })
                }
              />
              <CheckboxField
                checked={preferences.notifications.loanUpdates}
                label="Updated education loan calculations"
                onChange={(v) =>
                  updatePreferences({
                    notifications: { ...preferences.notifications, loanUpdates: v },
                  })
                }
              />
              <CheckboxField
                checked={preferences.notifications.simulationUpdates}
                label="PR simulation & ruleset notifications"
                onChange={(v) =>
                  updatePreferences({
                    notifications: { ...preferences.notifications, simulationUpdates: v },
                  })
                }
              />
            </div>
          </Card>

          <Card>
            <CardTitle>Workspace &amp; Demo Controls</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Reset dashboard layout preferences or restore the initial demo dataset.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  updatePreferences({ sidebarCollapsed: false });
                  setMatcherFilters(DEFAULT_MATCHER_FILTERS);
                  notifyToast("Dashboard layout and search filters reset", "success");
                }}
                className="fy-ghost fy-focus inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold"
              >
                Reset Dashboard Layout
              </button>
              <button
                type="button"
                onClick={() => setResetOpen(true)}
                className="fy-focus inline-flex h-10 items-center gap-2 rounded-full bg-[var(--fy-rose-bg)] px-4 text-xs font-semibold text-[var(--fy-rose)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Demo Data
              </button>
            </div>
          </Card>
        </div>
      </div>

      <Card className="relative mt-4 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none select-none opacity-75 blur-[3.8px]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Advanced Security, Branding &amp; CRM Integrations</CardTitle>
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
              Enterprise Add-On
            </span>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {LOCKED_ADVANCED_SETTINGS.map((setting) => {
              const Icon = setting.icon;
              return (
                <div
                  key={setting.id}
                  className="rounded-2xl border border-border bg-muted/60 p-3.5"
                >
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <span className="grid h-7 w-7 place-items-center rounded-xl bg-card text-[var(--fy-700)]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="truncate">{setting.label}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">{setting.tagline}</p>
                  <div className="mt-3 flex items-center justify-between rounded-xl bg-card px-3 py-2 text-xs text-muted-foreground">
                    <span>Status</span>
                    <span className="font-semibold text-foreground">Configured</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-[rgb(245_247_244/0.42)] px-6 text-center backdrop-blur-[2px] dark:bg-[rgb(13_24_17/0.54)]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-card/90 px-3 py-1 text-[11px] font-semibold text-muted-foreground shadow-xs">
            <Sparkles className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
            Pro Workspace Settings Locked
          </span>
          <p className="max-w-lg text-xs font-medium text-foreground/90 sm:text-sm">
            Unlock white-label branding, SAML 2.0 SSO security, CRM API webhooks, and granular role access controls.
          </p>
          <button
            type="button"
            onClick={() => setUnlockSettingsOpen(true)}
            className="fy-primary fy-focus inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-semibold shadow-sm"
          >
            <Lock className="h-4 w-4" />
            Unlock Settings
          </button>
        </div>
      </Card>

      <UnlockContactModal
        open={unlockSettingsOpen}
        onClose={() => setUnlockSettingsOpen(false)}
        variant="settings"
      />

      <ConfirmDialog
        open={resetOpen}
        title="Reset All Demo Data?"
        description="All local demo edits, shortlisted items, saved PR scenarios, and loan calculations will be restored to initial defaults."
        confirmLabel="Confirm Reset"
        danger
        onConfirm={() => {
          setResetOpen(false);
          resetDemoData();
        }}
        onCancel={() => setResetOpen(false)}
      />
    </>
  );
}
