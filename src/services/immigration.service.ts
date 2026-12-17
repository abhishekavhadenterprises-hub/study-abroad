import type {
  CrsBreakdownRow,
  LanguageTestMaster,
  MasterDataStore,
  PathwayStageDetail,
  ProgrammeMaster,
  PrSimulationInput,
  PrSimulationRecord,
  StudentProfile,
} from "@/types/cip";
import { calculateAgeFromDob, calculateNonOverlappingExperience } from "@/utils/format";

export function buildPrInputFromProfileAndProgramme(
  profile: StudentProfile,
  master: MasterDataStore,
  programme?: ProgrammeMaster,
  scenarioName?: string,
): PrSimulationInput {
  const highestAcad = [...profile.academicRecords].sort((a, b) => b.passingYear - a.passingYear)[0];
  const lang = profile.languageTests[0];
  const exp = calculateNonOverlappingExperience(profile.workExperiences);
  const targetProg = programme ?? master.programmes.find((p) => p.countryId === "c-ca") ?? master.programmes[0];

  const startYear = 2027;
  const durationMonths = targetProg?.durationMonths ?? 24;
  const startDate = `${startYear}-09-07`;
  const gradDateObj = new Date(`${startDate}T12:00:00`);
  gradDateObj.setMonth(gradDateObj.getMonth() + durationMonths);

  return {
    scenarioName:
      scenarioName ??
      (targetProg
        ? `${master.provinces.find((pr) => pr.id === targetProg.provinceId)?.code ?? "CA"} ${targetProg.name.slice(0, 26)}`
        : "Canada Study-to-PR Plan"),
    destinationCountryId: targetProg?.countryId ?? "c-ca",
    provinceId: targetProg?.provinceId ?? "p-on",
    universityId: targetProg?.universityId ?? "u-1",
    programmeId: targetProg?.id ?? "prog-1",
    studyLevelId: targetProg?.studyLevelId ?? "sl-pg",
    durationMonths,
    studyStartDate: startDate,
    expectedGraduationDate: gradDateObj.toISOString().slice(0, 10),
    dateOfBirth: profile.dateOfBirth,
    nationality: profile.nationality,
    countryOfResidence: profile.currentCountry,
    maritalStatus: profile.maritalStatus,
    currentQualificationId: highestAcad?.qualificationId ?? "q-b4",
    educationAssessmentDone: profile.uploadedDocumentIds.includes("doc-eca"),
    languageTestCode: lang?.testCode ?? "IELTS",
    languageTestDate: lang?.examDate ?? "",
    listening: lang?.listening ?? 0,
    reading: lang?.reading ?? 0,
    writing: lang?.writing ?? 0,
    speaking: lang?.speaking ?? 0,
    occupation: profile.workExperiences[0]?.occupation ?? "Software Developer",
    foreignWorkYears: exp.totalYears,
    projectedCanadianWorkYears: 1,
    employmentType: "Full-time",
    provincialNomination: false,
    canadianFamilyConnection: false,
    spouseQualificationId: "",
    spouseLanguageOverall: 0,
    spouseCanadianWorkYears: 0,
  };
}

function estimateClbDemo(code: LanguageTestMaster["code"], L: number, R: number, W: number, S: number): number {
  const minBand = Math.min(L, R, W, S);
  if (minBand <= 0) return 0;
  if (code === "IELTS") {
    if (L >= 8.5 && R >= 8 && W >= 7.5 && S >= 7.5) return 10;
    if (L >= 8 && R >= 7 && W >= 7 && S >= 7) return 9;
    if (L >= 7.5 && R >= 6.5 && W >= 6.5 && S >= 6.5) return 8;
    if (L >= 6 && R >= 6 && W >= 6 && S >= 6) return 7;
    return 6;
  }
  if (code === "CELPIP") return Math.min(10, Math.floor(minBand));
  if (code === "PTE") {
    if (minBand >= 79) return 9;
    if (minBand >= 65) return 8;
    if (minBand >= 58) return 7;
    return 6;
  }
  if (code === "TOEFL") {
    if (minBand >= 24) return 9;
    if (minBand >= 20) return 8;
    if (minBand >= 17) return 7;
    return 6;
  }
  return minBand >= 120 ? 8 : 6;
}

