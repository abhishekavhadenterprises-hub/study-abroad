import type {
  AcademicRecord,
  DateFormatOption,
  ExchangeRateMaster,
  StudentProfile,
  WorkExperienceRecord,
} from "@/types/cip";

export function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "CI"
  );
}

export function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "cip";
}

export function calculateAgeFromDob(dob: string, asOf: Date = new Date()): number | null {
  if (!dob) return null;
  const birth = new Date(`${dob}T12:00:00`);
  if (Number.isNaN(birth.getTime())) return null;
  if (birth > asOf) return null;
  let age = asOf.getFullYear() - birth.getFullYear();
  const m = asOf.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && asOf.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

export function normalizeAcademicPercentage(
  system: AcademicRecord["gradingSystem"],
  obtained: number,
  max: number,
): number {
  if (!Number.isFinite(obtained) || !Number.isFinite(max) || max <= 0 || obtained < 0) {
    return 0;
  }
  const clamped = Math.min(obtained, max);
  if (system === "Percentage") {
    return Math.round((clamped / max) * 1000) / 10;
  }
  if (system === "CGPA_10") {
    // Common academic conversion heuristic for 10-point CGPA
    return Math.round(((clamped / max) * 100) * 10) / 10;
  }
  // 4-point GPA
  return Math.round(((clamped / max) * 100) * 10) / 10;
}

/**
 * Merges overlapping employment date ranges so overlapping jobs are never double-counted.
 * Returns total years rounded to 1 decimal place and total whole months.
 */
export function calculateNonOverlappingExperience(
  records: WorkExperienceRecord[],
  todayIso: string = new Date().toISOString().slice(0, 10),
): { totalMonths: number; totalYears: number } {
  const intervals: [number, number][] = [];
  for (const r of records) {
    if (!r.startDate) continue;
    const start = new Date(`${r.startDate}T12:00:00`).getTime();
    const endRaw = r.currentlyWorking || !r.endDate ? todayIso : r.endDate;
    const end = new Date(`${endRaw}T12:00:00`).getTime();
    if (Number.isNaN(start) || Number.isNaN(end) || end < start) continue;
    intervals.push([start, end]);
  }
  if (intervals.length === 0) return { totalMonths: 0, totalYears: 0 };
  intervals.sort((a, b) => a[0] - b[0]);

  const merged: [number, number][] = [intervals[0]];
  for (let i = 1; i < intervals.length; i++) {
    const [s, e] = intervals[i];
    const last = merged[merged.length - 1];
    if (s <= last[1]) {
      last[1] = Math.max(last[1], e);
    } else {
      merged.push([s, e]);
    }
  }

  const totalDays = merged.reduce((sum, [s, e]) => sum + Math.max(0, (e - s) / 86_400_000), 0);
  const totalMonths = Math.max(0, Math.round(totalDays / 30.4375));
  const totalYears = Math.round((totalMonths / 12) * 10) / 10;
  return { totalMonths, totalYears };
}

export function convertCurrency(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  exchangeRates: ExchangeRateMaster[],
): { value: number; rateUsed: number | null; missingRate: boolean } {
  if (!Number.isFinite(amount)) return { value: 0, rateUsed: null, missingRate: true };
  if (fromCurrency === toCurrency) return { value: amount, rateUsed: 1, missingRate: false };

  const direct = exchangeRates.find(
    (r) => r.active && r.fromCurrency === fromCurrency && r.toCurrency === toCurrency,
  );
  if (direct && direct.rate > 0) {
    return { value: amount * direct.rate, rateUsed: direct.rate, missingRate: false };
  }

  const inverse = exchangeRates.find(
    (r) => r.active && r.fromCurrency === toCurrency && r.toCurrency === fromCurrency,
  );
  if (inverse && inverse.rate > 0) {
    const rate = 1 / inverse.rate;
    return { value: amount * rate, rateUsed: rate, missingRate: false };
  }

  // Triangulate via USD
  const fromToUsd =
    fromCurrency === "USD"
      ? 1
      : exchangeRates.find((r) => r.active && r.fromCurrency === fromCurrency && r.toCurrency === "USD")
          ?.rate ??
        (() => {
          const inv = exchangeRates.find(
            (r) => r.active && r.fromCurrency === "USD" && r.toCurrency === fromCurrency,
          );
          return inv && inv.rate > 0 ? 1 / inv.rate : null;
        })();

  const usdToTarget =
    toCurrency === "USD"
      ? 1
      : exchangeRates.find((r) => r.active && r.fromCurrency === "USD" && r.toCurrency === toCurrency)
          ?.rate ??
        (() => {
          const inv = exchangeRates.find(
            (r) => r.active && r.fromCurrency === toCurrency && r.toCurrency === "USD",
          );
          return inv && inv.rate > 0 ? 1 / inv.rate : null;
        })();

  if (fromToUsd && usdToTarget) {
    const rate = fromToUsd * usdToTarget;
    return { value: amount * rate, rateUsed: rate, missingRate: false };
  }

  return { value: amount, rateUsed: null, missingRate: true };
}

export function formatCurrency(amount: number, currencyCode: string = "CAD"): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currencyCode,
      maximumFractionDigits: currencyCode === "INR" ? 0 : 0,
    }).format(safe);
  } catch {
    return `${currencyCode} ${Math.round(safe).toLocaleString("en-US")}`;
  }
}

