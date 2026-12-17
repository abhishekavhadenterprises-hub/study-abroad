import type {
  AcademicRecord,
  ConsultationAppointment,
  ExpenseRow,
  LanguageTestMaster,
  LanguageTestRecord,
  LoanCalculatorInput,
  StudentProfile,
  WorkExperienceRecord,
} from "@/types/cip";

export interface ValidationIssue {
  field: string;
  message: string;
  recovery: string;
}

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MOBILE_REGEX = /^[+\d][\d\s\-()]{6,18}\d$/;

export function validatePersonalStep(profile: StudentProfile): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!profile.fullName.trim()) {
    issues.push({
      field: "fullName",
      message: "Full name is required.",
      recovery: "Enter your legal name as shown on your passport.",
    });
  }
  if (!EMAIL_REGEX.test(profile.email.trim())) {
    issues.push({
      field: "email",
      message: "Enter a valid email address.",
      recovery: "Use a standard format such as student@example.com.",
    });
  }
  if (!MOBILE_REGEX.test(profile.mobileNumber.trim())) {
    issues.push({
      field: "mobileNumber",
      message: "Enter a valid mobile number with country code.",
      recovery: "Include 7–18 digits, e.g. +91 98765 43210.",
    });
  }
  if (!profile.dateOfBirth) {
    issues.push({
      field: "dateOfBirth",
      message: "Date of birth is required.",
      recovery: "Select your birth date to enable age-dependent eligibility & PR scoring.",
    });
  } else {
    const dob = new Date(`${profile.dateOfBirth}T12:00:00`);
    const today = new Date();
    if (Number.isNaN(dob.getTime()) || dob > today) {
      issues.push({
        field: "dateOfBirth",
        message: "Date of birth cannot be in the future.",
        recovery: "Choose a valid past birth date.",
      });
    }
  }
  if (!profile.nationality.trim()) {
    issues.push({
      field: "nationality",
      message: "Nationality is required.",
      recovery: "Select or enter your country of citizenship.",
    });
  }
  return issues;
}

export function validateAcademicRecord(
  record: AcademicRecord,
  existing: AcademicRecord[] = [],
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!record.qualificationId) {
    issues.push({
      field: "qualificationId",
      message: "Select a qualification level.",
      recovery: "Pick your highest or relevant academic qualification.",
    });
  }
  if (!record.institution.trim()) {
    issues.push({
      field: "institution",
      message: "University or college name is required.",
      recovery: "Enter the awarding institution name.",
    });
  }
  if (record.maximumMarks <= 0) {
    issues.push({
      field: "maximumMarks",
      message: "Maximum marks/scale must be greater than zero.",
      recovery: "Set 100 for Percentage, 10 for CGPA-10, or 4 for GPA-4.",
    });
  }
  if (record.obtainedMarks < 0 || record.obtainedMarks > record.maximumMarks) {
    issues.push({
      field: "obtainedMarks",
      message: "Obtained marks cannot be negative or exceed maximum marks.",
      recovery: `Enter a score between 0 and ${record.maximumMarks}.`,
    });
  }
  if (record.gradingSystem === "CGPA_10" && record.maximumMarks > 10) {
    issues.push({
      field: "maximumMarks",
      message: "CGPA (10-point) maximum scale cannot exceed 10.",
      recovery: "Use 10 as the maximum scale or switch grading system to Percentage.",
    });
  }
  if (record.gradingSystem === "GPA_4" && record.maximumMarks > 4.5) {
    issues.push({
      field: "maximumMarks",
      message: "4-point GPA maximum scale cannot exceed 4.5.",
      recovery: "Use 4 as the maximum scale or switch grading system.",
    });
  }
  if (record.backlogs < 0) {
    issues.push({
      field: "backlogs",
      message: "Backlogs cannot be negative.",
      recovery: "Enter 0 if you have no academic backlogs.",
    });
  }
  if (record.educationGapMonths < 0) {
    issues.push({
      field: "educationGapMonths",
      message: "Education gap months cannot be negative.",
      recovery: "Enter 0 if there is no study gap.",
    });
  }
  if (record.educationGapMonths > 12 && !record.educationGapExplanation.trim()) {
    issues.push({
      field: "educationGapExplanation",
      message: "Please explain an education gap exceeding 12 months.",
      recovery: "Add work, exam prep, or personal activity context.",
    });
  }
  const duplicate = existing.some(
    (r) =>
      r.id !== record.id &&
      r.qualificationId === record.qualificationId &&
      r.institution.trim().toLowerCase() === record.institution.trim().toLowerCase() &&
      r.passingYear === record.passingYear,
  );
  if (duplicate) {
    issues.push({
      field: "qualificationId",
      message: "Duplicate academic record detected.",
      recovery: "Edit the existing record instead of adding an identical qualification.",
    });
  }
  return issues;
}

