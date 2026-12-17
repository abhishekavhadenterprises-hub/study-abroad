import type {
  AmortisationRow,
  ExpenseRow,
  LoanCalculationRecord,
  LoanCalculationSummary,
  LoanCalculatorInput,
  LoanSchemeMaster,
  MasterDataStore,
  ProgrammeMaster,
  StudentProfile,
} from "@/types/cip";
import { convertCurrency } from "@/utils/format";

export function buildLoanInputFromProfileAndProgramme(
  profile: StudentProfile,
  master: MasterDataStore,
  programme?: ProgrammeMaster,
  calculationName?: string,
): LoanCalculatorInput {
  const targetProg = programme ?? master.programmes[0];
  const tuition = master.tuitionFees.find((t) => t.id === targetProg?.tuitionFeeId);
  const living = master.livingExpenses.find((l) => l.id === targetProg?.livingExpenseId);
  const durationYears = Math.max(1, Math.round(((targetProg?.durationMonths ?? 24) / 12) * 10) / 10);
  const targetCurrency = profile.financialCurrency || profile.preferredCurrency || tuition?.currencyCode || "CAD";

  const conv = (amount: number, from: string) =>
    Math.round(convertCurrency(amount, from, targetCurrency, master.exchangeRates).value);

  const tuitionCurr = tuition?.currencyCode ?? "CAD";
  const livingCurr = living?.currencyCode ?? tuitionCurr;

  const expenses: ExpenseRow[] = [
    {
      id: "exp-tuition",
      name: "Tuition Fees",
      amount: conv(tuition?.annualAmount ?? 28000, tuitionCurr),
      currency: targetCurrency,
      frequency: "Annual",
      periods: Math.max(1, Math.ceil(durationYears)),
      category: "Tuition",
    },
    {
      id: "exp-app",
      name: "Application & Admission Fees",
      amount: conv(tuition?.applicationFee ?? 120, tuitionCurr),
      currency: targetCurrency,
      frequency: "One-time",
      periods: 1,
      category: "Fees",
    },
    {
      id: "exp-acc",
      name: "Accommodation",
      amount: conv(Math.round((living?.annualAccommodation ?? 12000) / 12), livingCurr),
      currency: targetCurrency,
      frequency: "Monthly",
      periods: targetProg?.durationMonths ?? 24,
      category: "Living",
    },
    {
      id: "exp-food",
      name: "Food & Groceries",
      amount: conv(Math.round((living?.annualFood ?? 4000) / 12), livingCurr),
      currency: targetCurrency,
      frequency: "Monthly",
      periods: targetProg?.durationMonths ?? 24,
      category: "Living",
    },
    {
      id: "exp-trans",
      name: "Local Transportation",
      amount: conv(Math.round((living?.annualTransport ?? 1600) / 12), livingCurr),
      currency: targetCurrency,
      frequency: "Monthly",
      periods: targetProg?.durationMonths ?? 24,
      category: "Living",
    },
    {
      id: "exp-ins",
      name: "Health Insurance",
      amount: conv(living?.annualInsurance ?? 950, livingCurr),
      currency: targetCurrency,
      frequency: "Annual",
      periods: Math.max(1, Math.ceil(durationYears)),
      category: "Fees",
    },
    {
      id: "exp-books",
      name: "Books & Study Materials",
      amount: conv(600, targetCurrency),
      currency: targetCurrency,
      frequency: "Annual",
      periods: Math.max(1, Math.ceil(durationYears)),
      category: "Other",
    },
    {
      id: "exp-visa",
      name: "Visa & Biometrics Fees",
      amount: conv(350, targetCurrency),
      currency: targetCurrency,
      frequency: "One-time",
      periods: 1,
      category: "Fees",
    },
    {
      id: "exp-travel",
      name: "Initial Airfare & Relocation",
      amount: conv(1800, targetCurrency),
      currency: targetCurrency,
      frequency: "One-time",
      periods: 1,
      category: "Travel",
    },
  ];

  const savings = conv(profile.personalSavings, profile.financialCurrency);
  const family = conv(profile.familyContribution, profile.financialCurrency);
  const schol = conv(profile.confirmedScholarshipAmount, profile.financialCurrency);
  const other = conv(profile.otherFunding, profile.financialCurrency);

  return {
    calculationName:
      calculationName ??
      `${master.cities.find((c) => c.id === targetProg?.cityId)?.name ?? "Study"} Funding Plan`,
    sourceCountry: profile.currentCountry || "India",
    destinationCountryId: targetProg?.countryId ?? "c-ca",
    universityId: targetProg?.universityId ?? "u-1",
    programmeId: targetProg?.id ?? "prog-1",
    durationMonths: targetProg?.durationMonths ?? 24,
    intakeId: targetProg?.intakeIds[0] ?? "in-f27",
    currency: targetCurrency,
    expenses,
    personalSavings: savings,
    familyContribution: family,
    confirmedScholarships: schol,
    grants: 0,
    otherFunding: other,
    desiredLoanAmount: conv(profile.preferredLoanAmount || 45000, profile.financialCurrency),
    interestRatePercent: 9.5,
    loanTenureMonths: 84,
    repaymentFrequency: "Monthly",
    moratoriumMonths: targetProg?.durationMonths ?? 24,
    interestDuringMoratorium: "Simple Accrual",
    processingFeePercent: 1.0,
    coApplicantAvailable: profile.coApplicantAvailable,
    collateralAvailable: profile.collateralAvailable,
  };
}

