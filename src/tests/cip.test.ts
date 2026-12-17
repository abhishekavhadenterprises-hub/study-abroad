import assert from "node:assert/strict";
import test from "node:test";
import {
  createInitialMasterData,
  INITIAL_CONSULTATIONS,
  INITIAL_STUDENT_PROFILE,
} from "@/mock-data/master-data";
import {
  buildPrInputFromProfileAndProgramme,
  runPrSimulation,
} from "@/services/immigration.service";
import {
  buildLoanInputFromProfileAndProgramme,
  calculateEmiAndSchedule,
  calculateLoanSummary,
  evaluateLoanReadiness,
} from "@/services/loan.service";
import { checkMasterRecordDependencies } from "@/services/master-data.service";
import {
  buildSearchInputFromProfile,
  evaluateProgrammeMatch,
} from "@/services/matching.service";
import { assertPermission, canAccessRoute, hasPermission } from "@/services/permission.service";
import {
  calculateNonOverlappingExperience,
  calculateProfileCompleteness,
  convertCurrency,
  normalizeAcademicPercentage,
} from "@/utils/format";
import {
  validateAcademicRecord,
  validateAppointmentConflict,
  validateLoanInput,
  validatePersonalStep,
} from "@/validations/cip";

const master = createInitialMasterData();

test("1. Master dataset meets minimum seed counts (5 countries, 20 universities, 60 programmes, 5 lenders, 10 schemes, 6 counsellors)", () => {
  assert.ok(master.countries.length >= 5);
  assert.ok(master.universities.length >= 20);
  assert.ok(master.programmes.length >= 60);
  assert.ok(master.lenders.length >= 5);
  assert.ok(master.loanSchemes.length >= 10);
  assert.ok(master.counsellors.length >= 6);
});

test("2. Programme matching checks mandatory eligibility first and keeps compatibility separate from admission probability", () => {
  const search = buildSearchInputFromProfile(INITIAL_STUDENT_PROFILE, master);
  const prog = master.programmes[0];
  const res = evaluateProgrammeMatch(prog, search, INITIAL_STUDENT_PROFILE, master);

  assert.equal(res.eligibilityStatus, "Meets listed requirements");
  assert.equal(res.admissionProbabilityLabel, "Admission Estimate Unavailable");
  assert.equal(
    res.breakdown.reduce((sum, b) => sum + b.weightPercent, 0),
    100,
  );

  // Failing mandatory academic threshold must never be masked by a high preference/budget score
  const failedSearch = { ...search, academicPercentage: 40, gradingSystem: "Percentage" as const };
  const failedRes = evaluateProgrammeMatch(prog, failedSearch, INITIAL_STUDENT_PROFILE, master);
  assert.equal(failedRes.eligibilityStatus, "Requirements not met");
});

test("3. Programme matching handles missing fields with Additional information required", () => {
  const search = buildSearchInputFromProfile(INITIAL_STUDENT_PROFILE, master);
  const incompleteSearch = { ...search, languageOverall: "" as const, languageMinBand: "" as const };
  const res = evaluateProgrammeMatch(master.programmes[0], incompleteSearch, INITIAL_STUDENT_PROFILE, master);
  assert.equal(res.eligibilityStatus, "Additional information required");
  assert.ok(res.missingFields.length > 0);
});

test("4. Non-overlapping work experience merges overlapping date intervals accurately", () => {
  const result = calculateNonOverlappingExperience(
    [
      {
        id: "w1",
        companyName: "A",
        designation: "Dev",
        occupation: "Dev",
        industry: "IT",
        country: "IN",
        startDate: "2023-01-01",
        endDate: "2024-01-01",
        currentlyWorking: false,
        employmentType: "Full-time",
      },
      {
        id: "w2",
        companyName: "B",
        designation: "Consultant",
        occupation: "Dev",
        industry: "IT",
        country: "IN",
        startDate: "2023-06-01",
        endDate: "2024-06-01",
        currentlyWorking: false,
        employmentType: "Part-time",
      },
    ],
    "2026-12-16",
  );
  // Union of Jan 2023 - Jun 2024 is 17 months (~1.4 years), NOT 24 months
  assert.equal(result.totalMonths, 17);
  assert.equal(result.totalYears, 1.4);
});

test("5. Currency conversion handles direct, inverse, triangulation, and missing rates", () => {
  const same = convertCurrency(1000, "CAD", "CAD", master.exchangeRates);
  assert.equal(same.value, 1000);
  assert.equal(same.missingRate, false);

  const cadToInr = convertCurrency(100, "CAD", "INR", master.exchangeRates);
  assert.equal(cadToInr.missingRate, false);
  assert.ok(cadToInr.value > 5000);

  const missing = convertCurrency(100, "CAD", "ZZZ", master.exchangeRates);
  assert.equal(missing.missingRate, true);
});

