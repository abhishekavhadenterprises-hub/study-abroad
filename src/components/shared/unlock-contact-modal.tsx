"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Award,
  Building2,
  CheckCircle2,
  FileCheck2,
  KeyRound,
  Lock,
  Mail,
  Palette,
  PlaneTakeoff,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  E_OUT,
  FieldShell,
  SelectInput,
  TextInput,
} from "@/components/shared/ui-kit";
import { cn } from "@/lib/utils";
import { useCIPStore } from "@/store/cip-store";

export interface LockedModulePreview {
  id: string;
  label: string;
  tagline: string;
  icon: LucideIcon;
}

export const LOCKED_SIDEBAR_MODULES: LockedModulePreview[] = [
  {
    id: "visa-sop-studio",
    label: "Visa & SOP AI Studio",
    tagline: "Automated SOP drafts & visa checklist",
    icon: FileCheck2,
  },
  {
    id: "scholarship-pro",
    label: "Scholarship Finder Pro",
    tagline: "Merit grant matching & deadlines",
    icon: Award,
  },
  {
    id: "forex-housing",
    label: "Forex & Accommodation",
    tagline: "Student housing & remittance deals",
    icon: Building2,
  },
  {
    id: "direct-apply",
    label: "Direct Apply Tracker",
    tagline: "Multi-university portal sync",
    icon: PlaneTakeoff,
  },
];

export const LOCKED_ADVANCED_SETTINGS: LockedModulePreview[] = [
  {
    id: "white-label-branding",
    label: "White-Label Branding & Domain",
    tagline: "Custom domain CNAME, favicon & portal themes",
    icon: Palette,
  },
  {
    id: "sso-audit-security",
    label: "SSO, 2FA & Security Controls",
    tagline: "SAML 2.0 login enforcement & session limits",
    icon: ShieldCheck,
  },
  {
    id: "crm-api-webhooks",
    label: "API Keys & CRM Webhooks",
    tagline: "Live sync with HubSpot, Zoho & WhatsApp",
    icon: KeyRound,
  },
  {
    id: "granular-rbac",
    label: "Granular Role Permissions",
    tagline: "Field-level access & approval escalation rules",
    icon: SlidersHorizontal,
  },
];

const INQUIRY_TYPES = [
  "Individual Student Access",
  "Counsellor / Agency License",
  "University Partner Demo",
  "Enterprise / Custom Integration",
] as const;

export type UnlockContactVariant = "modules" | "settings";