export function normaliseExpenseTotal(
  row: ExpenseRow,
  targetCurrency: string,
  master: MasterDataStore,
): number {
  const safeAmount = Math.max(0, Number.isFinite(row.amount) ? row.amount : 0);
  const safePeriods = row.frequency === "One-time" ? 1 : Math.max(1, Math.round(row.periods || 1));
  const converted = convertCurrency(
    safeAmount * safePeriods,
    row.currency,
    targetCurrency,
    master.exchangeRates,
  ).value;
  return Math.round(converted * 100) / 100;
}

export function calculateEmiAndSchedule(params: {
  principal: number;
  annualInterestRatePercent: number;
  tenureMonths: number;
  moratoriumMonths: number;
  interestDuringMoratorium: LoanCalculatorInput["interestDuringMoratorium"];
}): {
  effectivePrincipal: number;
  emi: number;
  totalInterest: number;
  totalRepayment: number;
  schedule: AmortisationRow[];
} {
  const basePrincipal = Math.max(0, params.principal);
  const n = Math.max(1, Math.round(params.tenureMonths));
  const annualRate = Math.max(0, params.annualInterestRatePercent);
  const r = annualRate / 12 / 100;

  let moratoriumInterest = 0;
  if (params.moratoriumMonths > 0 && annualRate > 0) {
    moratoriumInterest = basePrincipal * r * params.moratoriumMonths;
  }

  const effectivePrincipal =
    params.interestDuringMoratorium === "Capitalised"
      ? basePrincipal + moratoriumInterest
      : basePrincipal;

  if (effectivePrincipal <= 0) {
    return {
      effectivePrincipal: 0,
      emi: 0,
      totalInterest: 0,
      totalRepayment: 0,
      schedule: [],
    };
  }

  let emi = 0;
  if (r === 0) {
    emi = effectivePrincipal / n;
  } else {
    const factor = Math.pow(1 + r, n);
    emi = (effectivePrincipal * r * factor) / (factor - 1);
  }

  const schedule: AmortisationRow[] = [];
  let balance = effectivePrincipal;
  let totalInterestAccrued =
    params.interestDuringMoratorium === "Simple Accrual" ||
    params.interestDuringMoratorium === "Interest Serviced Monthly"
      ? moratoriumInterest
      : 0;

  for (let i = 1; i <= n; i++) {
    const opening = balance;
    const interest = r === 0 ? 0 : opening * r;
    let principalComponent = emi - interest;
    let actualEmi = emi;

    // Adjust final payment for rounding differences
    if (i === n || principalComponent >= opening) {
      principalComponent = opening;
      actualEmi = opening + interest;
    }

    const closing = Math.max(0, opening - principalComponent);
    totalInterestAccrued += interest;

    schedule.push({
      paymentNumber: i,
      openingBalance: Math.round(opening * 100) / 100,
      emi: Math.round(actualEmi * 100) / 100,
      principalComponent: Math.round(principalComponent * 100) / 100,
      interestComponent: Math.round(interest * 100) / 100,
      closingBalance: Math.round(closing * 100) / 100,
    });

    balance = closing;
    if (balance <= 0) break;
  }

  const totalSchedulePayments = schedule.reduce((sum, row) => sum + row.emi, 0);
  const nonCapitalisedMoratorium =
    params.interestDuringMoratorium === "Capitalised" ? 0 : moratoriumInterest;
  const totalRepayment = totalSchedulePayments + nonCapitalisedMoratorium;

  return {
    effectivePrincipal: Math.round(effectivePrincipal * 100) / 100,
    emi: Math.round(emi * 100) / 100,
    totalInterest: Math.round(totalInterestAccrued * 100) / 100,
    totalRepayment: Math.round(totalRepayment * 100) / 100,
    schedule,
  };
}

