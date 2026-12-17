"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Edit3,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import {
  Avatar,
  Card,
  CardTitle,
  CheckboxField,
  CurrencyInput,
  FieldShell,
  MagneticButton,
  MultiSelect,
  NumberInput,
  PageHeader,
  SelectInput,
  StatusBadge,
  StepperBar,
  TextInput,
} from "@/components/shared/ui-kit";
import { useCIPStore } from "@/store/cip-store";
import type {
  AcademicRecord,
  LanguageTestRecord,
  StudentProfile,
  WorkExperienceRecord,
} from "@/types/cip";
import {
  calculateAgeFromDob,
  calculateNonOverlappingExperience,
  calculateProfileCompleteness,
  normalizeAcademicPercentage,
} from "@/utils/format";
import {
  validateAcademicRecord,
  validateLanguageRecord,
  validatePersonalStep,
  validateWorkRecord,
} from "@/validations/cip";

const PROFILE_STEPS = [
  { id: 1, title: "Personal Info" },
  { id: 2, title: "Academics" },
  { id: 3, title: "Language" },
  { id: 4, title: "Experience" },
  { id: 5, title: "Preferences" },
  { id: 6, title: "Financial" },
  { id: 7, title: "Review & Save" },
];

const PHOTO_TINTS = ["#cdeedb", "#f4c9b4", "#cfd6f7", "#f5dfb5", "#e5d3f5", "#c9ebf0"];