export function validateLanguageRecord(
  record: LanguageTestRecord,
  testMaster: LanguageTestMaster | undefined,
  existing: LanguageTestRecord[] = [],
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!testMaster) {
    issues.push({
      field: "testId",
      message: "Select a valid language test.",
      recovery: "Choose IELTS, TOEFL, PTE, Duolingo, or CELPIP.",
    });
    return issues;
  }
  const bands: ("listening" | "reading" | "writing" | "speaking")[] = [
    "listening",
    "reading",
    "writing",
    "speaking",
  ];
  if (record.overall < testMaster.minScore || record.overall > testMaster.maxScore) {
    issues.push({
      field: "overall",
      message: `${testMaster.name} overall score must be between ${testMaster.minScore} and ${testMaster.maxScore}.`,
      recovery: `Adjust overall score within ${testMaster.minScore}–${testMaster.maxScore}.`,
    });
  }
  for (const b of bands) {
    if (!testMaster.subScores.includes(b)) continue;
    const val = record[b];
    if (val < 0 || val > testMaster.subScoreMax) {
      issues.push({
        field: b,
        message: `${b[0].toUpperCase() + b.slice(1)} score must be between 0 and ${testMaster.subScoreMax}.`,
        recovery: `Enter a valid ${testMaster.name} section score.`,
      });
    }
  }
  const duplicate = existing.some(
    (r) =>
      r.id !== record.id &&
      r.testId === record.testId &&
      r.examDate === record.examDate &&
      Boolean(r.examDate),
  );
  if (duplicate) {
    issues.push({
      field: "examDate",
      message: "A language test for the same test and date already exists.",
      recovery: "Update the existing score or select a different exam date.",
    });
  }
  return issues;
}

export function validateWorkRecord(
  record: WorkExperienceRecord,
  existing: WorkExperienceRecord[] = [],
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!record.companyName.trim()) {
    issues.push({
      field: "companyName",
      message: "Company name is required.",
      recovery: "Enter your employer or organisation name.",
    });
  }
  if (!record.designation.trim()) {
    issues.push({
      field: "designation",
      message: "Designation / job title is required.",
      recovery: "Enter your role title.",
    });
  }
  if (!record.startDate) {
    issues.push({
      field: "startDate",
      message: "Start date is required.",
      recovery: "Select when this role started.",
    });
  }
  if (!record.currentlyWorking && record.endDate && record.startDate && record.endDate < record.startDate) {
    issues.push({
      field: "endDate",
      message: "End date cannot be earlier than start date.",
      recovery: "Pick an end date after the start date or toggle Currently Working.",
    });
  }
  const duplicate = existing.some(
    (r) =>
      r.id !== record.id &&
      r.companyName.trim().toLowerCase() === record.companyName.trim().toLowerCase() &&
      r.designation.trim().toLowerCase() === record.designation.trim().toLowerCase() &&
      r.startDate === record.startDate,
  );
  if (duplicate) {
    issues.push({
      field: "companyName",
      message: "Duplicate employment record detected.",
      recovery: "Modify the existing employment entry instead.",
    });
  }
  return issues;
}

