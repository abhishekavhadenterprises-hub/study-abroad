"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ArrowRight, RotateCcw, Save, Search } from "lucide-react";
import {
  Card,
  CardTitle,
  CheckboxField,
  CurrencyInput,
  FieldShell,
  MagneticButton,
  NumberInput,
  PageHeader,
  SearchableSelect,
  SelectInput,
  StepperBar,
  TextInput,
} from "@/components/shared/ui-kit";
import { buildSearchInputFromProfile } from "@/services/matching.service";
import { DEFAULT_MATCHER_FILTERS, useCIPStore } from "@/store/cip-store";
import type { AcademicRecord, ProgrammeMatchSearchInput } from "@/types/cip";

const FIND_STEPS = [
  { id: 1, title: "Academic Profile" },
  { id: 2, title: "Language Proficiency" },
  { id: 3, title: "Study Preferences" },
  { id: 4, title: "Budget" },
  { id: 5, title: "Review & Find Matches" },
];

export function FindProgrammesView() {
  const router = useRouter();
  const {
    profile,
    masterData,
    matcherSearchInput,
    setMatcherSearchInput,
    setMatcherFilters,
    updateStudentProfile,
    notifyToast,
  } = useCIPStore();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState<ProgrammeMatchSearchInput>(matcherSearchInput);
  const [updateProfileToo, setUpdateProfileToo] = useState(false);

  const patch = (p: Partial<ProgrammeMatchSearchInput>) =>
    setForm((prev) => ({ ...prev, ...p }));

  const provincesForCountry = masterData.provinces.filter(
    (pr) => !form.countryId || pr.countryId === form.countryId,
  );
  const citiesForScope = masterData.cities.filter(
    (ct) =>
      (!form.countryId || ct.countryId === form.countryId) &&
      (!form.provinceId || ct.provinceId === form.provinceId),
  );
  const universitiesForScope = masterData.universities.filter(
    (u) =>
      u.active &&
      (!form.countryId || u.countryId === form.countryId) &&
      (!form.provinceId || u.provinceId === form.provinceId) &&
      (!form.cityId || u.cityId === form.cityId),
  );

  const applyUpdateToProfile = () => {
    const nextProfile = { ...profile };
    if (form.countryId) nextProfile.preferredCountryIds = [form.countryId];
    if (form.studyLevelId) nextProfile.preferredStudyLevelIds = [form.studyLevelId];
    if (form.subjectCategoryId) nextProfile.preferredSubjectCategoryIds = [form.subjectCategoryId];
    if (form.preferredIntakeId) nextProfile.preferredIntakeId = form.preferredIntakeId;
    if (form.maxTuitionFees !== "") nextProfile.annualBudget = Number(form.maxTuitionFees);
    nextProfile.preferredCurrency = form.currency;
    nextProfile.scholarshipRequired = form.scholarshipOnly;
    updateStudentProfile(nextProfile);
  };

  const handleSavePreferences = () => {
    setMatcherSearchInput(form);
    if (updateProfileToo) {
      applyUpdateToProfile();
    } else {
      notifyToast("Search preferences saved for this session (profile untouched)", "success");
    }
  };

  const handleReset = () => {
    const def = buildSearchInputFromProfile(profile, masterData);
    setForm(def);
    setMatcherSearchInput(def);
    notifyToast("Reset search inputs to Central Student Profile defaults", "info");
  };

  const handleFindMatches = () => {
    if (form.maxTuitionFees !== "" && Number(form.maxTuitionFees) < 0) {
      notifyToast("Maximum tuition budget cannot be negative.", "error");
      return;
    }
    setMatcherSearchInput(form);
    setMatcherFilters({
      ...DEFAULT_MATCHER_FILTERS,
      countryId: form.countryId,
      provinceId: form.provinceId,
      cityId: form.cityId,
      universityId: form.universityId,
      studyLevelId: form.studyLevelId,
      subjectCategoryId: form.subjectCategoryId,
      intakeId: form.preferredIntakeId,
      scholarshipOnly: form.scholarshipOnly,
      maxTuition: form.maxTuitionFees,
      maxDuration: form.maxDurationMonths,
    });
    if (updateProfileToo) applyUpdateToProfile();
    router.push("/programme-matcher/matches");
  };

  return (
    <>
      <PageHeader
        title="Find Programmes"
        subtitle="Multi-step search pre-filled from your Central Student Profile. Adjust inputs freely without overwriting your profile unless requested."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Programme Matcher", href: "/programme-matcher/matches" },
          { label: "Find Programmes" },
        ]}
        actions={
          <>
            <MagneticButton variant="ghost" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" />
              Reset
            </MagneticButton>
            <MagneticButton variant="primary" onClick={handleFindMatches}>
              <Search className="h-4 w-4" />
              Find Matching Programmes
            </MagneticButton>
          </>
        }
      />

      <StepperBar steps={FIND_STEPS} currentStep={step} onStepClick={setStep} />

      <Card>
        {step === 1 ? (
          <div className="grid gap-4">
            <CardTitle>Step 1 — Academic Profile</CardTitle>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FieldShell label="Qualification">
                <SelectInput
                  value={form.qualificationId}
                  onChange={(e) => patch({ qualificationId: e.target.value })}
                >
                  <option value="">Select qualification...</option>
                  {masterData.qualifications.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.name}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>
              <FieldShell label="Grading System">
                <SelectInput
                  value={form.gradingSystem}
                  onChange={(e) =>
                    patch({ gradingSystem: e.target.value as AcademicRecord["gradingSystem"] })
                  }
                >
                  <option value="Percentage">Percentage (%)</option>
                  <option value="CGPA_10">CGPA (10-point)</option>
                  <option value="GPA_4">GPA (4-point)</option>
                </SelectInput>
              </FieldShell>
              <FieldShell label="Academic Score">
                <NumberInput
                  step="0.1"
                  min={0}
                  value={form.academicPercentage}
                  onChange={(e) =>
                    patch({ academicPercentage: e.target.value === "" ? "" : Number(e.target.value) })
                  }
                />
              </FieldShell>
              <FieldShell label="Work Experience (Years)">
                <NumberInput
                  step="0.5"
                  min={0}
                  value={form.workExperienceYears}
                  onChange={(e) =>
                    patch({
                      workExperienceYears: e.target.value === "" ? "" : Number(e.target.value),
                    })
                  }
                />
              </FieldShell>
              <FieldShell label="Backlogs">
                <NumberInput
                  min={0}
                  value={form.backlogs}
                  onChange={(e) =>
                    patch({ backlogs: e.target.value === "" ? "" : Number(e.target.value) })
                  }
                />
              </FieldShell>
              <FieldShell label="Study Gap (Years)">
                <NumberInput
                  step="0.5"
                  min={0}
                  value={form.studyGapYears}
                  onChange={(e) =>
                    patch({ studyGapYears: e.target.value === "" ? "" : Number(e.target.value) })
                  }
                />
              </FieldShell>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="grid gap-4">
            <CardTitle>Step 2 — Language Proficiency</CardTitle>
            <div className="grid gap-4 sm:grid-cols-3">
              <FieldShell label="Language Test">
                <SelectInput
                  value={form.languageTestId}
                  onChange={(e) => patch({ languageTestId: e.target.value })}
                >
                  {masterData.languageTests.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>
              <FieldShell label="Overall Score">
                <NumberInput
                  step="0.5"
                  min={0}
                  value={form.languageOverall}
                  onChange={(e) =>
                    patch({ languageOverall: e.target.value === "" ? "" : Number(e.target.value) })
                  }
                />
              </FieldShell>
              <FieldShell label="Minimum Sub-band Score">
                <NumberInput
                  step="0.5"
                  min={0}
                  value={form.languageMinBand}
                  onChange={(e) =>
                    patch({ languageMinBand: e.target.value === "" ? "" : Number(e.target.value) })
                  }
                />
              </FieldShell>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="grid gap-4">
            <CardTitle>Step 3 — Study Preferences</CardTitle>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FieldShell label="Destination Country">
                <SelectInput
                  value={form.countryId}
                  onChange={(e) =>
                    patch({ countryId: e.target.value, provinceId: "", cityId: "", universityId: "" })
                  }
                >
                  <option value="">All Countries</option>
                  {masterData.countries
                    .filter((c) => c.active)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </SelectInput>
              </FieldShell>
              <FieldShell label="Province / State">
                <SelectInput
                  value={form.provinceId}
                  onChange={(e) =>
                    patch({ provinceId: e.target.value, cityId: "", universityId: "" })
                  }
                >
                  <option value="">All Provinces / States</option>
                  {provincesForCountry.map((pr) => (
                    <option key={pr.id} value={pr.id}>
                      {pr.name}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>
              <FieldShell label="City">
                <SelectInput
                  value={form.cityId}
                  onChange={(e) => patch({ cityId: e.target.value, universityId: "" })}
                >
                  <option value="">All Cities</option>
                  {citiesForScope.map((ct) => (
                    <option key={ct.id} value={ct.id}>
                      {ct.name}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>
              <FieldShell label="Study Level">
                <SelectInput
                  value={form.studyLevelId}
                  onChange={(e) => patch({ studyLevelId: e.target.value })}
                >
                  <option value="">All Study Levels</option>
                  {masterData.studyLevels.map((sl) => (
                    <option key={sl.id} value={sl.id}>
                      {sl.name}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>
              <FieldShell label="Subject Category">
                <SelectInput
                  value={form.subjectCategoryId}
                  onChange={(e) => patch({ subjectCategoryId: e.target.value })}
                >
                  <option value="">All Subject Categories</option>
                  {masterData.subjectCategories.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.name}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>
              <FieldShell label="Preferred Intake">
                <SelectInput
                  value={form.preferredIntakeId}
                  onChange={(e) => patch({ preferredIntakeId: e.target.value })}
                >
                  <option value="">Any Intake</option>
                  {masterData.intakes.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.label}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>
              <FieldShell label="University">
                <SearchableSelect
                  value={form.universityId}
                  onChange={(val) => patch({ universityId: val })}
                  emptyLabel="All Universities"
                  options={universitiesForScope.map((u) => ({
                    value: u.id,
                    label: u.name,
                    sub: u.shortName,
                  }))}
                />
              </FieldShell>
              <FieldShell label="Programme Keyword">
                <TextInput
                  value={form.programmeQuery}
                  placeholder="e.g. Data Science, AI, MBA..."
                  onChange={(e) => patch({ programmeQuery: e.target.value })}
                />
              </FieldShell>
              <FieldShell label="Max Duration (Months)">
                <NumberInput
                  min={6}
                  max={60}
                  value={form.maxDurationMonths}
                  placeholder="e.g. 24"
                  onChange={(e) =>
                    patch({
                      maxDurationMonths: e.target.value === "" ? "" : Number(e.target.value),
                    })
                  }
                />
              </FieldShell>
            </div>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="grid gap-4">
            <CardTitle>Step 4 — Budget &amp; Scholarships</CardTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldShell label="Display Currency">
                <SelectInput
                  value={form.currency}
                  onChange={(e) => patch({ currency: e.target.value })}
                >
                  {masterData.currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>
              <FieldShell label="Maximum Annual Tuition Fees">
                <CurrencyInput
                  currency={form.currency}
                  value={form.maxTuitionFees}
                  onChange={(val) => patch({ maxTuitionFees: val })}
                />
              </FieldShell>
            </div>
            <CheckboxField
              checked={form.scholarshipOnly}
              label="Only prioritise programmes with active scholarship options"
              onChange={(c) => patch({ scholarshipOnly: c })}
            />
          </div>
        ) : null}

        {step === 5 ? (
          <div className="grid gap-4">
            <CardTitle>Step 5 — Review &amp; Find Matches</CardTitle>
            <p className="text-xs text-muted-foreground">
              The demo matching engine evaluates mandatory eligibility first, then calculates a
              weighted compatibility score (Academic 30%, Language 20%, Budget 20%, Preferences
              15%, Experience 10%, Intake 5%). Compatibility is kept separate from admission
              probability.
            </p>
            <div className="grid gap-3 rounded-2xl bg-muted/60 p-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="text-xs text-muted-foreground">Academic &amp; Experience</p>
                <p className="font-semibold">
                  {form.academicPercentage || "—"} ({form.gradingSystem}) ·{" "}
                  {form.workExperienceYears || 0} yrs exp
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Language</p>
                <p className="font-semibold">
                  {masterData.languageTests.find((t) => t.id === form.languageTestId)?.code ?? "Test"}{" "}
                  {form.languageOverall || "—"} (min band {form.languageMinBand || "—"})
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Destination &amp; Budget</p>
                <p className="font-semibold">
                  {masterData.countries.find((c) => c.id === form.countryId)?.name ?? "All Countries"} ·{" "}
                  {form.maxTuitionFees ? `${form.maxTuitionFees.toLocaleString()} ${form.currency}/yr` : "Any budget"}
                </p>
              </div>
            </div>

            <CheckboxField
              checked={updateProfileToo}
              label="Update My Profile with these study & budget preferences"
              description="Leave unchecked to experiment temporarily without altering your Central Student Profile."
              onChange={setUpdateProfileToo}
            />
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="fy-ghost fy-focus inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium disabled:opacity-45"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </button>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleSavePreferences}
              className="fy-ghost fy-focus inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium"
            >
              <Save className="h-4 w-4" />
              Save Preferences
            </button>
            {step < 5 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(5, s + 1))}
                className="fy-primary fy-focus inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium"
              >
                Next
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFindMatches}
                className="fy-primary fy-focus inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium"
              >
                <Search className="h-4 w-4" />
                Find Matching Programmes
              </button>
            )}
          </div>
        </div>
      </Card>
    </>
  );
}