function UnlockContactModalForm({
  variant,
  onClose,
}: {
  variant: UnlockContactVariant;
  onClose: () => void;
}) {
  const { profile, notifyToast } = useCIPStore();
  const isSettings = variant === "settings";
  const featureItems = isSettings ? LOCKED_ADVANCED_SETTINGS : LOCKED_SIDEBAR_MODULES;

  const [selectedModuleIds, setSelectedModuleIds] = useState<string[]>(
    featureItems.map((m) => m.id),
  );
  const [fullName, setFullName] = useState(profile.fullName || "");
  const [email, setEmail] = useState(profile.email || "");
  const [phone, setPhone] = useState(profile.mobileNumber || "");
  const [inquiryType, setInquiryType] = useState<string>(INQUIRY_TYPES[0]);
  const [message, setMessage] = useState(
    isSettings
      ? "Hi CIP team, we would like to unlock advanced workspace settings (branding, SSO security, API webhooks, and custom role controls)."
      : "Hi CIP team, I would like to unlock access to these upcoming modules and learn about availability.",
  );
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const toggleModule = (id: string) => {
    setSelectedModuleIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address so we can reply.");
      return;
    }
    if (selectedModuleIds.length === 0) {
      setError(
        isSettings
          ? "Select at least one locked setting you would like to unlock."
          : "Select at least one locked module you are interested in unlocking.",
      );
      return;
    }
    if (!message.trim()) {
      setError("Please include a short message for our team.");
      return;
    }

    const refCode = `CIP-${String(Date.now()).slice(-6)}`;
    setSubmittedRef(refCode);
    notifyToast(`Unlock inquiry ${refCode} sent! Our team will contact you shortly.`, "success");
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={
        isSettings
          ? "Contact Us to Unlock Pro Settings"
          : "Contact Us to Unlock Premium Modules"
      }
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.98 }}
      transition={{ duration: 0.25, ease: E_OUT }}
      className="fy-scroll relative z-10 max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-[24px] bg-card p-6 shadow-[var(--fy-pop)]"
    >
      <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 flex-none place-items-center rounded-2xl bg-[var(--fy-soft)] text-[var(--fy-700)]">
            <Lock className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold tracking-[-0.02em]">
                {isSettings
                  ? "Contact Us to Unlock Settings"
                  : "Contact Us to Unlock Modules"}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--fy-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[var(--fy-700)]">
                <Sparkles className="h-3 w-3" />
                Pro
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {isSettings
                ? "Request enterprise controls, SSO security, custom branding, and API integrations."
                : "Request early access or custom licensing for add-on CIP Study Abroad modules."}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close contact form"
          className="fy-focus grid h-9 w-9 flex-none place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {submittedRef ? (
        <div className="mt-5 space-y-4">
          <div className="rounded-[20px] border border-[var(--fy-ok)]/30 bg-[var(--fy-soft)]/55 p-5 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[var(--fy-700)] text-white">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <h3 className="mt-3 text-base font-semibold text-foreground">
              Request Received ({submittedRef})
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Thank you, <span className="font-semibold text-foreground">{fullName}</span>. Our
              onboarding team will contact you at{" "}
              <span className="font-semibold text-foreground">{email}</span> within 1 business day
              with unlock details.
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {featureItems
                .filter((m) => selectedModuleIds.includes(m.id))
                .map((mod) => (
                  <span
                    key={mod.id}
                    className="rounded-full bg-card px-2.5 py-1 text-[11px] font-medium text-foreground shadow-xs"
                  >
                    {mod.label}
                  </span>
                ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSubmittedRef(null)}
              className="fy-ghost fy-focus h-10 rounded-full px-4 text-xs font-medium"
            >
              Send Another Message
            </button>
            <button
              type="button"
              onClick={onClose}
              className="fy-primary fy-focus h-10 rounded-full px-5 text-sm font-semibold"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error ? (
            <div
              role="alert"
              className="rounded-xl bg-[var(--fy-rose-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--fy-rose)] shadow-[inset_0_0_0_1px_currentColor]"
            >
              {error}
            </div>
          ) : null}

          <div>
            <p className="mb-2 text-xs font-semibold text-foreground">
              {isSettings ? "Select Settings to Unlock" : "Select Modules to Unlock"}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {featureItems.map((mod) => {
                const Icon = mod.icon;
                const active = selectedModuleIds.includes(mod.id);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => toggleModule(mod.id)}
                    aria-pressed={active}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors",
                      active
                        ? "border-[var(--fy-700)] bg-[var(--fy-soft)]/70 text-foreground"
                        : "border-border bg-muted/50 text-muted-foreground hover:bg-muted",
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 flex-none",
                        active ? "text-[var(--fy-700)]" : "text-muted-foreground",
                      )}
                    />
                    <span className="min-w-0 flex-1 truncate text-xs font-medium">{mod.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FieldShell label="Full Name" required>
              <TextInput
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                required
              />
            </FieldShell>

            <FieldShell label="Email Address" required>
              <TextInput
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </FieldShell>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FieldShell label="Phone / WhatsApp">
              <TextInput
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </FieldShell>

            <FieldShell label="Inquiry Type">
              <SelectInput value={inquiryType} onChange={(e) => setInquiryType(e.target.value)}>
                {INQUIRY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </SelectInput>
            </FieldShell>
          </div>

          <FieldShell label="Message" required>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us about your team size, target intake, or unlock requirements..."
              className="w-full rounded-xl border-[1.5px] border-border bg-muted p-3 text-sm text-foreground outline-none transition focus-visible:border-[var(--fy-600)]"
              required
            />
          </FieldShell>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Mail className="h-3.5 w-3.5" />
              support@cipstudyabroad.demo
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="fy-ghost fy-focus h-10 rounded-full px-4 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="fy-primary fy-focus inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-semibold"
              >
                <Send className="h-3.5 w-3.5" />
                Contact Us
              </button>
            </div>
          </div>
        </form>
      )}
    </motion.div>
  );
}

export function UnlockContactModal({
  open,
  onClose,
  variant = "modules",
}: {
  open: boolean;
  onClose: () => void;
  variant?: UnlockContactVariant;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, open]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[72] grid place-items-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            aria-label="Close contact us modal"
            className="absolute inset-0 bg-[rgb(13_24_17/0.45)] backdrop-blur-[3px]"
            onClick={onClose}
          />
          <UnlockContactModalForm
            key={`unlock-contact-${variant}`}
            variant={variant}
            onClose={onClose}
          />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