export function StudentProfileView() {
  const { profile, masterData, can, updateStudentProfile, notifyToast } = useCIPStore();

  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<StudentProfile>(profile);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Sync draft when external Reset Demo Data changes profile
  const [prevProfileTs, setPrevProfileTs] = useState(profile.updatedAt);
  if (prevProfileTs !== profile.updatedAt) {
    setPrevProfileTs(profile.updatedAt);
    setDraft(profile);
    setDirty(false);
  }

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const patchDraft = (patch: Partial<StudentProfile>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  };

  const completeness = useMemo(() => calculateProfileCompleteness(draft), [draft]);
  const expSummary = useMemo(
    () => calculateNonOverlappingExperience(draft.workExperiences),
    [draft.workExperiences],
  );
  const age = useMemo(() => calculateAgeFromDob(draft.dateOfBirth), [draft.dateOfBirth]);

  const validateCurrentStep = (targetStep: number): boolean => {
    const nextErrors: Record<string, string> = {};
    if (targetStep === 1) {
      for (const issue of validatePersonalStep(draft)) {
        nextErrors[issue.field] = `${issue.message} ${issue.recovery}`;
      }
    } else if (targetStep === 2) {
      draft.academicRecords.forEach((rec, idx) => {
        for (const issue of validateAcademicRecord(rec, draft.academicRecords)) {
          nextErrors[`acad-${idx}-${issue.field}`] = `${issue.message} ${issue.recovery}`;
        }
      });
    } else if (targetStep === 3) {
      draft.languageTests.forEach((rec, idx) => {
        const master = masterData.languageTests.find((t) => t.id === rec.testId);
        for (const issue of validateLanguageRecord(rec, master, draft.languageTests)) {
          nextErrors[`lang-${idx}-${issue.field}`] = `${issue.message} ${issue.recovery}`;
        }
      });
    } else if (targetStep === 4) {
      draft.workExperiences.forEach((rec, idx) => {
        for (const issue of validateWorkRecord(rec, draft.workExperiences)) {
          nextErrors[`work-${idx}-${issue.field}`] = `${issue.message} ${issue.recovery}`;
        }
      });
    } else if (targetStep === 5) {
      if (draft.annualBudget < 0) {
        nextErrors.annualBudget = "Annual budget cannot be negative.";
      }
    } else if (targetStep === 6) {
      if (draft.personalSavings < 0 || draft.familyContribution < 0 || draft.preferredLoanAmount < 0) {
        nextErrors.financial = "Financial amounts cannot be negative.";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSaveDraft = () => {
    if (!can("edit_own_profile")) {
      notifyToast("Current demo role cannot edit student profile.", "error");
      return;
    }
    updateStudentProfile(draft);
    setDirty(false);
  };

  const handleSaveAndContinue = () => {
    if (!validateCurrentStep(step)) {
      notifyToast("Please resolve highlighted fields before continuing.", "error");
      return;
    }
    if (can("edit_own_profile")) {
      updateStudentProfile(draft, true);
      setDirty(false);
    }
    if (step < 7) setStep((s) => s + 1);
    else {
      updateStudentProfile(draft);
      setDirty(false);
    }
  };

  const addAcademicRecord = () => {
    const newRec: AcademicRecord = {
      id: `acad-${Date.now()}`,
      qualificationId: masterData.qualifications[0]?.id ?? "q-hs",
      qualificationType: "Full-time",
      institution: "",
      specialisation: "",
      gradingSystem: "Percentage",
      obtainedMarks: 75,
      maximumMarks: 100,
      normalizedPercentage: 75,
      passingYear: 2024,
      backlogs: 0,
      educationGapMonths: 0,
      educationGapExplanation: "",
    };
    patchDraft({ academicRecords: [...draft.academicRecords, newRec] });
  };

  const updateAcademicAt = (idx: number, patch: Partial<AcademicRecord>) => {
    const next = draft.academicRecords.map((r, i) => {
      if (i !== idx) return r;
      const merged = { ...r, ...patch };
      merged.normalizedPercentage = normalizeAcademicPercentage(
        merged.gradingSystem,
        merged.obtainedMarks,
        merged.maximumMarks,
      );
      return merged;
    });
    patchDraft({ academicRecords: next });
  };

  const addLanguageRecord = () => {
    const defaultTest = masterData.languageTests[0];
    const newLang: LanguageTestRecord = {
      id: `lang-${Date.now()}`,
      testId: defaultTest?.id ?? "lt-ielts",
      testCode: defaultTest?.code ?? "IELTS",
      listening: 7,
      reading: 7,
      writing: 6.5,
      speaking: 7,
      overall: 7,
      examDate: "",
      status: "Planned",
    };
    patchDraft({ languageTests: [...draft.languageTests, newLang] });
  };

  const addWorkRecord = () => {
    const newWork: WorkExperienceRecord = {
      id: `work-${Date.now()}`,
      companyName: "",
      designation: "",
      occupation: "",
      industry: "",
      country: draft.currentCountry || "India",
      startDate: "2024-01-01",
      endDate: "",
      currentlyWorking: false,
      employmentType: "Full-time",
    };
    patchDraft({
      employmentStatus: "Employed",
      workExperiences: [...draft.workExperiences, newWork],
    });
  };

  return (
    <>
      <PageHeader
        title="My Student Profile"
        subtitle="Central source of truth feeding Programme Matcher, Study-to-PR Simulator, and Education Loan Calculator."
        breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "My Profile" }]}
        actions={
          <>
            <MagneticButton variant="ghost" onClick={handleSaveDraft}>
              <Save className="h-4 w-4" />
              Save Draft
            </MagneticButton>
            <MagneticButton variant="primary" onClick={handleSaveAndContinue}>
              {step === 7 ? "Save Profile" : "Save & Continue"}
              <ArrowRight className="h-4 w-4" />
            </MagneticButton>
          </>
        }
      />

      {/* Profile Completeness Banner */}
      <Card className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Avatar name={draft.fullName} tint={draft.photoTint} size={52} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold">{draft.fullName || "Unnamed Student"}</h2>
                <StatusBadge tone={completeness.percentage >= 85 ? "success" : "warning"}>
                  {completeness.percentage}% Complete
                </StatusBadge>
                {dirty ? <StatusBadge tone="warning">Unsaved Changes</StatusBadge> : null}
              </div>
              <p className="text-xs text-muted-foreground">
                {completeness.missingItems.length === 0
                  ? "All key sections completed for accurate cross-module guidance."
                  : `${completeness.missingItems.length} missing item(s): ${completeness.missingItems
                      .slice(0, 3)
                      .map((m) => m.label)
                      .join(", ")}`}
              </p>
            </div>
          </div>

          <div className="w-full max-w-xs">
            <div className="mb-1 flex justify-between text-xs font-medium text-muted-foreground">
              <span>Completion Progress</span>
              <span>
                {completeness.completedCount}/{completeness.totalChecks}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-[var(--fy-700)] transition-all duration-300"
                style={{ width: `${completeness.percentage}%` }}
              />
            </div>
          </div>
        </div>
      </Card>

      {dirty ? (
        <div className="mb-4 flex items-center gap-2.5 rounded-2xl bg-[var(--fy-amber-bg)] px-4 py-2.5 text-xs font-medium text-[var(--fy-amber)]">
          <AlertTriangle className="h-4 w-4 flex-none" />
          You have unsaved changes. Save Draft or complete Review &amp; Save to update connected modules.
        </div>
      ) : null}

      <StepperBar steps={PROFILE_STEPS} currentStep={step} onStepClick={setStep} />

      <Card>
        {step === 1 ? (
          <div className="grid gap-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <CardTitle>Step 1 — Personal Information</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Used for identity, age-based immigration rules, and counselling timezone.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">Avatar Tint:</span>
                {PHOTO_TINTS.map((tint) => (
                  <button
                    key={tint}
                    type="button"
                    aria-label={`Select tint ${tint}`}
                    onClick={() => patchDraft({ photoTint: tint })}
                    className={`h-6 w-6 rounded-full border-2 ${
                      draft.photoTint === tint ? "border-foreground scale-110" : "border-transparent"
                    }`}
                    style={{ background: tint }}
                  />
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FieldShell label="Full Name" required error={errors.fullName}>
                <TextInput
                  value={draft.fullName}
                  error={Boolean(errors.fullName)}
                  onChange={(e) => patchDraft({ fullName: e.target.value })}
                />
              </FieldShell>
              <FieldShell label="Email Address" required error={errors.email}>
                <TextInput
                  type="email"
                  value={draft.email}
                  error={Boolean(errors.email)}
                  onChange={(e) => patchDraft({ email: e.target.value })}
                />
              </FieldShell>
              <FieldShell label="Mobile Number" required error={errors.mobileNumber}>
                <TextInput
                  value={draft.mobileNumber}
                  error={Boolean(errors.mobileNumber)}
                  onChange={(e) => patchDraft({ mobileNumber: e.target.value })}
                />
              </FieldShell>
              <FieldShell
                label="Date of Birth"
                required
                hint={age !== null ? `Age: ${age} yrs` : undefined}
                error={errors.dateOfBirth}
              >
                <TextInput
                  type="date"
                  value={draft.dateOfBirth}
                  error={Boolean(errors.dateOfBirth)}
                  onChange={(e) => patchDraft({ dateOfBirth: e.target.value })}
                />
              </FieldShell>
              <FieldShell label="Nationality" required error={errors.nationality}>
                <TextInput
                  value={draft.nationality}
                  error={Boolean(errors.nationality)}
                  onChange={(e) => patchDraft({ nationality: e.target.value })}
                />
              </FieldShell>
              <FieldShell label="Current Country">
                <TextInput
                  value={draft.currentCountry}
                  onChange={(e) => patchDraft({ currentCountry: e.target.value })}
                />
              </FieldShell>
              <FieldShell label="Current City">
                <TextInput
                  value={draft.currentCity}
                  onChange={(e) => patchDraft({ currentCity: e.target.value })}
                />
              </FieldShell>
              <FieldShell label="Marital Status">
                <SelectInput
                  value={draft.maritalStatus}
                  onChange={(e) =>
                    patchDraft({ maritalStatus: e.target.value as StudentProfile["maritalStatus"] })
                  }
                >
                  <option value="Single">Single</option>
                  <option value="Married">Married</option>
                  <option value="Other">Other</option>
                </SelectInput>
              </FieldShell>
              <FieldShell label="Preferred Language">
                <SelectInput
                  value={draft.preferredLanguage}
                  onChange={(e) => patchDraft({ preferredLanguage: e.target.value })}
                >
                  {["English", "Hindi", "French", "Mandarin", "Spanish"].map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="grid gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div>
                <CardTitle>Step 2 — Academic Information</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Add one or more qualifications. Marks automatically normalise to percentage.
                </p>
              </div>
              <button
                type="button"
                onClick={addAcademicRecord}
                className="fy-primary fy-focus inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
              >
                <Plus className="h-4 w-4" />
                Add Qualification
              </button>
            </div>

            <div className="grid gap-4">
              {draft.academicRecords.map((rec, idx) => (
                <div key={rec.id} className="rounded-2xl border border-border bg-muted/40 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-semibold">
                      Qualification #{idx + 1} · Normalised: {rec.normalizedPercentage}%
                    </span>
                    {draft.academicRecords.length > 1 ? (
                      <button
                        type="button"
                        onClick={() =>
                          patchDraft({
                            academicRecords: draft.academicRecords.filter((_, i) => i !== idx),
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--fy-rose)] hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    ) : null}
                  </div>
                  <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    <FieldShell
                      label="Highest / Qualification"
                      required
                      error={errors[`acad-${idx}-qualificationId`]}
                    >
                      <SelectInput
                        value={rec.qualificationId}
                        onChange={(e) =>
                          updateAcademicAt(idx, { qualificationId: e.target.value })
                        }
                      >
                        {masterData.qualifications.map((q) => (
                          <option key={q.id} value={q.id}>
                            {q.name}
                          </option>
                        ))}
                      </SelectInput>
                    </FieldShell>
                    <FieldShell label="Qualification Type">
                      <TextInput
                        value={rec.qualificationType}
                        onChange={(e) =>
                          updateAcademicAt(idx, { qualificationType: e.target.value })
                        }
                      />
                    </FieldShell>
                    <FieldShell
                      label="University / College"
                      required
                      error={errors[`acad-${idx}-institution`]}
                    >
                      <TextInput
                        value={rec.institution}
                        onChange={(e) => updateAcademicAt(idx, { institution: e.target.value })}
                      />
                    </FieldShell>
                    <FieldShell label="Specialisation">
                      <TextInput
                        value={rec.specialisation}
                        onChange={(e) => updateAcademicAt(idx, { specialisation: e.target.value })}
                      />
                    </FieldShell>
                    <FieldShell label="Grading System">
                      <SelectInput
                        value={rec.gradingSystem}
                        onChange={(e) => {
                          const sys = e.target.value as AcademicRecord["gradingSystem"];
                          const defMax = sys === "Percentage" ? 100 : sys === "CGPA_10" ? 10 : 4;
                          updateAcademicAt(idx, {
                            gradingSystem: sys,
                            maximumMarks: defMax,
                            obtainedMarks: Math.min(rec.obtainedMarks, defMax),
                          });
                        }}
                      >
                        <option value="Percentage">Percentage (out of 100)</option>
                        <option value="CGPA_10">CGPA (10-point scale)</option>
                        <option value="GPA_4">GPA (4-point scale)</option>
                      </SelectInput>
                    </FieldShell>
                    <div className="grid grid-cols-2 gap-2">
                      <FieldShell
                        label="Obtained"
                        required
                        error={errors[`acad-${idx}-obtainedMarks`]}
                      >
                        <NumberInput
                          step="0.1"
                          value={rec.obtainedMarks}
                          onChange={(e) =>
                            updateAcademicAt(idx, { obtainedMarks: Number(e.target.value) })
                          }
                        />
                      </FieldShell>
                      <FieldShell
                        label="Max Scale"
                        required
                        error={errors[`acad-${idx}-maximumMarks`]}
                      >
                        <NumberInput
                          step="0.1"
                          value={rec.maximumMarks}
                          onChange={(e) =>
                            updateAcademicAt(idx, { maximumMarks: Number(e.target.value) })
                          }
                        />
                      </FieldShell>
                    </div>
                    <FieldShell label="Passing Year">
                      <NumberInput
                        value={rec.passingYear}
                        onChange={(e) =>
                          updateAcademicAt(idx, { passingYear: Number(e.target.value) })
                        }
                      />
                    </FieldShell>
                    <FieldShell label="Backlogs" error={errors[`acad-${idx}-backlogs`]}>
                      <NumberInput
                        min={0}
                        value={rec.backlogs}
                        onChange={(e) =>
                          updateAcademicAt(idx, { backlogs: Number(e.target.value) })
                        }
                      />
                    </FieldShell>
                    <FieldShell
                      label="Education Gap (Months)"
                      error={errors[`acad-${idx}-educationGapMonths`]}
                    >
                      <NumberInput
                        min={0}
                        value={rec.educationGapMonths}
                        onChange={(e) =>
                          updateAcademicAt(idx, { educationGapMonths: Number(e.target.value) })
                        }
                      />
                    </FieldShell>
                    {rec.educationGapMonths > 0 ? (
                      <FieldShell
                        label="Education Gap Explanation"
                        required={rec.educationGapMonths > 12}
                        className="sm:col-span-2 lg:col-span-3"
                        error={errors[`acad-${idx}-educationGapExplanation`]}
                      >
                        <TextInput
                          value={rec.educationGapExplanation}
                          placeholder="Explain work, exam prep, or personal break..."
                          onChange={(e) =>
                            updateAcademicAt(idx, { educationGapExplanation: e.target.value })
                          }
                        />
                      </FieldShell>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="grid gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div>
                <CardTitle>Step 3 — Language Proficiency</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Fields adapt dynamically based on the selected test (IELTS, TOEFL, PTE, Duolingo, CELPIP).
                </p>
              </div>
              <button
                type="button"
                onClick={addLanguageRecord}
                className="fy-primary fy-focus inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
              >
                <Plus className="h-4 w-4" />
                Add Language Test
              </button>
            </div>

            <div className="grid gap-4">
              {draft.languageTests.map((lang, idx) => {
                const testMaster = masterData.languageTests.find((t) => t.id === lang.testId);
                return (
                  <div key={lang.id} className="rounded-2xl border border-border bg-muted/40 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-sm font-semibold">
                        {testMaster?.name ?? lang.testCode} · {lang.status}
                      </span>
                      {draft.languageTests.length > 0 ? (
                        <button
                          type="button"
                          onClick={() =>
                            patchDraft({
                              languageTests: draft.languageTests.filter((_, i) => i !== idx),
                            })
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--fy-rose)] hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      ) : null}
                    </div>
                    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                      <FieldShell label="Test Type" required>
                        <SelectInput
                          value={lang.testId}
                          onChange={(e) => {
                            const tm = masterData.languageTests.find((t) => t.id === e.target.value);
                            const next = draft.languageTests.map((x, i) =>
                              i === idx
                                ? {
                                    ...x,
                                    testId: e.target.value,
                                    testCode: tm?.code ?? "IELTS",
                                  }
                                : x,
                            );
                            patchDraft({ languageTests: next });
                          }}
                        >
                          {masterData.languageTests.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                        </SelectInput>
                      </FieldShell>

                      <FieldShell
                        label="Overall Score"
                        hint={testMaster ? `${testMaster.minScore}–${testMaster.maxScore}` : undefined}
                        error={errors[`lang-${idx}-overall`]}
                      >
                        <NumberInput
                          step={testMaster?.step ?? 0.5}
                          value={lang.overall}
                          onChange={(e) => {
                            const next = draft.languageTests.map((x, i) =>
                              i === idx ? { ...x, overall: Number(e.target.value) } : x,
                            );
                            patchDraft({ languageTests: next });
                          }}
                        />
                      </FieldShell>

                      <FieldShell label="Exam Date" error={errors[`lang-${idx}-examDate`]}>
                        <TextInput
                          type="date"
                          value={lang.examDate}
                          onChange={(e) => {
                            const next = draft.languageTests.map((x, i) =>
                              i === idx ? { ...x, examDate: e.target.value } : x,
                            );
                            patchDraft({ languageTests: next });
                          }}
                        />
                      </FieldShell>

                      <FieldShell label="Test Status">
                        <SelectInput
                          value={lang.status}
                          onChange={(e) => {
                            const next = draft.languageTests.map((x, i) =>
                              i === idx
                                ? { ...x, status: e.target.value as LanguageTestRecord["status"] }
                                : x,
                            );
                            patchDraft({ languageTests: next });
                          }}
                        >
                          <option value="Verified">Verified</option>
                          <option value="Awaiting Result">Awaiting Result</option>
                          <option value="Planned">Planned</option>
                        </SelectInput>
                      </FieldShell>

                      {(testMaster?.subScores ?? []).map((band) => (
                        <FieldShell
                          key={band}
                          label={band[0].toUpperCase() + band.slice(1)}
                          hint={`Max ${testMaster?.subScoreMax ?? 9}`}
                          error={errors[`lang-${idx}-${band}`]}
                        >
                          <NumberInput
                            step={testMaster?.step ?? 0.5}
                            value={lang[band]}
                            onChange={(e) => {
                              const next = draft.languageTests.map((x, i) =>
                                i === idx ? { ...x, [band]: Number(e.target.value) } : x,
                              );
                              patchDraft({ languageTests: next });
                            }}
                          />
                        </FieldShell>
                      ))}
                    </div>
                  </div>
                );
              })}
              {draft.languageTests.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No language test added yet. You can add one now or explore programmes first.
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="grid gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div>
                <CardTitle>Step 4 — Work Experience</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Non-overlapping total experience:{" "}
                  <b className="text-foreground">
                    {expSummary.totalYears} years ({expSummary.totalMonths} months)
                  </b>{" "}
                  (overlapping dates merged automatically).
                </p>
              </div>
              <button
                type="button"
                onClick={addWorkRecord}
                className="fy-primary fy-focus inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
              >
                <Plus className="h-4 w-4" />
                Add Employment
              </button>
            </div>

            <FieldShell label="Current Employment Status" className="max-w-xs">
              <SelectInput
                value={draft.employmentStatus}
                onChange={(e) =>
                  patchDraft({
                    employmentStatus: e.target.value as StudentProfile["employmentStatus"],
                  })
                }
              >
                <option value="Employed">Employed</option>
                <option value="Student">Student</option>
                <option value="Fresher">Fresher</option>
                <option value="Self-employed">Self-employed</option>
              </SelectInput>
            </FieldShell>

            <div className="grid gap-4">
              {draft.workExperiences.map((w, idx) => (
                <div key={w.id} className="rounded-2xl border border-border bg-muted/40 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-semibold">
                      Role #{idx + 1}: {w.designation || "Untitled"}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        patchDraft({
                          workExperiences: draft.workExperiences.filter((_, i) => i !== idx),
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--fy-rose)] hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                  <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    <FieldShell
                      label="Company Name"
                      required
                      error={errors[`work-${idx}-companyName`]}
                    >
                      <TextInput
                        value={w.companyName}
                        onChange={(e) =>
                          patchDraft({
                            workExperiences: draft.workExperiences.map((x, i) =>
                              i === idx ? { ...x, companyName: e.target.value } : x,
                            ),
                          })
                        }
                      />
                    </FieldShell>
                    <FieldShell
                      label="Designation"
                      required
                      error={errors[`work-${idx}-designation`]}
                    >
                      <TextInput
                        value={w.designation}
                        onChange={(e) =>
                          patchDraft({
                            workExperiences: draft.workExperiences.map((x, i) =>
                              i === idx ? { ...x, designation: e.target.value } : x,
                            ),
                          })
                        }
                      />
                    </FieldShell>
                    <FieldShell label="Occupation / NOC Group">
                      <TextInput
                        value={w.occupation}
                        onChange={(e) =>
                          patchDraft({
                            workExperiences: draft.workExperiences.map((x, i) =>
                              i === idx ? { ...x, occupation: e.target.value } : x,
                            ),
                          })
                        }
                      />
                    </FieldShell>
                    <FieldShell label="Industry">
                      <TextInput
                        value={w.industry}
                        onChange={(e) =>
                          patchDraft({
                            workExperiences: draft.workExperiences.map((x, i) =>
                              i === idx ? { ...x, industry: e.target.value } : x,
                            ),
                          })
                        }
                      />
                    </FieldShell>
                    <FieldShell label="Country of Employment">
                      <TextInput
                        value={w.country}
                        onChange={(e) =>
                          patchDraft({
                            workExperiences: draft.workExperiences.map((x, i) =>
                              i === idx ? { ...x, country: e.target.value } : x,
                            ),
                          })
                        }
                      />
                    </FieldShell>
                    <FieldShell label="Employment Type">
                      <SelectInput
                        value={w.employmentType}
                        onChange={(e) =>
                          patchDraft({
                            workExperiences: draft.workExperiences.map((x, i) =>
                              i === idx
                                ? {
                                    ...x,
                                    employmentType: e.target.value as WorkExperienceRecord["employmentType"],
                                  }
                                : x,
                            ),
                          })
                        }
                      >
                        <option value="Full-time">Full-time</option>
                        <option value="Part-time">Part-time</option>
                        <option value="Internship">Internship</option>
                        <option value="Self-employed">Self-employed</option>
                      </SelectInput>
                    </FieldShell>
                    <FieldShell label="Start Date" required error={errors[`work-${idx}-startDate`]}>
                      <TextInput
                        type="date"
                        value={w.startDate}
                        onChange={(e) =>
                          patchDraft({
                            workExperiences: draft.workExperiences.map((x, i) =>
                              i === idx ? { ...x, startDate: e.target.value } : x,
                            ),
                          })
                        }
                      />
                    </FieldShell>
                    <FieldShell label="End Date" error={errors[`work-${idx}-endDate`]}>
                      <TextInput
                        type="date"
                        disabled={w.currentlyWorking}
                        value={w.currentlyWorking ? "" : w.endDate}
                        onChange={(e) =>
                          patchDraft({
                            workExperiences: draft.workExperiences.map((x, i) =>
                              i === idx ? { ...x, endDate: e.target.value } : x,
                            ),
                          })
                        }
                      />
                    </FieldShell>
                    <div className="flex items-end">
                      <CheckboxField
                        checked={w.currentlyWorking}
                        label="Currently working here"
                        onChange={(c) =>
                          patchDraft({
                            workExperiences: draft.workExperiences.map((x, i) =>
                              i === idx ? { ...x, currentlyWorking: c, endDate: c ? "" : x.endDate } : x,
                            ),
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {step === 5 ? (
          <div className="grid gap-5">
            <div className="border-b border-border pb-4">
              <CardTitle>Step 5 — Study Preferences</CardTitle>
              <p className="text-xs text-muted-foreground">
                Automatically pre-populates Programme Matcher search defaults.
              </p>
            </div>

            <FieldShell label="Preferred Destination Countries">
              <MultiSelect
                options={masterData.countries.map((c) => ({ value: c.id, label: c.name }))}
                values={draft.preferredCountryIds}
                onChange={(vals) => patchDraft({ preferredCountryIds: vals })}
              />
            </FieldShell>

            <FieldShell label="Preferred Study Levels">
              <MultiSelect
                options={masterData.studyLevels.map((s) => ({ value: s.id, label: s.name }))}
                values={draft.preferredStudyLevelIds}
                onChange={(vals) => patchDraft({ preferredStudyLevelIds: vals })}
              />
            </FieldShell>

            <FieldShell label="Preferred Courses / Subject Categories">
              <MultiSelect
                options={masterData.subjectCategories.map((s) => ({ value: s.id, label: s.name }))}
                values={draft.preferredSubjectCategoryIds}
                onChange={(vals) => patchDraft({ preferredSubjectCategoryIds: vals })}
              />
            </FieldShell>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FieldShell label="Preferred Intake">
                <SelectInput
                  value={draft.preferredIntakeId}
                  onChange={(e) => patchDraft({ preferredIntakeId: e.target.value })}
                >
                  {masterData.intakes.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.label}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>

              <FieldShell label="Preferred Currency">
                <SelectInput
                  value={draft.preferredCurrency}
                  onChange={(e) => patchDraft({ preferredCurrency: e.target.value })}
                >
                  {masterData.currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>

              <FieldShell label="Annual Tuition Budget" error={errors.annualBudget}>
                <CurrencyInput
                  currency={draft.preferredCurrency}
                  value={draft.annualBudget}
                  onChange={(val) => patchDraft({ annualBudget: Number(val || 0) })}
                />
              </FieldShell>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <CheckboxField
                checked={draft.scholarshipRequired}
                label="Prioritise programmes with scholarship options"
                onChange={(c) => patchDraft({ scholarshipRequired: c })}
              />
              <CheckboxField
                checked={draft.immigrationInterest}
                label="Interested in post-study work & PR pathways"
                onChange={(c) => patchDraft({ immigrationInterest: c })}
              />
            </div>

            <FieldShell label="Career Objective">
              <textarea
                rows={3}
                value={draft.careerObjective}
                onChange={(e) => patchDraft({ careerObjective: e.target.value })}
                className="w-full resize-none rounded-xl border-[1.5px] border-border bg-muted px-3.5 py-2.5 text-sm outline-none focus-visible:border-[var(--fy-600)]"
              />
            </FieldShell>
          </div>
        ) : null}

        {step === 6 ? (
          <div className="grid gap-5">
            <div className="border-b border-border pb-4">
              <CardTitle>Step 6 — Financial Information &amp; Document Checklist</CardTitle>
              <p className="text-xs text-muted-foreground">
                Supplies available funds, co-applicant, collateral, and document readiness to the
                Education Loan Calculator.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FieldShell label="Financial Currency">
                <SelectInput
                  value={draft.financialCurrency}
                  onChange={(e) => patchDraft({ financialCurrency: e.target.value })}
                >
                  {masterData.currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>
              <FieldShell label="Personal Savings">
                <CurrencyInput
                  currency={draft.financialCurrency}
                  value={draft.personalSavings}
                  onChange={(val) => patchDraft({ personalSavings: Number(val || 0) })}
                />
              </FieldShell>
              <FieldShell label="Family Contribution">
                <CurrencyInput
                  currency={draft.financialCurrency}
                  value={draft.familyContribution}
                  onChange={(val) => patchDraft({ familyContribution: Number(val || 0) })}
                />
              </FieldShell>
              <FieldShell label="Confirmed Scholarship Amount">
                <CurrencyInput
                  currency={draft.financialCurrency}
                  value={draft.confirmedScholarshipAmount}
                  onChange={(val) => patchDraft({ confirmedScholarshipAmount: Number(val || 0) })}
                />
              </FieldShell>
              <FieldShell label="Other Funding">
                <CurrencyInput
                  currency={draft.financialCurrency}
                  value={draft.otherFunding}
                  onChange={(val) => patchDraft({ otherFunding: Number(val || 0) })}
                />
              </FieldShell>
              <FieldShell label="Annual Family Income">
                <CurrencyInput
                  currency={draft.financialCurrency}
                  value={draft.annualFamilyIncome}
                  onChange={(val) => patchDraft({ annualFamilyIncome: Number(val || 0) })}
                />
              </FieldShell>
              <FieldShell label="Existing Financial Obligations (Annual)">
                <CurrencyInput
                  currency={draft.financialCurrency}
                  value={draft.existingObligations}
                  onChange={(val) => patchDraft({ existingObligations: Number(val || 0) })}
                />
              </FieldShell>
              <FieldShell label="Preferred Loan Amount">
                <CurrencyInput
                  currency={draft.financialCurrency}
                  value={draft.preferredLoanAmount}
                  onChange={(val) => patchDraft({ preferredLoanAmount: Number(val || 0) })}
                />
              </FieldShell>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <CheckboxField
                checked={draft.coApplicantAvailable}
                label="Co-applicant / Financial Guarantor Available"
                onChange={(c) => patchDraft({ coApplicantAvailable: c })}
              />
              <CheckboxField
                checked={draft.collateralAvailable}
                label="Eligible Collateral Available (for secured schemes)"
                onChange={(c) => patchDraft({ collateralAvailable: c })}
              />
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.05em] text-muted-foreground">
                Document Readiness Checklist (Demo Status Markers)
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {masterData.documentRequirements.map((doc) => (
                  <CheckboxField
                    key={doc.id}
                    checked={draft.uploadedDocumentIds.includes(doc.id)}
                    label={doc.name}
                    description={`${doc.category} · ${doc.mandatory ? "Mandatory" : "Optional"}`}
                    onChange={(checked) =>
                      patchDraft({
                        uploadedDocumentIds: checked
                          ? [...draft.uploadedDocumentIds, doc.id]
                          : draft.uploadedDocumentIds.filter((x) => x !== doc.id),
                      })
                    }
                  />
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {step === 7 ? (
          <div className="grid gap-5">
            <div className="border-b border-border pb-4">
              <CardTitle>Step 7 — Review &amp; Save Central Student Profile</CardTitle>
              <p className="text-xs text-muted-foreground">
                Saving updates Programme Matcher immediately and marks saved PR &amp; Loan plans as
                Requires Recalculation without overwriting prior assumptions.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  stepNum: 1,
                  title: "Personal Information",
                  lines: [
                    draft.fullName,
                    draft.email,
                    `${draft.currentCity}, ${draft.currentCountry} · Age ${age ?? "—"}`,
                  ],
                },
                {
                  stepNum: 2,
                  title: "Academic Records",
                  lines: [
                    `${draft.academicRecords.length} record(s)`,
                    draft.academicRecords[0]
                      ? `${draft.academicRecords[0].institution} (${draft.academicRecords[0].normalizedPercentage}%)`
                      : "None added",
                  ],
                },
                {
                  stepNum: 3,
                  title: "Language Proficiency",
                  lines: [
                    `${draft.languageTests.length} test(s)`,
                    draft.languageTests[0]
                      ? `${draft.languageTests[0].testCode} Overall ${draft.languageTests[0].overall}`
                      : "None added",
                  ],
                },
                {
                  stepNum: 4,
                  title: "Work Experience",
                  lines: [
                    `Status: ${draft.employmentStatus}`,
                    `Non-overlapping: ${expSummary.totalYears} yrs`,
                  ],
                },
                {
                  stepNum: 5,
                  title: "Study Preferences",
                  lines: [
                    `Countries: ${draft.preferredCountryIds.length} selected`,
                    `Budget: ${draft.annualBudget.toLocaleString()} ${draft.preferredCurrency}/yr`,
                  ],
                },
                {
                  stepNum: 6,
                  title: "Financial Profile",
                  lines: [
                    `Savings + Family: ${(draft.personalSavings + draft.familyContribution).toLocaleString()} ${draft.financialCurrency}`,
                    `Co-applicant: ${draft.coApplicantAvailable ? "Yes" : "No"} · Collateral: ${draft.collateralAvailable ? "Yes" : "No"}`,
                  ],
                },
              ].map((sec) => (
                <div key={sec.stepNum} className="rounded-2xl bg-muted/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">{sec.title}</h3>
                    <button
                      type="button"
                      onClick={() => setStep(sec.stepNum)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--fy-text)] hover:underline"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                  </div>
                  <ul className="mt-2 grid gap-1 text-xs text-muted-foreground">
                    {sec.lines.map((l, i) => (
                      <li key={i} className="truncate">
                        {l}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--fy-soft)] p-4">
              <div className="flex items-center gap-2.5 text-sm font-medium">
                <CheckCircle2 className="h-5 w-5 text-[var(--fy-700)]" />
                <span>
                  Profile Completeness: <b>{completeness.percentage}%</b> ({completeness.completedCount}/
                  {completeness.totalChecks} checks)
                </span>
              </div>
              <button
                type="button"
                onClick={handleSaveAndContinue}
                className="fy-primary fy-focus h-11 rounded-full px-6 text-sm font-semibold"
              >
                Save &amp; Sync All Modules
              </button>
            </div>
          </div>
        ) : null}

        {/* Step Navigation Footer */}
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
              onClick={handleSaveDraft}
              className="fy-ghost fy-focus h-10 rounded-full px-4 text-sm font-medium"
            >
              Save Draft
            </button>
            <button
              type="button"
              onClick={handleSaveAndContinue}
              className="fy-primary fy-focus inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium"
            >
              {step === 7 ? "Save Profile" : "Save & Continue"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Card>
    </>
  );
}