function buildPathwayStages(input: PrSimulationInput, master: MasterDataStore): PathwayStageDetail[] {
  const uni = master.universities.find((u) => u.id === input.universityId);
  const prog = master.programmes.find((p) => p.id === input.programmeId);
  const country = master.countries.find((c) => c.id === input.destinationCountryId);
  const isCa = input.destinationCountryId === "c-ca";

  return [
    {
      id: "st-1",
      order: 1,
      title: "Study Selection",
      description: `Selected ${prog?.name ?? "programme"} at ${uni?.name ?? "institution"} (${country?.name ?? "destination"}).`,
      requirements: ["Confirm study level alignment", "Verify DLI / institutional eligibility status"],
      documents: ["Academic transcripts", "Language scorecard", "Passport"],
      conditions: ["Illustrative alignment based on demo master data"],
      dependencies: ["Central Student Profile"],
      estimatedDuration: "1–2 months",
    },
    {
      id: "st-2",
      order: 2,
      title: "Admission",
      description: "University application, offer of admission, and study permit filing.",
      requirements: ["Meet programme entry minimums", "Provide Proof of Funds (POF)"],
      documents: ["Letter of Acceptance (LOA)", "SOP & LORs", "Funding / Loan Sanction Letter"],
      conditions: ["Offer remains subject to institutional admissions committee"],
      dependencies: ["Study Selection", "Education Loan / Funding Plan"],
      estimatedDuration: "2–4 months",
    },
    {
      id: "st-3",
      order: 3,
      title: "Graduation",
      description: `Complete ${input.durationMonths}-month academic programme maintaining full-time status.`,
      requirements: ["Maintain continuous full-time enrolment", "Obtain official completion transcript"],
      documents: ["Final degree / diploma", "Completion letter"],
      conditions: ["Programme duration affects illustrative post-study work duration"],
      dependencies: ["Admission"],
      estimatedDuration: `${input.durationMonths} months`,
    },
    {
      id: "st-4",
      order: 4,
      title: "Potential Work Permit",
      description: isCa
        ? "Explore Post-Graduation Work Permit (PGWP) eligibility under current IRCC rules."
        : `Review post-study work visa options for ${country?.name ?? "destination"}.`,
      requirements: ["Apply within statutory post-graduation window", "Valid language & institutional criteria"],
      documents: ["Completion letter", "Transcripts", "Valid passport"],
      conditions: ["Subject to government immigration policy at time of graduation"],
      dependencies: ["Graduation"],
      estimatedDuration: "2–4 months processing (illustrative)",
    },
    {
      id: "st-5",
      order: 5,
      title: "Eligible Work Experience",
      description: `Model ${input.projectedCanadianWorkYears} year(s) of skilled post-study work experience.`,
      requirements: ["Skilled TEER / qualifying occupation", "Full-time hours compliance"],
      documents: ["Employment reference letters", "Pay stubs & tax slips"],
      conditions: ["Only qualifying skilled experience counts toward demo CRS tiers"],
      dependencies: ["Potential Work Permit"],
      estimatedDuration: `${Math.max(12, Math.round(input.projectedCanadianWorkYears * 12))} months`,
    },
    {
      id: "st-6",
      order: 6,
      title: "Immigration Assessment",
      description: "Evaluate illustrative Express Entry / PNP score against updated rules.",
      requirements: ["Valid language test (<2 years old)", "ECA for foreign credentials if applicable"],
      documents: ["Language TRF", "ECA report", "Police clearance"],
      conditions: ["CRS draws and cut-offs fluctuate; score is illustrative only"],
      dependencies: ["Eligible Work Experience"],
      estimatedDuration: "1–3 months preparation",
    },
    {
      id: "st-7",
      order: 7,
      title: "Potential Application",
      description: "Submit permanent residence application upon receiving an Invitation to Apply (ITA).",
      requirements: ["Meet minimum entry criteria for selected stream", "Verify settlement funds / exemption"],
      documents: ["Medical exam", "Police certificates", "Employment & identity proofs"],
      conditions: ["Simulation does not guarantee an invitation or approval"],
      dependencies: ["Immigration Assessment"],
      estimatedDuration: "6+ months (illustrative)",
    },
  ];
}

/**
 * Versioned Immigration Rules Simulation Service.
 * Only Canada has an illustrative demo CRS model; other destinations return Calculation Unavailable.
 */