export function validateLoanInput(input: LoanCalculatorInput): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!input.calculationName.trim()) {
    issues.push({
      field: "calculationName",
      message: "Calculation name is required.",
      recovery: "Provide a descriptive name such as 'Toronto MSc Funding Plan'.",
    });
  }
  for (const row of input.expenses) {
    if (row.amount < 0) {
      issues.push({
        field: `expense-${row.id}`,
        message: `Expense "${row.name}" cannot be negative.`,
        recovery: "Enter 0 or a positive amount.",
      });
    }
    if (row.periods <= 0) {
      issues.push({
        field: `expense-periods-${row.id}`,
        message: `Periods for "${row.name}" must be at least 1.`,
        recovery: "Set 1 for one-time items or the applicable study periods.",
      });
    }
  }
  const fundFields: [keyof LoanCalculatorInput, string][] = [
    ["personalSavings", "Personal savings"],
    ["familyContribution", "Family contribution"],
    ["confirmedScholarships", "Confirmed scholarships"],
    ["grants", "Grants"],
    ["otherFunding", "Other funding"],
    ["desiredLoanAmount", "Desired loan amount"],
  ];
  for (const [k, label] of fundFields) {
    if (Number(input[k]) < 0) {
      issues.push({
        field: String(k),
        message: `${label} cannot be negative.`,
        recovery: "Enter 0 or a positive value.",
      });
    }
  }
  if (input.interestRatePercent < 0 || input.interestRatePercent > 40) {
    issues.push({
      field: "interestRatePercent",
      message: "Interest rate must be between 0% and 40%.",
      recovery: "Enter 0 for interest-free loans or a realistic annual percentage rate.",
    });
  }
  if (input.loanTenureMonths <= 0) {
    issues.push({
      field: "loanTenureMonths",
      message: "Loan tenure must be greater than zero months.",
      recovery: "Choose a tenure such as 60, 84, or 120 months.",
    });
  }
  if (input.moratoriumMonths < 0) {
    issues.push({
      field: "moratoriumMonths",
      message: "Moratorium period cannot be negative.",
      recovery: "Enter 0 if repayment begins immediately.",
    });
  }
  return issues;
}

export function validateExpenseRow(row: ExpenseRow): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!row.name.trim()) {
    issues.push({
      field: "name",
      message: "Expense name is required.",
      recovery: "Describe the expense (e.g., Health Insurance).",
    });
  }
  if (row.amount < 0) {
    issues.push({
      field: "amount",
      message: "Expense amount cannot be negative.",
      recovery: "Enter 0 or a positive amount.",
    });
  }
  if (row.periods <= 0) {
    issues.push({
      field: "periods",
      message: "Applicable periods must be at least 1.",
      recovery: "Use 1 for one-time fees.",
    });
  }
  return issues;
}

export function validateAppointmentConflict(
  candidate: {
    id?: string;
    counsellorId: string;
    date: string;
    startTime: string;
    slotId: string;
    category: string;
  },
  existing: ConsultationAppointment[],
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!candidate.counsellorId) {
    issues.push({
      field: "counsellorId",
      message: "Select a counsellor.",
      recovery: "Choose an available counsellor for this category.",
    });
  }
  if (!candidate.date || !candidate.startTime) {
    issues.push({
      field: "slotId",
      message: "Select an available date and time slot.",
      recovery: "Pick one of the open time slots.",
    });
  }
  const slotConflict = existing.some(
    (a) =>
      a.id !== candidate.id &&
      a.status !== "Cancelled" &&
      a.counsellorId === candidate.counsellorId &&
      a.date === candidate.date &&
      a.startTime === candidate.startTime,
  );
  if (slotConflict) {
    issues.push({
      field: "slotId",
      message: "This counsellor slot is already booked.",
      recovery: "Select a different time slot or counsellor.",
    });
  }
  const duplicateStudentBooking = existing.some(
    (a) =>
      a.id !== candidate.id &&
      a.status !== "Cancelled" &&
      a.category === candidate.category &&
      a.date === candidate.date &&
      a.startTime === candidate.startTime,
  );
  if (duplicateStudentBooking) {
    issues.push({
      field: "slotId",
      message: "You already have a consultation scheduled at this date and time.",
      recovery: "Choose another time slot.",
    });
  }
  return issues;
}