export function calculateLoanSummary(
  input: LoanCalculatorInput,
  master: MasterDataStore,
): LoanCalculationSummary {
  let totalTuitionFees = 0;
  let totalLivingAndOtherExpenses = 0;

  for (const row of input.expenses) {
    const normalised = normaliseExpenseTotal(row, input.currency, master);
    if (row.category === "Tuition") {
      totalTuitionFees += normalised;
    } else {
      totalLivingAndOtherExpenses += normalised;
    }
  }

  const totalEducationCost = Math.round((totalTuitionFees + totalLivingAndOtherExpenses) * 100) / 100;
  const totalAvailableFunds =
    Math.round(
      (Math.max(0, input.personalSavings) +
        Math.max(0, input.familyContribution) +
        Math.max(0, input.confirmedScholarships) +
        Math.max(0, input.grants) +
        Math.max(0, input.otherFunding)) *
        100,
    ) / 100;

  const fundingGap = Math.max(0, Math.round((totalEducationCost - totalAvailableFunds) * 100) / 100);
  const fundingSurplus = Math.max(0, Math.round((totalAvailableFunds - totalEducationCost) * 100) / 100);
  const fundingPercentageRaw =
    totalEducationCost <= 0
      ? totalAvailableFunds > 0
        ? 100
        : 0
      : Math.round((totalAvailableFunds / totalEducationCost) * 1000) / 10;
  const fundingPercentageCapped = Math.min(100, Math.max(0, fundingPercentageRaw));

  const proposedLoanAmount = Math.max(0, input.desiredLoanAmount);
  const remainingUnfundedAmount = Math.max(
    0,
    Math.round((fundingGap - proposedLoanAmount) * 100) / 100,
  );

  const emiResult = calculateEmiAndSchedule({
    principal: proposedLoanAmount,
    annualInterestRatePercent: input.interestRatePercent,
    tenureMonths: input.loanTenureMonths,
    moratoriumMonths: input.moratoriumMonths,
    interestDuringMoratorium: input.interestDuringMoratorium,
  });

  const processingCharges =
    Math.round(((proposedLoanAmount * Math.max(0, input.processingFeePercent)) / 100) * 100) / 100;

  // First-year illustrative proof-of-funds gap
  const firstYearCost =
    input.durationMonths > 0
      ? Math.round((totalEducationCost / Math.max(1, input.durationMonths / 12)) * 100) / 100
      : totalEducationCost;
  const liquidPlusLoan = totalAvailableFunds + proposedLoanAmount;
  const proofOfFundsGapEstimate = Math.max(0, Math.round((firstYearCost - liquidPlusLoan) * 100) / 100);

  return {
    totalEducationCost,
    totalTuitionFees: Math.round(totalTuitionFees * 100) / 100,
    totalLivingAndOtherExpenses: Math.round(totalLivingAndOtherExpenses * 100) / 100,
    totalAvailableFunds,
    fundingPercentageRaw,
    fundingPercentageCapped,
    fundingSurplus,
    fundingGap,
    proposedLoanAmount,
    effectivePrincipalAfterMoratorium: emiResult.effectivePrincipal,
    remainingUnfundedAmount,
    estimatedEmi: emiResult.emi,
    totalInterest: emiResult.totalInterest,
    processingCharges,
    totalRepayment: emiResult.totalRepayment,
    proofOfFundsGapEstimate,
    assumptions: [
      `All expenses normalised into ${input.currency} using current demo exchange rates.`,
      "One-time expenses are counted once; recurring items multiply by applicable study periods.",
      `EMI calculated on reducing balance over ${input.loanTenureMonths} months at ${input.interestRatePercent}% p.a. (${input.interestDuringMoratorium} moratorium).`,
      "Fictional calculation estimate only — verify official university invoices and bank sanction letters.",
    ],
    schedule: emiResult.schedule,
  };
}