export function runPrSimulation(
  input: PrSimulationInput,
  profile: StudentProfile,
  master: MasterDataStore,
  existingId?: string,
): PrSimulationRecord {
  const nowIso = new Date().toISOString();
  const country = master.countries.find((c) => c.id === input.destinationCountryId);
  const rule = master.immigrationRules.find((r) => r.countryId === input.destinationCountryId);
  const prog = master.programmes.find((p) => p.id === input.programmeId);
  const province = master.provinces.find((pr) => pr.id === input.provinceId);
  const studyLevel = master.studyLevels.find((sl) => sl.id === input.studyLevelId);

  const stages = buildPathwayStages(input, master);

  if (!country?.prSimulationSupported || !rule?.supported) {
    return {
      id: existingId ?? `sim-${Date.now()}`,
      scenarioName: input.scenarioName.trim() || "Unsupported Pathway Scenario",
      input,
      supported: false,
      estimatedCrsScore: null,
      currentProfileScore: null,
      breakdown: [],
      missingInformation: [],
      potentialPathways: [country?.postStudyWorkSummary ?? "Consult an immigration expert for destination-specific rules."],
      workPermitEligibility: "Calculation Unavailable — automated simulation is configured for Canada only.",
      programmeConditions: ["Automated CRS scoring is not applicable to this destination."],
      recommendations: [
        "Switch destination to Canada to explore the illustrative Express Entry / PGWP simulation.",
        "Book an Immigration Counselling session for destination-specific post-study guidance.",
      ],
      counsellorNotes: [],
      flaggedMissingByCounsellor: [],
      stages,
      rulesVersion: rule?.version ?? "UNSUPPORTED-DEST",
      lastVerifiedDate: rule?.lastVerifiedDate ?? "2026-12-01",
      officialSourceUrl: rule?.officialSourceUrl ?? "https://www.canada.ca/",
      assumptions: [
        "CRS points simulation is restricted to supported Canadian demo rulesets.",
        "No fabricated scores are shown for unsupported countries.",
      ],
      status: "Calculation Unavailable",
      profileSnapshotAt: profile.updatedAt,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  }

  const missingInformation: string[] = [];
  const age = calculateAgeFromDob(input.dateOfBirth);
  if (age === null) missingInformation.push("Date of birth (needed for age points)");
  const clb = estimateClbDemo(
    input.languageTestCode,
    input.listening,
    input.reading,
    input.writing,
    input.speaking,
  );
  if (clb === 0) missingInformation.push("Complete 4-band language test scores");
  if (!input.occupation.trim()) missingInformation.push("Target occupation / NOC context");

  // Illustrative demo points (clearly labelled as demo ruleset)
  const agePts =
    age === null
      ? 0
      : age >= 20 && age <= 29
        ? 110
        : age >= 30 && age <= 34
          ? 90
          : age >= 35 && age <= 39
            ? 65
            : age >= 18 && age < 20
              ? 99
              : 40;

  const baseEduPts =
    studyLevel?.code === "PHD"
      ? 150
      : studyLevel?.code === "PG"
        ? 135
        : studyLevel?.code === "PGD"
          ? 120
          : 120;
  const canadianStudyBonus = input.durationMonths >= 24 ? 30 : input.durationMonths >= 8 ? 15 : 0;

  const langPts =
    clb >= 10 ? 136 : clb === 9 ? 124 : clb === 8 ? 104 : clb === 7 ? 76 : clb > 0 ? 48 : 0;

  const foreignWorkPts =
    input.foreignWorkYears >= 3 ? 50 : input.foreignWorkYears >= 1 ? 25 : 0;

  const canadianWorkPts =
    input.projectedCanadianWorkYears >= 2
      ? 64
      : input.projectedCanadianWorkYears >= 1
        ? 40
        : 0;

  const pnpPts = input.provincialNomination ? 600 : 0;
  const familyPts = input.canadianFamilyConnection ? 15 : 0;
  const spousePts =
    input.maritalStatus === "Married"
      ? Math.min(20, Math.round(input.spouseLanguageOverall * 2)) +
        (input.spouseCanadianWorkYears >= 1 ? 10 : 0)
      : 0;

  const breakdown: CrsBreakdownRow[] = [
    {
      factor: "Age Factor",
      points: agePts,
      maxPoints: 110,
      source: "Actual Profile",
      note: age === null ? "Missing DOB" : `Age ${age} at simulation date`,
    },
    {
      factor: "Projected Education & Canadian Study Bonus",
      points: baseEduPts + canadianStudyBonus,
      maxPoints: 180,
      source: "Projected Assumption",
      note: `${studyLevel?.name ?? "Study"} (${input.durationMonths} mo) +${canadianStudyBonus} bonus`,
    },
    {
      factor: "Language Proficiency (Demo CLB)",
      points: langPts,
      maxPoints: 136,
      source: "Actual Profile",
      note: clb === 0 ? "Missing language bands" : `Estimated CLB ${clb} (${input.languageTestCode})`,
    },
    {
      factor: "Foreign Work Experience & Transferability",
      points: foreignWorkPts,
      maxPoints: 50,
      source: "Actual Profile",
      note: `${input.foreignWorkYears} yrs non-overlapping work`,
    },
    {
      factor: "Projected Canadian Work Experience",
      points: canadianWorkPts,
      maxPoints: 80,
      source: "Projected Assumption",
      note: `Assuming ${input.projectedCanadianWorkYears} yr skilled Canadian work`,
    },
    {
      factor: "Provincial Nomination / Family / Spouse",
      points: pnpPts + familyPts + spousePts,
      maxPoints: 635,
      source: "Projected Assumption",
      note: input.provincialNomination
        ? "Includes +600 illustrative PNP nomination"
        : "No PNP nomination assumed",
    },
  ];

  // Current profile score excludes projected Canadian study & Canadian work & PNP
  const currentProfileScore =
    missingInformation.length >= 2
      ? null
      : agePts + (input.currentQualificationId === "q-m" ? 135 : 120) + langPts + foreignWorkPts + familyPts;

  const estimatedCrsScore =
    missingInformation.length >= 2
      ? null
      : breakdown.reduce((sum, row) => sum + row.points, 0);

  const potentialPathways = [
    "Canadian Experience Class (CEC) — Express Entry (Illustrative)",
    province?.pnpAvailable
      ? `${province.name} Provincial Nominee Program (PNP) Graduate / Skilled Stream (Demo)`
      : "Provincial Nominee Program (PNP) Exploration",
    "Federal Skilled Worker (FSW) — Express Entry (Illustrative)",
  ];

  const recommendations: string[] = [];
  if (clb > 0 && clb < 9) {
    recommendations.push("Improving language scores to CLB 9 equivalent significantly increases demo language & transferability points.");
  }
  if (!input.educationAssessmentDone) {
    recommendations.push("Plan an Educational Credential Assessment (ECA) if claiming foreign degree points.");
  }
  if (input.durationMonths < 16) {
    recommendations.push("Check whether a 16–24 month programme aligns better with your post-graduation work timeline.");
  }
  if (recommendations.length === 0) {
    recommendations.push("Review province-specific PNP graduate eligibility with an Immigration Counsellor.");
  }

  return {
    id: existingId ?? `sim-${Date.now()}`,
    scenarioName: input.scenarioName.trim() || "Canada Study-to-PR Scenario",
    input,
    supported: true,
    estimatedCrsScore,
    currentProfileScore,
    breakdown,
    missingInformation,
    potentialPathways,
    workPermitEligibility: prog?.pgwpEligibleDemo
      ? `Illustrative PGWP eligibility: ${rule.pgwpDurationNote}`
      : "Verify DLI and programme-level work permit eligibility before enrolment.",
    programmeConditions: [
      `Must maintain full-time enrolment at ${master.universities.find((u) => u.id === input.universityId)?.name ?? "DLI"}.`,
      rule.disclaimer,
    ],
    recommendations,
    counsellorNotes: [],
    flaggedMissingByCounsellor: [],
    stages,
    rulesVersion: rule.version,
    lastVerifiedDate: rule.lastVerifiedDate,
    officialSourceUrl: rule.officialSourceUrl,
    assumptions: [
      `Ruleset version: ${rule.version} (Last verified demo date: ${rule.lastVerifiedDate}).`,
      `Assumes ${input.projectedCanadianWorkYears} yr skilled full-time Canadian work after graduation.`,
      "Illustrative demonstration model only — official IRCC draws and eligibility rules may change.",
    ],
    status: estimatedCrsScore === null ? "Calculation Unavailable" : "Up to date",
    profileSnapshotAt: profile.updatedAt,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}
