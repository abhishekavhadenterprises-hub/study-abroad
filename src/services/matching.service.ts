import { MATCH_WEIGHTS } from "@/constants/cip";
import type {
  AcademicRecord,
  EligibilityComparisonRow,
  EligibilityStatus,
  MatchBreakdownItem,
  MasterDataStore,
  ProgrammeMaster,
  ProgrammeMatchResult,
  ProgrammeMatchSearchInput,
  StudentProfile,
} from "@/types/cip";
import { calculateNonOverlappingExperience, convertCurrency, normalizeAcademicPercentage } from "@/utils/format";

export interface MatchingEngineWeights {
  academic: number;
  language: number;
  budget: number;
  preferences: number;
  experience: number;
  intake: number;
}

export function buildSearchInputFromProfile(
  profile: StudentProfile,
  master: MasterDataStore,
): ProgrammeMatchSearchInput {
  const highestAcademic: AcademicRecord | undefined = [...profile.academicRecords].sort(
    (a, b) => b.passingYear - a.passingYear,
  )[0];
  const latestLanguage = profile.languageTests[0];
  const exp = calculateNonOverlappingExperience(profile.workExperiences);
  const gapYears = highestAcademic ? Math.round((highestAcademic.educationGapMonths / 12) * 10) / 10 : 0;
  const minBand = latestLanguage
    ? Math.min(
        latestLanguage.listening || latestLanguage.overall,
        latestLanguage.reading || latestLanguage.overall,
        latestLanguage.writing || latestLanguage.overall,
        latestLanguage.speaking || latestLanguage.overall,
      )
    : "";

  return {
    countryId: profile.preferredCountryIds[0] ?? "",
    provinceId: "",
    cityId: "",
    studyLevelId: profile.preferredStudyLevelIds[0] ?? "",
    subjectCategoryId: profile.preferredSubjectCategoryIds[0] ?? "",
    programmeQuery: "",
    universityId: "",
    qualificationId: highestAcademic?.qualificationId ?? "",
    academicPercentage: highestAcademic?.normalizedPercentage ?? "",
    gradingSystem: highestAcademic?.gradingSystem ?? "Percentage",
    languageTestId: latestLanguage?.testId ?? master.languageTests[0]?.id ?? "lt-ielts",
    languageOverall: latestLanguage?.overall ?? "",
    languageMinBand: minBand,
    workExperienceYears: profile.workExperiences.length > 0 ? exp.totalYears : 0,
    backlogs: highestAcademic?.backlogs ?? 0,
    studyGapYears: gapYears,
    preferredIntakeId: profile.preferredIntakeId ?? "",
    maxTuitionFees: profile.annualBudget || "",
    currency: profile.preferredCurrency || "CAD",
    scholarshipOnly: profile.scholarshipRequired,
    maxDurationMonths: "",
  };
}

function normalizeLanguageToIeltsEquivalent(
  testCode: string,
  score: number,
): number {
  if (!Number.isFinite(score) || score <= 0) return 0;
  switch (testCode) {
    case "IELTS":
      return score;
    case "TOEFL":
      if (score >= 110) return 8.0;
      if (score >= 102) return 7.5;
      if (score >= 94) return 7.0;
      if (score >= 79) return 6.5;
      if (score >= 60) return 6.0;
      return 5.5;
    case "PTE":
      if (score >= 79) return 8.0;
      if (score >= 73) return 7.5;
      if (score >= 65) return 7.0;
      if (score >= 58) return 6.5;
      if (score >= 50) return 6.0;
      return 5.5;
    case "DUOLINGO":
      if (score >= 135) return 7.5;
      if (score >= 120) return 7.0;
      if (score >= 110) return 6.5;
      if (score >= 100) return 6.0;
      return 5.5;
    case "CELPIP":
      if (score >= 10) return 8.0;
      if (score >= 9) return 7.5;
      if (score >= 8) return 7.0;
      if (score >= 7) return 6.5;
      return 6.0;
    default:
      return score;
  }
}

/**
 * Replaceable Matching Service — designed so a backend/AI scoring service can swap in cleanly.
 * Evaluates mandatory eligibility first, then calculates a weighted compatibility score.
 * Compatibility score is kept strictly separate from admission probability.
 */