test("6. Education loan funding gap, zero total cost, surplus cap, and EMI schedules work accurately", () => {
  // Standard reducing balance EMI
  const std = calculateEmiAndSchedule({
    principal: 50000,
    annualInterestRatePercent: 12,
    tenureMonths: 60,
    moratoriumMonths: 0,
    interestDuringMoratorium: "Simple Accrual",
  });
  assert.ok(Math.abs(std.emi - 1112.22) < 0.1);
  assert.equal(std.schedule.length, 60);
  assert.equal(std.schedule[59].closingBalance, 0);

  // Zero-interest loan EMI = Principal / n
  const zeroInt = calculateEmiAndSchedule({
    principal: 24000,
    annualInterestRatePercent: 0,
    tenureMonths: 24,
    moratoriumMonths: 12,
    interestDuringMoratorium: "Capitalised",
  });
  assert.equal(zeroInt.emi, 1000);
  assert.equal(zeroInt.totalInterest, 0);
  assert.equal(zeroInt.schedule[23].closingBalance, 0);

  // Zero total education cost & surplus funding cap
  const baseLoan = buildLoanInputFromProfileAndProgramme(
    INITIAL_STUDENT_PROFILE,
    master,
    master.programmes[0],
  );
  const zeroCostSummary = calculateLoanSummary(
    { ...baseLoan, expenses: [] },
    master,
  );
  assert.equal(zeroCostSummary.totalEducationCost, 0);
  assert.equal(zeroCostSummary.fundingGap, 0);
  assert.equal(zeroCostSummary.fundingPercentageCapped, 100);
  assert.ok(zeroCostSummary.fundingSurplus > 0);
});

test("7. Study-to-PR Simulator supports Canada demo rules and returns Calculation Unavailable for unsupported destinations", () => {
  const caProg = master.programmes.find((p) => p.countryId === "c-ca")!;
  const caInput = buildPrInputFromProfileAndProgramme(INITIAL_STUDENT_PROFILE, master, caProg, "CA Test");
  const caResult = runPrSimulation(caInput, INITIAL_STUDENT_PROFILE, master);
  assert.equal(caResult.supported, true);
  assert.ok(caResult.estimatedCrsScore !== null && caResult.estimatedCrsScore > 300);
  assert.equal(caResult.stages.length, 7);

  const ukProg = master.programmes.find((p) => p.countryId === "c-uk")!;
  const ukInput = buildPrInputFromProfileAndProgramme(INITIAL_STUDENT_PROFILE, master, ukProg, "UK Test");
  const ukResult = runPrSimulation(ukInput, INITIAL_STUDENT_PROFILE, master);
  assert.equal(ukResult.supported, false);
  assert.equal(ukResult.estimatedCrsScore, null);
  assert.equal(ukResult.status, "Calculation Unavailable");
});

test("8. Profile completeness and validations reject invalid marks, future DOB, negative expenses, and duplicate appointments", () => {
  const comp = calculateProfileCompleteness(INITIAL_STUDENT_PROFILE);
  assert.equal(comp.percentage, 100);

  const futureDobIssues = validatePersonalStep({
    ...INITIAL_STUDENT_PROFILE,
    dateOfBirth: "2099-01-01",
  });
  assert.ok(futureDobIssues.some((i) => i.field === "dateOfBirth"));

  const acadIssues = validateAcademicRecord({
    ...INITIAL_STUDENT_PROFILE.academicRecords[0],
    obtainedMarks: 12,
    maximumMarks: 10,
  });
  assert.ok(acadIssues.some((i) => i.field === "obtainedMarks"));

  assert.equal(normalizeAcademicPercentage("CGPA_10", 8.5, 10), 85);

  const loanInput = buildLoanInputFromProfileAndProgramme(INITIAL_STUDENT_PROFILE, master);
  loanInput.expenses[0].amount = -500;
  const loanIssues = validateLoanInput(loanInput);
  assert.ok(loanIssues.length > 0);

  const conflict = validateAppointmentConflict(
    {
      counsellorId: INITIAL_CONSULTATIONS[0].counsellorId,
      date: INITIAL_CONSULTATIONS[0].date,
      startTime: INITIAL_CONSULTATIONS[0].startTime,
      slotId: INITIAL_CONSULTATIONS[0].slotId,
      category: INITIAL_CONSULTATIONS[0].category,
    },
    INITIAL_CONSULTATIONS,
  );
  assert.ok(conflict.length > 0);
});

test("9. Role permissions and master-data dependency protection work across student, counsellor, and admin roles", () => {
  assert.equal(canAccessRoute("student", "/admin/master-data"), false);
  assert.equal(canAccessRoute("admin", "/admin/master-data"), true);
  assert.equal(hasPermission("student", "manage_master_data"), false);
  assert.equal(hasPermission("immigration_counsellor", "review_pr_simulation"), true);
  assert.equal(hasPermission("financial_counsellor", "review_loan_calculation"), true);
  assert.equal(assertPermission("student", "manage_master_data").ok, false);

  const deps = checkMasterRecordDependencies("countries", "c-ca", master);
  assert.equal(deps.canDelete, false);
  assert.ok(deps.referencedBy.includes("Programmes"));

  const readiness = evaluateLoanReadiness(INITIAL_STUDENT_PROFILE, undefined, master);
  assert.ok(readiness.readinessPercentage > 0 && readiness.readinessPercentage <= 100);
});
