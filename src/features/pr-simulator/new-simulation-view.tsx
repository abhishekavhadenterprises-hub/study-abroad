"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Compass, Info } from "lucide-react";
import {
  Card,
  CardTitle,
  CheckboxField,
  FieldShell,
  MagneticButton,
  NumberInput,
  PageHeader,
  SearchableSelect,
  SelectInput,
  StatusBadge,
  StepperBar,
  TextInput,
} from "@/components/shared/ui-kit";
import { buildPrInputFromProfileAndProgramme } from "@/services/immigration.service";
import { useCIPStore } from "@/store/cip-store";
import type { LanguageTestMaster, PrSimulationInput } from "@/types/cip";
import { calculateAgeFromDob } from "@/utils/format";

const PR_STEPS = [
  { id: 1, title: "Personal" },
  { id: 2, title: "Education" },
  { id: 3, title: "Language" },
  { id: 4, title: "Experience" },
  { id: 5, title: "Additional Factors" },
  { id: 6, title: "Review & Simulate" },
];

export function NewSimulationView() {
  const router = useRouter();
  const {
    profile,
    masterData,
    prDraftInput,
    setPrDraftInput,
    saveSimulation,
    notifyToast,
  } = useCIPStore();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState<PrSimulationInput>(
    () => prDraftInput ?? buildPrInputFromProfileAndProgramme(profile, masterData),
  );
  const [error, setError] = useState<string | null>(null);

  const patch = (p: Partial<PrSimulationInput>) => setForm((prev) => ({ ...prev, ...p }));
  const age = calculateAgeFromDob(form.dateOfBirth);
  const selectedCountry = masterData.countries.find((c) => c.id === form.destinationCountryId);

  const handleProgrammeChange = (progId: string) => {
    const prog = masterData.programmes.find((p) => p.id === progId);
    if (!prog) return;
    const start = form.studyStartDate || "2027-09-07";
    const grad = new Date(`${start}T12:00:00`);
    grad.setMonth(grad.getMonth() + prog.durationMonths);
    patch({
      programmeId: prog.id,
      universityId: prog.universityId,
      destinationCountryId: prog.countryId,
      provinceId: prog.provinceId,
      studyLevelId: prog.studyLevelId,
      durationMonths: prog.durationMonths,
      expectedGraduationDate: grad.toISOString().slice(0, 10),
    });
  };

  const handleSimulate = () => {
    setError(null);
    if (!form.scenarioName.trim()) {
      setError("Please enter a scenario name before running the simulation.");
      return;
    }
    const res = saveSimulation(form);
    if (!res.ok) {
      setError(res.error ?? "Could not run simulation.");
      notifyToast(res.error ?? "Simulation validation failed", "error");
      return;
    }
    setPrDraftInput(null);
    router.push("/pr-simulator/results");
  };

  return (
    <>
      <PageHeader
        title="New PR Pathway Simulation"
        subtitle="Explore illustrative Study-to-PR scenarios without modifying your Central Student Profile. Canada supported in demo ruleset."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "PR Pathway Simulator" },
          { label: "New Simulation" },
        ]}
        actions={
          <MagneticButton variant="primary" onClick={handleSimulate}>
            <Compass className="h-4 w-4" />
            Run &amp; Save Simulation
          </MagneticButton>
        }
      />

      <StepperBar steps={PR_STEPS} currentStep={step} onStepClick={setStep} />

      <Card>
        {error ? (
          <div
            role="alert"
            className="mb-4 rounded-xl bg-[var(--fy-rose-bg)] px-4 py-3 text-xs font-medium text-[var(--fy-rose)]"
          >
            {error}
          </div>
        ) : null}

        {step === 1 ? (
          <div className="grid gap-4">
            <CardTitle>Step 1 — Personal Information</CardTitle>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FieldShell
                label="Date of Birth"
                hint={age !== null ? `Calculated age: ${age} yrs` : "Enter DOB"}
              >
                <TextInput
                  type="date"
                  value={form.dateOfBirth}
                  onChange={(e) => patch({ dateOfBirth: e.target.value })}
                />
              </FieldShell>
              <FieldShell label="Nationality">
                <TextInput
                  value={form.nationality}
                  onChange={(e) => patch({ nationality: e.target.value })}
                />
              </FieldShell>
              <FieldShell label="Country of Residence">
                <TextInput
                  value={form.countryOfResidence}
                  onChange={(e) => patch({ countryOfResidence: e.target.value })}
                />
              </FieldShell>
              <FieldShell label="Marital Status">
                <SelectInput
                  value={form.maritalStatus}
                  onChange={(e) =>
                    patch({ maritalStatus: e.target.value as PrSimulationInput["maritalStatus"] })
                  }
                >
                  <option value="Single">Single</option>
                  <option value="Married">Married</option>
                  <option value="Other">Other</option>
                </SelectInput>
              </FieldShell>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Step 2 — Education &amp; Target Programme</CardTitle>
              <StatusBadge tone={selectedCountry?.prSimulationSupported ? "success" : "warning"}>
                {selectedCountry?.prSimulationSupported
                  ? "Canada Demo Rules Supported"
                  : "Simulation Unavailable for Selected Country"}
              </StatusBadge>
            </div>

            {!selectedCountry?.prSimulationSupported ? (
              <div className="flex items-start gap-2.5 rounded-2xl bg-[var(--fy-amber-bg)] p-3.5 text-xs text-[var(--fy-amber)]">
                <Info className="mt-0.5 h-4 w-4 flex-none" />
                <span>
                  Automated CRS simulation is configured for Canada only. Saving a non-Canada
                  programme produces a transparent &ldquo;Calculation Unavailable&rdquo; pathway
                  guidance record instead of fabricated scores.
                </span>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FieldShell label="Target Programme (Auto-populates University & Province)">
                <SearchableSelect
                  allowEmpty={false}
                  value={form.programmeId}
                  onChange={handleProgrammeChange}
                  options={masterData.programmes.map((p) => {
                    const u = masterData.universities.find((x) => x.id === p.universityId);
                    const c = masterData.countries.find((x) => x.id === p.countryId);
                    return { value: p.id, label: p.name, sub: `${u?.shortName} · ${c?.code}` };
                  })}
                />
              </FieldShell>
              <FieldShell label="Destination Country">
                <SelectInput
                  value={form.destinationCountryId}
                  onChange={(e) => patch({ destinationCountryId: e.target.value })}
                >
                  {masterData.countries.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.prSimulationSupported ? "(Supported)" : "(Guidance only)"}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>
              <FieldShell label="Province / State">
                <SelectInput
                  value={form.provinceId}
                  onChange={(e) => patch({ provinceId: e.target.value })}
                >
                  {masterData.provinces
                    .filter((pr) => pr.countryId === form.destinationCountryId)
                    .map((pr) => (
                      <option key={pr.id} value={pr.id}>
                        {pr.name}
                      </option>
                    ))}
                </SelectInput>
              </FieldShell>
              <FieldShell label="Prior Qualification">
                <SelectInput
                  value={form.currentQualificationId}
                  onChange={(e) => patch({ currentQualificationId: e.target.value })}
                >
                  {masterData.qualifications.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.name}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>
              <FieldShell label="Study Level">
                <SelectInput
                  value={form.studyLevelId}
                  onChange={(e) => patch({ studyLevelId: e.target.value })}
                >
                  {masterData.studyLevels.map((sl) => (
                    <option key={sl.id} value={sl.id}>
                      {sl.name}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>
              <FieldShell label="Programme Duration (Months)">
                <NumberInput
                  min={6}
                  max={60}
                  value={form.durationMonths}
                  onChange={(e) => patch({ durationMonths: Number(e.target.value || 12) })}
                />
              </FieldShell>
              <FieldShell label="Study Start Date">
                <TextInput
                  type="date"
                  value={form.studyStartDate}
                  onChange={(e) => patch({ studyStartDate: e.target.value })}
                />
              </FieldShell>
              <FieldShell label="Expected Graduation Date">
                <TextInput
                  type="date"
                  value={form.expectedGraduationDate}
                  onChange={(e) => patch({ expectedGraduationDate: e.target.value })}
                />
              </FieldShell>
            </div>

            <CheckboxField
              checked={form.educationAssessmentDone}
              label="Educational Credential Assessment (ECA) completed or planned for foreign degree"
              onChange={(c) => patch({ educationAssessmentDone: c })}
            />
          </div>
        ) : null}

        {step === 3 ? (
          <div className="grid gap-4">
            <CardTitle>Step 3 — Language Proficiency</CardTitle>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FieldShell label="Test Type">
                <SelectInput
                  value={form.languageTestCode}
                  onChange={(e) =>
                    patch({ languageTestCode: e.target.value as LanguageTestMaster["code"] })
                  }
                >
                  <option value="IELTS">IELTS Academic / General</option>
                  <option value="CELPIP">CELPIP General</option>
                  <option value="PTE">PTE</option>
                  <option value="TOEFL">TOEFL</option>
                </SelectInput>
              </FieldShell>
              <FieldShell label="Test Date">
                <TextInput
                  type="date"
                  value={form.languageTestDate}
                  onChange={(e) => patch({ languageTestDate: e.target.value })}
                />
              </FieldShell>
              <div className="hidden lg:block" />
              <FieldShell label="Listening">
                <NumberInput
                  step="0.5"
                  min={0}
                  value={form.listening}
                  onChange={(e) => patch({ listening: Number(e.target.value || 0) })}
                />
              </FieldShell>
              <FieldShell label="Reading">
                <NumberInput
                  step="0.5"
                  min={0}
                  value={form.reading}
                  onChange={(e) => patch({ reading: Number(e.target.value || 0) })}
                />
              </FieldShell>
              <FieldShell label="Writing">
                <NumberInput
                  step="0.5"
                  min={0}
                  value={form.writing}
                  onChange={(e) => patch({ writing: Number(e.target.value || 0) })}
                />
              </FieldShell>
              <FieldShell label="Speaking">
                <NumberInput
                  step="0.5"
                  min={0}
                  value={form.speaking}
                  onChange={(e) => patch({ speaking: Number(e.target.value || 0) })}
                />
              </FieldShell>
            </div>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="grid gap-4">
            <CardTitle>Step 4 — Work Experience (Actual vs Projected)</CardTitle>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <FieldShell label="Target Occupation / NOC Context">
                <TextInput
                  value={form.occupation}
                  onChange={(e) => patch({ occupation: e.target.value })}
                />
              </FieldShell>
              <FieldShell label="Foreign Work Experience (Years)">
                <NumberInput
                  step="0.5"
                  min={0}
                  value={form.foreignWorkYears}
                  onChange={(e) => patch({ foreignWorkYears: Number(e.target.value || 0) })}
                />
              </FieldShell>
              <FieldShell
                label="Projected Canadian Work (Years)"
                hint="Future assumption"
              >
                <NumberInput
                  step="0.5"
                  min={0}
                  max={5}
                  value={form.projectedCanadianWorkYears}
                  onChange={(e) =>
                    patch({ projectedCanadianWorkYears: Number(e.target.value || 0) })
                  }
                />
              </FieldShell>
              <FieldShell label="Employment Type">
                <SelectInput
                  value={form.employmentType}
                  onChange={(e) =>
                    patch({
                      employmentType: e.target.value as PrSimulationInput["employmentType"],
                    })
                  }
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                </SelectInput>
              </FieldShell>
            </div>
          </div>
        ) : null}

        {step === 5 ? (
          <div className="grid gap-4">
            <CardTitle>Step 5 — Additional Factors</CardTitle>
            <div className="grid gap-3 sm:grid-cols-2">
              <CheckboxField
                checked={form.provincialNomination}
                label="Assume Provincial Nomination (PNP) (+600 illustrative points)"
                onChange={(c) => patch({ provincialNomination: c })}
              />
              <CheckboxField
                checked={form.canadianFamilyConnection}
                label="Eligible Sibling / Family Connection in Canada (+15 illustrative points)"
                onChange={(c) => patch({ canadianFamilyConnection: c })}
              />
            </div>

            {form.maritalStatus === "Married" ? (
              <div className="grid gap-4 rounded-2xl bg-muted/60 p-4 sm:grid-cols-3">
                <FieldShell label="Spouse Qualification">
                  <SelectInput
                    value={form.spouseQualificationId}
                    onChange={(e) => patch({ spouseQualificationId: e.target.value })}
                  >
                    <option value="">Select...</option>
                    {masterData.qualifications.map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.name}
                      </option>
                    ))}
                  </SelectInput>
                </FieldShell>
                <FieldShell label="Spouse Language Overall (IELTS equiv.)">
                  <NumberInput
                    step="0.5"
                    min={0}
                    max={9}
                    value={form.spouseLanguageOverall}
                    onChange={(e) =>
                      patch({ spouseLanguageOverall: Number(e.target.value || 0) })
                    }
                  />
                </FieldShell>
                <FieldShell label="Spouse Canadian Work (Years)">
                  <NumberInput
                    step="0.5"
                    min={0}
                    value={form.spouseCanadianWorkYears}
                    onChange={(e) =>
                      patch({ spouseCanadianWorkYears: Number(e.target.value || 0) })
                    }
                  />
                </FieldShell>
              </div>
            ) : null}
          </div>
        ) : null}

        {step === 6 ? (
          <div className="grid gap-4">
            <CardTitle>Step 6 — Review &amp; Save Simulation Scenario</CardTitle>
            <FieldShell label="Scenario Name" required>
              <TextInput
                value={form.scenarioName}
                placeholder="e.g. Ontario MSc + 1yr Canadian Work"
                onChange={(e) => patch({ scenarioName: e.target.value })}
              />
            </FieldShell>

            <div className="grid gap-3 rounded-2xl bg-muted/65 p-4 text-xs sm:grid-cols-3">
              <div>
                <p className="text-muted-foreground">Destination &amp; Programme</p>
                <p className="mt-0.5 text-sm font-semibold">
                  {masterData.programmes.find((p) => p.id === form.programmeId)?.name}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Language &amp; Foreign Work</p>
                <p className="mt-0.5 text-sm font-semibold">
                  {form.languageTestCode} ({form.listening}/{form.reading}/{form.writing}/{form.speaking}) ·{" "}
                  {form.foreignWorkYears} yrs
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Projected Assumptions</p>
                <p className="mt-0.5 text-sm font-semibold">
                  +{form.projectedCanadianWorkYears} yr CA work
                  {form.provincialNomination ? " · +PNP" : ""}
                </p>
              </div>
            </div>

            <p className="rounded-xl bg-[var(--fy-amber-bg)] p-3 text-xs font-medium text-[var(--fy-amber)]">
              Disclaimer: Rules and point weights are illustrative demo configurations. Official
              immigration policies change frequently and simulated results do not guarantee approval.
            </p>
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
          {step < 6 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(6, s + 1))}
              className="fy-primary fy-focus inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium"
            >
              Next
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSimulate}
              className="fy-primary fy-focus inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium"
            >
              <Compass className="h-4 w-4" />
              Run &amp; Save Simulation
            </button>
          )}
        </div>
      </Card>
    </>
  );
}