export function evaluateProgrammeMatch(
  programme: ProgrammeMaster,
  search: ProgrammeMatchSearchInput,
  profile: StudentProfile,
  master: MasterDataStore,
  weights: MatchingEngineWeights = MATCH_WEIGHTS,
): ProgrammeMatchResult {
  const elig = master.eligibilities.find((e) => e.id === programme.eligibilityId);
  const langRule = master.languageRules.find((l) => l.id === programme.languageRuleId);
  const tuition = master.tuitionFees.find((t) => t.id === programme.tuitionFeeId);
  const living = master.livingExpenses.find((l) => l.id === programme.livingExpenseId);
  const testMaster = master.languageTests.find((t) => t.id === search.languageTestId);

  const displayCurrency = search.currency || profile.preferredCurrency || "CAD";
  const normalizedAnnualTuition = tuition
    ? Math.round(
        convertCurrency(tuition.annualAmount, tuition.currencyCode, displayCurrency, master.exchangeRates)
          .value,
      )
    : 0;
  const normalizedLivingCost = living
    ? Math.round(
        convertCurrency(
          living.annualLivingAmount,
          living.currencyCode,
          displayCurrency,
          master.exchangeRates,
        ).value,
      )
    : 0;

  const missingFields: string[] = [];
  const eligibilityComparison: EligibilityComparisonRow[] = [];

  // 1. Qualification check
  const studentQualId = search.qualificationId || profile.academicRecords[0]?.qualificationId || "";
  const studentQual = master.qualifications.find((q) => q.id === studentQualId);
  const reqQualLabels = (elig?.requiredQualificationIds ?? [])
    .map((id) => master.qualifications.find((q) => q.id === id)?.name ?? id)
    .join(" / ");
  const qualMet =
    !elig || elig.requiredQualificationIds.length === 0
      ? true
      : Boolean(studentQualId) && elig.requiredQualificationIds.includes(studentQualId);

  if (!studentQualId) missingFields.push("Highest academic qualification");
  eligibilityComparison.push({
    requirement: "Prior Qualification",
    programmeRequirement: reqQualLabels || "Relevant prior qualification",
    studentQualification: studentQual?.name ?? "Not provided",
    status: !studentQualId ? "Missing Info" : qualMet ? "Met" : "Not Met",
  });

  // 2. Academic score check
  const rawScore =
    search.academicPercentage === "" ? null : Number(search.academicPercentage);
  const studentPct =
    rawScore === null
      ? null
      : search.gradingSystem === "Percentage"
        ? rawScore
        : search.gradingSystem === "CGPA_10"
          ? normalizeAcademicPercentage("CGPA_10", rawScore, 10)
          : normalizeAcademicPercentage("GPA_4", rawScore, 4);
  if (studentPct === null) missingFields.push("Academic score / percentage");
  const minPct = elig?.minPercentage ?? 60;
  const acadMet = studentPct !== null && studentPct >= minPct;
  const acadBorderline = studentPct !== null && studentPct >= minPct - 3 && studentPct < minPct;

  eligibilityComparison.push({
    requirement: "Academic Score",
    programmeRequirement: `Minimum ${minPct}% equivalent`,
    studentQualification: studentPct === null ? "Not provided" : `${studentPct}%`,
    status:
      studentPct === null
        ? "Missing Info"
        : acadMet
          ? "Met"
          : acadBorderline
            ? "Review"
            : "Not Met",
  });

  // 3. Backlogs & Study Gap
  const backlogs = search.backlogs === "" ? 0 : Number(search.backlogs);
  const maxBacklogs = elig?.maxBacklogs ?? 5;
  const backlogsMet = backlogs <= maxBacklogs;
  eligibilityComparison.push({
    requirement: "Backlogs Limit",
    programmeRequirement: `Up to ${maxBacklogs}`,
    studentQualification: `${backlogs}`,
    status: backlogsMet ? "Met" : "Not Met",
  });

  const gapYears = search.studyGapYears === "" ? 0 : Number(search.studyGapYears);
  const maxGap = elig?.maxStudyGapYears ?? 5;
  const gapMet = gapYears <= maxGap;
  eligibilityComparison.push({
    requirement: "Study Gap",
    programmeRequirement: `Up to ${maxGap} years`,
    studentQualification: `${gapYears} years`,
    status: gapMet ? "Met" : "Review",
  });

  // 4. Language check
  const overallInput = search.languageOverall === "" ? null : Number(search.languageOverall);
  const minBandInput = search.languageMinBand === "" ? overallInput : Number(search.languageMinBand);
  if (overallInput === null) missingFields.push("Language proficiency score");
  const ieltsEq = overallInput !== null ? normalizeLanguageToIeltsEquivalent(testMaster?.code ?? "IELTS", overallInput) : 0;
  const ieltsBandEq = minBandInput !== null ? normalizeLanguageToIeltsEquivalent(testMaster?.code ?? "IELTS", minBandInput) : 0;
  const reqOverall = langRule?.minOverall ?? 6.5;
  const reqBand = langRule?.minListening ?? 6.0;
  const langMet = overallInput !== null && ieltsEq >= reqOverall && ieltsBandEq >= reqBand;
  const langNear = overallInput !== null && !langMet && ieltsEq >= reqOverall - 0.5;

  eligibilityComparison.push({
    requirement: "Language Proficiency",
    programmeRequirement: `IELTS ${reqOverall} overall (min ${reqBand} band) or equiv.`,
    studentQualification:
      overallInput === null
        ? "Not provided"
        : `${testMaster?.code ?? "Test"} ${overallInput} (IELTS ~${ieltsEq.toFixed(1)})`,
    status:
      overallInput === null
        ? "Missing Info"
        : langMet
          ? "Met"
          : langNear
            ? "Review"
            : "Not Met",
  });

  // 5. Work Experience (mandatory if minWorkExperienceYears > 0, e.g. MBA)
  const expYears =
    search.workExperienceYears === "" ? 0 : Number(search.workExperienceYears);
  const reqExp = elig?.minWorkExperienceYears ?? 0;
  const expMet = expYears >= reqExp;
  if (reqExp > 0) {
    eligibilityComparison.push({
      requirement: "Work Experience",
      programmeRequirement: `Minimum ${reqExp} years`,
      studentQualification: `${expYears} years`,
      status: expMet ? "Met" : "Not Met",
    });
  }

  // Determine Eligibility Status strictly before scoring
  let eligibilityStatus: EligibilityStatus = "Meets listed requirements";
  const hardFail = !qualMet || (studentPct !== null && !acadMet && !acadBorderline) || !backlogsMet || (overallInput !== null && !langMet && !langNear) || !expMet;
  const needsReview = acadBorderline || !gapMet || langNear;

  if (hardFail) {
    eligibilityStatus = "Requirements not met";
  } else if (missingFields.length > 0) {
    eligibilityStatus = "Additional information required";
  } else if (needsReview) {
    eligibilityStatus = "Requires counsellor review";
  }

  // Weighted Compatibility Breakdown (30 / 20 / 20 / 15 / 10 / 5)
  const academicScore =
    studentPct === null ? 0 : Math.min(100, Math.max(0, Math.round(60 + (studentPct - minPct) * 2)));
  const languageScore =
    overallInput === null ? 0 : Math.min(100, Math.max(0, Math.round(70 + (ieltsEq - reqOverall) * 20)));

  const budgetLimit = search.maxTuitionFees === "" ? null : Number(search.maxTuitionFees);
  const budgetScore =
    budgetLimit === null || budgetLimit <= 0
      ? 50
      : normalizedAnnualTuition <= budgetLimit
        ? 100
        : Math.max(15, Math.round(100 - ((normalizedAnnualTuition - budgetLimit) / budgetLimit) * 100));

  const prefCountryMatch =
    (search.countryId ? programme.countryId === search.countryId : profile.preferredCountryIds.includes(programme.countryId)) ||
    profile.preferredCountryIds.length === 0;
  const prefLevelMatch =
    (search.studyLevelId ? programme.studyLevelId === search.studyLevelId : profile.preferredStudyLevelIds.includes(programme.studyLevelId)) ||
    profile.preferredStudyLevelIds.length === 0;
  const prefSubjectMatch =
    (search.subjectCategoryId ? programme.subjectCategoryId === search.subjectCategoryId : profile.preferredSubjectCategoryIds.includes(programme.subjectCategoryId)) ||
    profile.preferredSubjectCategoryIds.length === 0;
  const prefHits = [prefCountryMatch, prefLevelMatch, prefSubjectMatch].filter(Boolean).length;
  const preferenceScore = Math.round((prefHits / 3) * 100);

  const experienceScore =
    reqExp > 0
      ? Math.min(100, Math.round((expYears / reqExp) * 85))
      : Math.min(100, 65 + Math.round(expYears * 12));

  const targetIntakeId = search.preferredIntakeId || profile.preferredIntakeId;
  const intakeMatch = !targetIntakeId || programme.intakeIds.includes(targetIntakeId);
  const intakeScore = intakeMatch ? 100 : 40;

  const breakdown: MatchBreakdownItem[] = [
    {
      criterion: "Academic",
      weightPercent: weights.academic,
      scoreOutOf100: academicScore,
      weightedContribution: Math.round((academicScore * weights.academic) / 100),
      available: studentPct !== null,
      explanation:
        studentPct === null
          ? "Academic score missing; 0 contribution applied."
          : `${studentPct}% vs ${minPct}% listed threshold.`,
    },
    {
      criterion: "Language",
      weightPercent: weights.language,
      scoreOutOf100: languageScore,
      weightedContribution: Math.round((languageScore * weights.language) / 100),
      available: overallInput !== null,
      explanation:
        overallInput === null
          ? "Language test score missing; 0 contribution applied."
          : `IELTS-equivalent ${ieltsEq.toFixed(1)} vs ${reqOverall} required.`,
    },
    {
      criterion: "Budget",
      weightPercent: weights.budget,
      scoreOutOf100: budgetScore,
      weightedContribution: Math.round((budgetScore * weights.budget) / 100),
      available: budgetLimit !== null && budgetLimit > 0,
      explanation:
        budgetLimit === null || budgetLimit <= 0
          ? "No budget cap set; neutral 50/100 applied."
          : normalizedAnnualTuition <= budgetLimit
            ? `Annual tuition (${normalizedAnnualTuition.toLocaleString()} ${displayCurrency}) is within budget.`
            : `Annual tuition exceeds target budget of ${budgetLimit.toLocaleString()} ${displayCurrency}.`,
    },
    {
      criterion: "Preferences",
      weightPercent: weights.preferences,
      scoreOutOf100: preferenceScore,
      weightedContribution: Math.round((preferenceScore * weights.preferences) / 100),
      available: true,
      explanation: `Matches ${prefHits}/3 target dimensions (country, level, subject).`,
    },
    {
      criterion: "Experience",
      weightPercent: weights.experience,
      scoreOutOf100: experienceScore,
      weightedContribution: Math.round((experienceScore * weights.experience) / 100),
      available: true,
      explanation: `${expYears} years experience evaluated against programme expectations.`,
    },
    {
      criterion: "Intake",
      weightPercent: weights.intake,
      scoreOutOf100: intakeScore,
      weightedContribution: Math.round((intakeScore * weights.intake) / 100),
      available: true,
      explanation: intakeMatch
        ? "Offered in your preferred intake."
        : "Available in alternate upcoming intakes.",
    },
  ];

  const compatibilityScore = Math.min(
    100,
    Math.max(
      0,
      breakdown.reduce((acc, b) => acc + b.weightedContribution, 0),
    ),
  );

  return {
    programmeId: programme.id,
    eligibilityStatus,
    compatibilityScore,
    admissionProbabilityLabel: programme.admissionEstimateModelAvailable
      ? "Model Estimate Available"
      : "Admission Estimate Unavailable",
    breakdown,
    eligibilityComparison,
    missingFields,
    normalizedAnnualTuition,
    normalizedLivingCost,
    displayCurrency,
  };
}

export function runProgrammeMatching(
  programmes: ProgrammeMaster[],
  search: ProgrammeMatchSearchInput,
  profile: StudentProfile,
  master: MasterDataStore,
): ProgrammeMatchResult[] {
  return programmes
    .filter((p) => p.active)
    .map((p) => evaluateProgrammeMatch(p, search, profile, master))
    .sort((a, b) => {
      const rank = (s: EligibilityStatus) =>
        s === "Meets listed requirements"
          ? 0
          : s === "Requires counsellor review"
            ? 1
            : s === "Additional information required"
              ? 2
              : 3;
      const diff = rank(a.eligibilityStatus) - rank(b.eligibilityStatus);
      return diff !== 0 ? diff : b.compatibilityScore - a.compatibilityScore;
    });
}