export function buildLoanRecord(
  input: LoanCalculatorInput,
  profile: StudentProfile,
  master: MasterDataStore,
  existingId?: string,
): LoanCalculationRecord {
  const nowIso = new Date().toISOString();
  return {
    id: existingId ?? `loan-${Date.now()}`,
    calculationName: input.calculationName.trim() || "Study Funding Calculation",
    input,
    summary: calculateLoanSummary(input, master),
    status: "Up to date",
    counsellorNotes: [],
    profileSnapshotAt: profile.updatedAt,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export interface ReadinessChecklistItem {
  id: string;
  category:
    | "Academic Information"
    | "Programme Information"
    | "Education Expenses"
    | "Available Funding"
    | "Income Information"
    | "Co-applicant Information"
    | "Collateral Information"
    | "Required Documents";
  label: string;
  completed: boolean;
  missingActionRoute: string;
}

export function evaluateLoanReadiness(
  profile: StudentProfile,
  activeCalculation: LoanCalculationRecord | undefined,
  master: MasterDataStore,
): {
  items: ReadinessChecklistItem[];
  readinessPercentage: number;
  completedCount: number;
  totalCount: number;
  recommendedNextSteps: string[];
} {
  const items: ReadinessChecklistItem[] = [
    {
      id: "rd-acad",
      category: "Academic Information",
      label: "Academic qualification & marks recorded",
      completed: profile.academicRecords.length > 0 && profile.academicRecords[0].normalizedPercentage > 0,
      missingActionRoute: "/profile",
    },
    {
      id: "rd-prog",
      category: "Programme Information",
      label: "Target programme & university selected",
      completed: Boolean(activeCalculation?.input.programmeId),
      missingActionRoute: "/programme-matcher/matches",
    },
    {
      id: "rd-exp",
      category: "Education Expenses",
      label: "Tuition & living expenses estimated",
      completed: (activeCalculation?.summary.totalEducationCost ?? 0) > 0,
      missingActionRoute: "/education-loan/calculator",
    },
    {
      id: "rd-funds",
      category: "Available Funding",
      label: "Personal savings / family / scholarship figures entered",
      completed: profile.personalSavings + profile.familyContribution + profile.confirmedScholarshipAmount > 0,
      missingActionRoute: "/education-loan/calculator",
    },
    {
      id: "rd-inc",
      category: "Income Information",
      label: "Annual family income & existing obligations provided",
      completed: profile.annualFamilyIncome > 0,
      missingActionRoute: "/profile",
    },
    {
      id: "rd-coapp",
      category: "Co-applicant Information",
      label: "Co-applicant availability confirmed",
      completed: profile.coApplicantAvailable,
      missingActionRoute: "/profile",
    },
    {
      id: "rd-col",
      category: "Collateral Information",
      label: "Collateral availability assessed (for secured schemes)",
      completed: profile.collateralAvailable || (activeCalculation?.input.desiredLoanAmount ?? 0) <= 60000,
      missingActionRoute: "/education-loan/lenders",
    },
    ...master.documentRequirements
      .filter((d) => d.active && (d.category === "Financial" || d.id === "doc-pass" || d.id === "doc-tr"))
      .map((d) => ({
        id: `rd-${d.id}`,
        category: "Required Documents" as const,
        label: d.name,
        completed: profile.uploadedDocumentIds.includes(d.id),
        missingActionRoute: "/profile",
      })),
  ];

  const completedCount = items.filter((i) => i.completed).length;
  const totalCount = items.length;
  const readinessPercentage = Math.round((completedCount / Math.max(1, totalCount)) * 100);
  const recommendedNextSteps = items
    .filter((i) => !i.completed)
    .slice(0, 4)
    .map((i) => `Complete ${i.category}: ${i.label}`);

  return {
    items,
    readinessPercentage,
    completedCount,
    totalCount,
    recommendedNextSteps,
  };
}

export function estimateSchemeOffer(
  scheme: LoanSchemeMaster,
  loanAmountInCurrency: number,
  displayCurrency: string,
  tenureMonths: number,
  master: MasterDataStore,
) {
  const maxInDisplay = Math.round(
    convertCurrency(scheme.maxLoanAmount, scheme.currencyCode, displayCurrency, master.exchangeRates).value,
  );
  const effectivePrincipal = Math.min(Math.max(0, loanAmountInCurrency), maxInDisplay);
  const emiResult = calculateEmiAndSchedule({
    principal: effectivePrincipal,
    annualInterestRatePercent: scheme.interestRatePercent,
    tenureMonths: Math.min(tenureMonths, scheme.maxTenureMonths),
    moratoriumMonths: scheme.moratoriumMonths,
    interestDuringMoratorium: "Simple Accrual",
  });

  return {
    maxLoanInDisplay: maxInDisplay,
    estimatedEmi: emiResult.emi,
    estimatedTotalRepayment: emiResult.totalRepayment,
    processingFeeAmount: Math.round((effectivePrincipal * scheme.processingFeePercent) / 100),
  };
}