export function formatDateValue(
  isoDate: string,
  format: DateFormatOption = "MMM d, yyyy",
): string {
  if (!isoDate) return "—";
  const d = isoDate.includes("T") ? new Date(isoDate) : new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;

  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");

  switch (format) {
    case "dd/MM/yyyy":
      return `${dd}/${mm}/${yyyy}`;
    case "MM/dd/yyyy":
      return `${mm}/${dd}/${yyyy}`;
    case "yyyy-MM-dd":
      return `${yyyy}-${mm}-${dd}`;
    case "MMM d, yyyy":
    default:
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(d);
  }
}

export interface ProfileCompletenessResult {
  percentage: number;
  completedCount: number;
  totalChecks: number;
  missingItems: { section: string; label: string; step: number }[];
}

export function calculateProfileCompleteness(profile: StudentProfile): ProfileCompletenessResult {
  const checks: { section: string; label: string; step: number; ok: boolean }[] = [
    { section: "Personal", label: "Full name", step: 1, ok: Boolean(profile.fullName.trim()) },
    { section: "Personal", label: "Email address", step: 1, ok: Boolean(profile.email.trim()) },
    { section: "Personal", label: "Mobile number", step: 1, ok: Boolean(profile.mobileNumber.trim()) },
    { section: "Personal", label: "Date of birth", step: 1, ok: Boolean(profile.dateOfBirth) },
    { section: "Personal", label: "Nationality", step: 1, ok: Boolean(profile.nationality.trim()) },
    { section: "Personal", label: "Current country & city", step: 1, ok: Boolean(profile.currentCountry.trim() && profile.currentCity.trim()) },
    { section: "Academic", label: "At least one academic record", step: 2, ok: profile.academicRecords.length > 0 },
    {
      section: "Academic",
      label: "Academic institution & grades",
      step: 2,
      ok: profile.academicRecords.some((a) => Boolean(a.institution.trim()) && a.normalizedPercentage > 0),
    },
    { section: "Language", label: "Language test record", step: 3, ok: profile.languageTests.length > 0 },
    {
      section: "Experience",
      label: "Employment status specified",
      step: 4,
      ok: profile.employmentStatus === "Student" || profile.employmentStatus === "Fresher" || profile.workExperiences.length > 0,
    },
    { section: "Preferences", label: "Preferred destination country", step: 5, ok: profile.preferredCountryIds.length > 0 },
    { section: "Preferences", label: "Preferred study level & intake", step: 5, ok: profile.preferredStudyLevelIds.length > 0 && Boolean(profile.preferredIntakeId) },
    { section: "Preferences", label: "Annual budget", step: 5, ok: profile.annualBudget > 0 },
    {
      section: "Financial",
      label: "Savings / family contribution / income",
      step: 6,
      ok: profile.personalSavings + profile.familyContribution + profile.annualFamilyIncome > 0,
    },
  ];

  const completedCount = checks.filter((c) => c.ok).length;
  const totalChecks = checks.length;
  const percentage = Math.round((completedCount / totalChecks) * 100);
  const missingItems = checks
    .filter((c) => !c.ok)
    .map(({ section, label, step }) => ({ section, label, step }));

  return { percentage, completedCount, totalChecks, missingItems };
}
