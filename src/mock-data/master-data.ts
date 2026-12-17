import { ROLE_LABELS, ROLE_PERMISSIONS_MAP } from "@/constants/cip";
import type {
  AcademicEligibilityMaster,
  ActivityLogEntry,
  AppNotification,
  CityMaster,
  ConsultationAppointment,
  ConsultationSlotMaster,
  CounsellorMaster,
  CountryMaster,
  CrsRuleMaster,
  CurrencyMaster,
  DocumentRequirementMaster,
  ExchangeRateMaster,
  ImmigrationRuleMaster,
  IntakeMaster,
  LanguageScoreRuleMaster,
  LanguageTestMaster,
  LenderMaster,
  LivingExpenseMaster,
  LoanSchemeMaster,
  MasterDataStore,
  ProgrammeMaster,
  ProvinceMaster,
  QualificationMaster,
  ScholarshipMaster,
  ShortlistEntry,
  StudentProfile,
  StudyLevelMaster,
  SubjectCategoryMaster,
  TuitionFeeMaster,
  UniversityMaster,
  UserRole,
  UserRolePermissionMaster,
} from "@/types/cip";

function relativeDateIso(offsetDays: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

const UPDATED_AT = "2026-12-01";

export const COUNTRIES: CountryMaster[] = [
  {
    id: "c-ca",
    code: "CA",
    name: "Canada",
    region: "North America",
    defaultCurrencyCode: "CAD",
    prSimulationSupported: true,
    postStudyWorkSummary: "Demo model: Eligible public DLI graduates may explore Post-Graduation Work Permit pathways.",
    active: true,
    updatedAt: UPDATED_AT,
  },
  {
    id: "c-uk",
    code: "GB",
    name: "United Kingdom",
    region: "Europe",
    defaultCurrencyCode: "GBP",
    prSimulationSupported: false,
    postStudyWorkSummary: "Graduate Route overview available in Programme Details; CRS-style points simulation unavailable.",
    active: true,
    updatedAt: UPDATED_AT,
  },
  {
    id: "c-au",
    code: "AU",
    name: "Australia",
    region: "Oceania",
    defaultCurrencyCode: "AUD",
    prSimulationSupported: false,
    postStudyWorkSummary: "Temporary Graduate Visa overview shown; automated PR simulation not yet enabled for AU.",
    active: true,
    updatedAt: UPDATED_AT,
  },
  {
    id: "c-de",
    code: "DE",
    name: "Germany",
    region: "Europe",
    defaultCurrencyCode: "EUR",
    prSimulationSupported: false,
    postStudyWorkSummary: "Job-seeker residence permit guidance available; points simulation not applicable.",
    active: true,
    updatedAt: UPDATED_AT,
  },
  {
    id: "c-us",
    code: "US",
    name: "United States",
    region: "North America",
    defaultCurrencyCode: "USD",
    prSimulationSupported: false,
    postStudyWorkSummary: "OPT/STEM-OPT overview available; automated PR points simulation unavailable.",
    active: true,
    updatedAt: UPDATED_AT,
  },
];

export const PROVINCES: ProvinceMaster[] = [
  { id: "p-on", countryId: "c-ca", code: "ON", name: "Ontario", pnpAvailable: true, active: true, updatedAt: UPDATED_AT },
  { id: "p-bc", countryId: "c-ca", code: "BC", name: "British Columbia", pnpAvailable: true, active: true, updatedAt: UPDATED_AT },
  { id: "p-ab", countryId: "c-ca", code: "AB", name: "Alberta", pnpAvailable: true, active: true, updatedAt: UPDATED_AT },
  { id: "p-qc", countryId: "c-ca", code: "QC", name: "Quebec", pnpAvailable: true, active: true, updatedAt: UPDATED_AT },
  { id: "p-lon", countryId: "c-uk", code: "LON", name: "Greater London", pnpAvailable: false, active: true, updatedAt: UPDATED_AT },
  { id: "p-man", countryId: "c-uk", code: "MAN", name: "Greater Manchester", pnpAvailable: false, active: true, updatedAt: UPDATED_AT },
  { id: "p-vic", countryId: "c-au", code: "VIC", name: "Victoria", pnpAvailable: true, active: true, updatedAt: UPDATED_AT },
  { id: "p-nsw", countryId: "c-au", code: "NSW", name: "New South Wales", pnpAvailable: true, active: true, updatedAt: UPDATED_AT },
  { id: "p-by", countryId: "c-de", code: "BY", name: "Bavaria", pnpAvailable: false, active: true, updatedAt: UPDATED_AT },
  { id: "p-be", countryId: "c-de", code: "BE", name: "Berlin", pnpAvailable: false, active: true, updatedAt: UPDATED_AT },
  { id: "p-ma", countryId: "c-us", code: "MA", name: "Massachusetts", pnpAvailable: false, active: true, updatedAt: UPDATED_AT },
  { id: "p-ca-us", countryId: "c-us", code: "CA", name: "California", pnpAvailable: false, active: true, updatedAt: UPDATED_AT },
];

export const CITIES: CityMaster[] = [
  { id: "ct-tor", countryId: "c-ca", provinceId: "p-on", name: "Toronto", livingCostIndex: 1.15, active: true, updatedAt: UPDATED_AT },
  { id: "ct-wat", countryId: "c-ca", provinceId: "p-on", name: "Waterloo", livingCostIndex: 0.95, active: true, updatedAt: UPDATED_AT },
  { id: "ct-ott", countryId: "c-ca", provinceId: "p-on", name: "Ottawa", livingCostIndex: 0.98, active: true, updatedAt: UPDATED_AT },
  { id: "ct-van", countryId: "c-ca", provinceId: "p-bc", name: "Vancouver", livingCostIndex: 1.18, active: true, updatedAt: UPDATED_AT },
  { id: "ct-cal", countryId: "c-ca", provinceId: "p-ab", name: "Calgary", livingCostIndex: 0.92, active: true, updatedAt: UPDATED_AT },
  { id: "ct-mtl", countryId: "c-ca", provinceId: "p-qc", name: "Montreal", livingCostIndex: 0.9, active: true, updatedAt: UPDATED_AT },
  { id: "ct-lon", countryId: "c-uk", provinceId: "p-lon", name: "London", livingCostIndex: 1.25, active: true, updatedAt: UPDATED_AT },
  { id: "ct-man", countryId: "c-uk", provinceId: "p-man", name: "Manchester", livingCostIndex: 0.94, active: true, updatedAt: UPDATED_AT },
  { id: "ct-mel", countryId: "c-au", provinceId: "p-vic", name: "Melbourne", livingCostIndex: 1.08, active: true, updatedAt: UPDATED_AT },
  { id: "ct-syd", countryId: "c-au", provinceId: "p-nsw", name: "Sydney", livingCostIndex: 1.18, active: true, updatedAt: UPDATED_AT },
  { id: "ct-mun", countryId: "c-de", provinceId: "p-by", name: "Munich", livingCostIndex: 1.05, active: true, updatedAt: UPDATED_AT },
  { id: "ct-ber", countryId: "c-de", provinceId: "p-be", name: "Berlin", livingCostIndex: 0.95, active: true, updatedAt: UPDATED_AT },
  { id: "ct-bos", countryId: "c-us", provinceId: "p-ma", name: "Boston", livingCostIndex: 1.22, active: true, updatedAt: UPDATED_AT },
  { id: "ct-sf", countryId: "c-us", provinceId: "p-ca-us", name: "San Jose", livingCostIndex: 1.28, active: true, updatedAt: UPDATED_AT },
];

export const UNIVERSITIES: UniversityMaster[] = [
  { id: "u-1", name: "University of Maplewood", shortName: "UMaple", countryId: "c-ca", provinceId: "p-on", cityId: "ct-tor", rankingBand: "Top 30 Global (Demo)", publicInstitution: true, dliVerifiedDemo: true, website: "https://example.edu/maplewood", active: true, updatedAt: UPDATED_AT },
  { id: "u-2", name: "Grand River Institute of Technology", shortName: "GRIT", countryId: "c-ca", provinceId: "p-on", cityId: "ct-wat", rankingBand: "Top 150 Global (Demo)", publicInstitution: true, dliVerifiedDemo: true, website: "https://example.edu/grit", active: true, updatedAt: UPDATED_AT },
  { id: "u-3", name: "Capital Crest University", shortName: "CCU", countryId: "c-ca", provinceId: "p-on", cityId: "ct-ott", rankingBand: "Top 250 Global (Demo)", publicInstitution: true, dliVerifiedDemo: true, website: "https://example.edu/ccu", active: true, updatedAt: UPDATED_AT },
  { id: "u-4", name: "Pacific Coast University", shortName: "PCU", countryId: "c-ca", provinceId: "p-bc", cityId: "ct-van", rankingBand: "Top 50 Global (Demo)", publicInstitution: true, dliVerifiedDemo: true, website: "https://example.edu/pcu", active: true, updatedAt: UPDATED_AT },
  { id: "u-5", name: "Foothills Polytechnic College", shortName: "FPC", countryId: "c-ca", provinceId: "p-ab", cityId: "ct-cal", rankingBand: "National Applied (Demo)", publicInstitution: true, dliVerifiedDemo: true, website: "https://example.edu/fpc", active: true, updatedAt: UPDATED_AT },
  { id: "u-6", name: "St. Laurent University", shortName: "SLU", countryId: "c-ca", provinceId: "p-qc", cityId: "ct-mtl", rankingBand: "Top 60 Global (Demo)", publicInstitution: true, dliVerifiedDemo: true, website: "https://example.edu/slu", active: true, updatedAt: UPDATED_AT },
  { id: "u-7", name: "Seneca Ridge College", shortName: "SRC", countryId: "c-ca", provinceId: "p-on", cityId: "ct-tor", rankingBand: "Applied College (Demo)", publicInstitution: true, dliVerifiedDemo: true, website: "https://example.edu/src", active: true, updatedAt: UPDATED_AT },
  { id: "u-8", name: "Bow Valley Research University", shortName: "BVRU", countryId: "c-ca", provinceId: "p-ab", cityId: "ct-cal", rankingBand: "Top 200 Global (Demo)", publicInstitution: true, dliVerifiedDemo: true, website: "https://example.edu/bvru", active: true, updatedAt: UPDATED_AT },
  { id: "u-9", name: "Thames Valley Imperial University", shortName: "TVIU", countryId: "c-uk", provinceId: "p-lon", cityId: "ct-lon", rankingBand: "Top 20 Global (Demo)", publicInstitution: true, dliVerifiedDemo: false, website: "https://example.edu/tviu", active: true, updatedAt: UPDATED_AT },
  { id: "u-10", name: "Bloomsbury School of Economics", shortName: "BSE", countryId: "c-uk", provinceId: "p-lon", cityId: "ct-lon", rankingBand: "Top 45 Global (Demo)", publicInstitution: true, dliVerifiedDemo: false, website: "https://example.edu/bse", active: true, updatedAt: UPDATED_AT },
  { id: "u-11", name: "Northern Pennine University", shortName: "NPU", countryId: "c-uk", provinceId: "p-man", cityId: "ct-man", rankingBand: "Top 90 Global (Demo)", publicInstitution: true, dliVerifiedDemo: false, website: "https://example.edu/npu", active: true, updatedAt: UPDATED_AT },
  { id: "u-12", name: "Salford Digital Academy", shortName: "SDA", countryId: "c-uk", provinceId: "p-man", cityId: "ct-man", rankingBand: "Top 350 Global (Demo)", publicInstitution: true, dliVerifiedDemo: false, website: "https://example.edu/sda", active: true, updatedAt: UPDATED_AT },
  { id: "u-13", name: "Yarra Royal University", shortName: "YRU", countryId: "c-au", provinceId: "p-vic", cityId: "ct-mel", rankingBand: "Top 40 Global (Demo)", publicInstitution: true, dliVerifiedDemo: false, website: "https://example.edu/yru", active: true, updatedAt: UPDATED_AT },
  { id: "u-14", name: "Melbourne Applied Tech Institute", shortName: "MATI", countryId: "c-au", provinceId: "p-vic", cityId: "ct-mel", rankingBand: "Top 180 Global (Demo)", publicInstitution: true, dliVerifiedDemo: false, website: "https://example.edu/mati", active: true, updatedAt: UPDATED_AT },
  { id: "u-15", name: "Harbour Bridge University", shortName: "HBU", countryId: "c-au", provinceId: "p-nsw", cityId: "ct-syd", rankingBand: "Top 35 Global (Demo)", publicInstitution: true, dliVerifiedDemo: false, website: "https://example.edu/hbu", active: true, updatedAt: UPDATED_AT },
  { id: "u-16", name: "Isar Technical University", shortName: "ITU", countryId: "c-de", provinceId: "p-by", cityId: "ct-mun", rankingBand: "Top 55 Global (Demo)", publicInstitution: true, dliVerifiedDemo: false, website: "https://example.edu/itu", active: true, updatedAt: UPDATED_AT },
  { id: "u-17", name: "Spree Valley University", shortName: "SVU", countryId: "c-de", provinceId: "p-be", cityId: "ct-ber", rankingBand: "Top 140 Global (Demo)", publicInstitution: true, dliVerifiedDemo: false, website: "https://example.edu/svu", active: true, updatedAt: UPDATED_AT },
  { id: "u-18", name: "Charles River Tech University", shortName: "CRTU", countryId: "c-us", provinceId: "p-ma", cityId: "ct-bos", rankingBand: "Top 25 Global (Demo)", publicInstitution: false, dliVerifiedDemo: false, website: "https://example.edu/crtu", active: true, updatedAt: UPDATED_AT },
  { id: "u-19", name: "Bay Area Innovation University", shortName: "BAIU", countryId: "c-us", provinceId: "p-ca-us", cityId: "ct-sf", rankingBand: "Top 80 Global (Demo)", publicInstitution: false, dliVerifiedDemo: false, website: "https://example.edu/baiu", active: true, updatedAt: UPDATED_AT },
  { id: "u-20", name: "Commonwealth Harbour College", shortName: "CHC", countryId: "c-us", provinceId: "p-ma", cityId: "ct-bos", rankingBand: "Top 220 Global (Demo)", publicInstitution: true, dliVerifiedDemo: false, website: "https://example.edu/chc", active: true, updatedAt: UPDATED_AT },
];

export const STUDY_LEVELS: StudyLevelMaster[] = [
  { id: "sl-ug", name: "Bachelor's Degree", code: "UG", rankOrder: 1, active: true, updatedAt: UPDATED_AT },
  { id: "sl-pgd", name: "Postgraduate Diploma", code: "PGD", rankOrder: 2, active: true, updatedAt: UPDATED_AT },
  { id: "sl-pg", name: "Master's Degree", code: "PG", rankOrder: 3, active: true, updatedAt: UPDATED_AT },
  { id: "sl-phd", name: "Doctoral (PhD)", code: "PHD", rankOrder: 4, active: true, updatedAt: UPDATED_AT },
];

export const QUALIFICATIONS: QualificationMaster[] = [
  { id: "q-hs", name: "High School / Grade 12", levelCode: "HS", typicalYears: 12, active: true, updatedAt: UPDATED_AT },
  { id: "q-dip", name: "3-Year Polytechnic Diploma", levelCode: "DIP", typicalYears: 13, active: true, updatedAt: UPDATED_AT },
  { id: "q-b3", name: "3-Year Bachelor's Degree", levelCode: "B3", typicalYears: 15, active: true, updatedAt: UPDATED_AT },
  { id: "q-b4", name: "4-Year Bachelor's / Honours", levelCode: "B4", typicalYears: 16, active: true, updatedAt: UPDATED_AT },
  { id: "q-m", name: "Master's Degree", levelCode: "M", typicalYears: 18, active: true, updatedAt: UPDATED_AT },
];

export const SUBJECT_CATEGORIES: SubjectCategoryMaster[] = [
  { id: "sc-cs", name: "Computer Science & AI", code: "CSAI", active: true, updatedAt: UPDATED_AT },
  { id: "sc-ds", name: "Data Science & Analytics", code: "DATA", active: true, updatedAt: UPDATED_AT },
  { id: "sc-bus", name: "Business, MBA & Finance", code: "BUS", active: true, updatedAt: UPDATED_AT },
  { id: "sc-eng", name: "Engineering & Robotics", code: "ENG", active: true, updatedAt: UPDATED_AT },
  { id: "sc-bio", name: "Healthcare & Biotech", code: "BIO", active: true, updatedAt: UPDATED_AT },
  { id: "sc-des", name: "Product Design & UX", code: "DES", active: true, updatedAt: UPDATED_AT },
];

export const INTAKES: IntakeMaster[] = [
  { id: "in-w27", label: "Jan 2027 (Winter)", term: "Winter", year: 2027, startDate: "2027-01-11", applicationDeadline: relativeDateIso(21), active: true, updatedAt: UPDATED_AT },
  { id: "in-s27", label: "May 2027 (Spring)", term: "Spring", year: 2027, startDate: "2027-05-04", applicationDeadline: relativeDateIso(68), active: true, updatedAt: UPDATED_AT },
  { id: "in-f27", label: "Sep 2027 (Fall)", term: "Fall", year: 2027, startDate: "2027-09-07", applicationDeadline: relativeDateIso(145), active: true, updatedAt: UPDATED_AT },
  { id: "in-w28", label: "Jan 2028 (Winter)", term: "Winter", year: 2028, startDate: "2028-01-10", applicationDeadline: relativeDateIso(280), active: true, updatedAt: UPDATED_AT },
  { id: "in-old", label: "Sep 2026 (Closed)", term: "Fall", year: 2026, startDate: "2026-09-08", applicationDeadline: "2026-06-15", active: true, updatedAt: UPDATED_AT },
];

export const ELIGIBILITIES: AcademicEligibilityMaster[] = [
  { id: "el-ug-std", minPercentage: 70, minGpa4: 2.8, maxBacklogs: 4, maxStudyGapYears: 2, requiredQualificationIds: ["q-hs", "q-dip"], minWorkExperienceYears: 0, active: true, updatedAt: UPDATED_AT },
  { id: "el-pgd-std", minPercentage: 62, minGpa4: 2.5, maxBacklogs: 6, maxStudyGapYears: 5, requiredQualificationIds: ["q-b3", "q-b4", "q-m"], minWorkExperienceYears: 0, active: true, updatedAt: UPDATED_AT },
  { id: "el-pg-std", minPercentage: 72, minGpa4: 3.0, maxBacklogs: 3, maxStudyGapYears: 4, requiredQualificationIds: ["q-b4", "q-b3", "q-m"], minWorkExperienceYears: 0, active: true, updatedAt: UPDATED_AT },
  { id: "el-pg-comp", minPercentage: 80, minGpa4: 3.4, maxBacklogs: 1, maxStudyGapYears: 3, requiredQualificationIds: ["q-b4", "q-m"], minWorkExperienceYears: 0, active: true, updatedAt: UPDATED_AT },
  { id: "el-mba", minPercentage: 70, minGpa4: 3.0, maxBacklogs: 2, maxStudyGapYears: 6, requiredQualificationIds: ["q-b4", "q-b3", "q-m"], minWorkExperienceYears: 2, active: true, updatedAt: UPDATED_AT },
  { id: "el-phd", minPercentage: 78, minGpa4: 3.4, maxBacklogs: 0, maxStudyGapYears: 5, requiredQualificationIds: ["q-m"], minWorkExperienceYears: 0, active: true, updatedAt: UPDATED_AT },
];

export const LANGUAGE_TESTS: LanguageTestMaster[] = [
  { id: "lt-ielts", name: "IELTS Academic", code: "IELTS", minScore: 0, maxScore: 9, step: 0.5, subScoreMax: 9, subScores: ["listening", "reading", "writing", "speaking"], active: true, updatedAt: UPDATED_AT },
  { id: "lt-toefl", name: "TOEFL iBT", code: "TOEFL", minScore: 0, maxScore: 120, step: 1, subScoreMax: 30, subScores: ["listening", "reading", "writing", "speaking"], active: true, updatedAt: UPDATED_AT },
  { id: "lt-pte", name: "PTE Academic", code: "PTE", minScore: 10, maxScore: 90, step: 1, subScoreMax: 90, subScores: ["listening", "reading", "writing", "speaking"], active: true, updatedAt: UPDATED_AT },
  { id: "lt-duo", name: "Duolingo English Test", code: "DUOLINGO", minScore: 10, maxScore: 160, step: 5, subScoreMax: 160, subScores: [], active: true, updatedAt: UPDATED_AT },
  { id: "lt-celpip", name: "CELPIP General", code: "CELPIP", minScore: 1, maxScore: 12, step: 1, subScoreMax: 12, subScores: ["listening", "reading", "writing", "speaking"], active: true, updatedAt: UPDATED_AT },
];

export const LANGUAGE_RULES: LanguageScoreRuleMaster[] = [
  { id: "lr-ielts-60", testId: "lt-ielts", minOverall: 6.0, minListening: 5.5, minReading: 5.5, minWriting: 5.5, minSpeaking: 5.5, clbEquivalentDemo: 7, active: true, updatedAt: UPDATED_AT },
  { id: "lr-ielts-65", testId: "lt-ielts", minOverall: 6.5, minListening: 6.0, minReading: 6.0, minWriting: 6.0, minSpeaking: 6.0, clbEquivalentDemo: 8, active: true, updatedAt: UPDATED_AT },
  { id: "lr-ielts-70", testId: "lt-ielts", minOverall: 7.0, minListening: 6.5, minReading: 6.5, minWriting: 6.5, minSpeaking: 6.5, clbEquivalentDemo: 9, active: true, updatedAt: UPDATED_AT },
];

export const TUITION_FEES: TuitionFeeMaster[] = [
  { id: "tf-ca-col", annualAmount: 19500, currencyCode: "CAD", applicationFee: 110, active: true, updatedAt: UPDATED_AT },
  { id: "tf-ca-pg", annualAmount: 31500, currencyCode: "CAD", applicationFee: 135, active: true, updatedAt: UPDATED_AT },
  { id: "tf-ca-top", annualAmount: 43800, currencyCode: "CAD", applicationFee: 150, active: true, updatedAt: UPDATED_AT },
  { id: "tf-uk-pg", annualAmount: 24500, currencyCode: "GBP", applicationFee: 85, active: true, updatedAt: UPDATED_AT },
  { id: "tf-uk-top", annualAmount: 34200, currencyCode: "GBP", applicationFee: 100, active: true, updatedAt: UPDATED_AT },
  { id: "tf-au-pg", annualAmount: 39800, currencyCode: "AUD", applicationFee: 120, active: true, updatedAt: UPDATED_AT },
  { id: "tf-de-pub", annualAmount: 3200, currencyCode: "EUR", applicationFee: 75, active: true, updatedAt: UPDATED_AT },
  { id: "tf-us-pg", annualAmount: 46500, currencyCode: "USD", applicationFee: 100, active: true, updatedAt: UPDATED_AT },
];

export const LIVING_EXPENSES: LivingExpenseMaster[] = [
  { id: "le-tor", cityId: "ct-tor", annualLivingAmount: 21600, annualAccommodation: 13200, annualFood: 4200, annualTransport: 1800, annualInsurance: 950, currencyCode: "CAD", active: true, updatedAt: UPDATED_AT },
  { id: "le-wat", cityId: "ct-wat", annualLivingAmount: 17400, annualAccommodation: 10200, annualFood: 3800, annualTransport: 1400, annualInsurance: 950, currencyCode: "CAD", active: true, updatedAt: UPDATED_AT },
  { id: "le-van", cityId: "ct-van", annualLivingAmount: 22200, annualAccommodation: 13800, annualFood: 4300, annualTransport: 1800, annualInsurance: 950, currencyCode: "CAD", active: true, updatedAt: UPDATED_AT },
  { id: "le-cal", cityId: "ct-cal", annualLivingAmount: 16800, annualAccommodation: 9600, annualFood: 3800, annualTransport: 1500, annualInsurance: 950, currencyCode: "CAD", active: true, updatedAt: UPDATED_AT },
  { id: "le-lon", cityId: "ct-lon", annualLivingAmount: 18600, annualAccommodation: 11800, annualFood: 3600, annualTransport: 1900, annualInsurance: 776, currencyCode: "GBP", active: true, updatedAt: UPDATED_AT },
  { id: "le-man", cityId: "ct-man", annualLivingAmount: 13800, annualAccommodation: 8200, annualFood: 3100, annualTransport: 1300, annualInsurance: 776, currencyCode: "GBP", active: true, updatedAt: UPDATED_AT },
  { id: "le-mel", cityId: "ct-mel", annualLivingAmount: 24500, annualAccommodation: 14800, annualFood: 5200, annualTransport: 2200, annualInsurance: 850, currencyCode: "AUD", active: true, updatedAt: UPDATED_AT },
  { id: "le-mun", cityId: "ct-mun", annualLivingAmount: 14200, annualAccommodation: 8400, annualFood: 3200, annualTransport: 900, annualInsurance: 1320, currencyCode: "EUR", active: true, updatedAt: UPDATED_AT },
  { id: "le-bos", cityId: "ct-bos", annualLivingAmount: 22800, annualAccommodation: 14400, annualFood: 4400, annualTransport: 1600, annualInsurance: 2400, currencyCode: "USD", active: true, updatedAt: UPDATED_AT },
];

export const SCHOLARSHIPS: ScholarshipMaster[] = [
  { id: "sch-ca-1", name: "Maple Merit Entrance Award (Demo)", countryId: "c-ca", maxAmount: 5000, currencyCode: "CAD", type: "Merit", minPercentageRequired: 78, active: true, updatedAt: UPDATED_AT },
  { id: "sch-ca-2", name: "STEM Graduate Fellowship (Demo)", countryId: "c-ca", maxAmount: 8500, currencyCode: "CAD", type: "Merit", minPercentageRequired: 84, active: true, updatedAt: UPDATED_AT },
  { id: "sch-uk-1", name: "Commonwealth Scholar Bursary (Demo)", countryId: "c-uk", maxAmount: 4000, currencyCode: "GBP", type: "Entrance", minPercentageRequired: 75, active: true, updatedAt: UPDATED_AT },
  { id: "sch-au-1", name: "Southern Cross International Grant (Demo)", countryId: "c-au", maxAmount: 7500, currencyCode: "AUD", type: "Partner", minPercentageRequired: 74, active: true, updatedAt: UPDATED_AT },
  { id: "sch-de-1", name: "Bavaria Engineering Stipend (Demo)", countryId: "c-de", maxAmount: 2400, currencyCode: "EUR", type: "Need-based", minPercentageRequired: 72, active: true, updatedAt: UPDATED_AT },
  { id: "sch-us-1", name: "Dean's Global Innovation Award (Demo)", countryId: "c-us", maxAmount: 10000, currencyCode: "USD", type: "Merit", minPercentageRequired: 82, active: true, updatedAt: UPDATED_AT },
];

export const DOCUMENT_REQUIREMENTS: DocumentRequirementMaster[] = [
  { id: "doc-tr", name: "Official Academic Transcripts", category: "Academic", mandatory: true, description: "Semester-wise marksheets and consolidated degree certificate.", active: true, updatedAt: UPDATED_AT },
  { id: "doc-lang", name: "Valid Language Test Scorecard", category: "Language", mandatory: true, description: "Official TRF / score report within validity window.", active: true, updatedAt: UPDATED_AT },
  { id: "doc-sop", name: "Statement of Purpose (SOP)", category: "Academic", mandatory: true, description: "Structured academic and career intent essay.", active: true, updatedAt: UPDATED_AT },
  { id: "doc-lor", name: "Letters of Recommendation (2)", category: "Academic", mandatory: true, description: "Academic or employer references on official letterhead.", active: true, updatedAt: UPDATED_AT },
  { id: "doc-pass", name: "Valid Passport Copy", category: "Identity", mandatory: true, description: "Biographical pages valid beyond intended study duration.", active: true, updatedAt: UPDATED_AT },
  { id: "doc-pof", name: "Proof of Funds / Bank Balance", category: "Financial", mandatory: true, description: "Liquid savings, GIC, or loan sanction letter.", active: true, updatedAt: UPDATED_AT },
  { id: "doc-inc", name: "Co-applicant Income & Tax Returns", category: "Financial", mandatory: true, description: "Last 2–3 years ITR and salary/business proof.", active: true, updatedAt: UPDATED_AT },
  { id: "doc-col", name: "Collateral Valuation & Title Deeds", category: "Financial", mandatory: false, description: "Required only for secured education loan schemes.", active: true, updatedAt: UPDATED_AT },
  { id: "doc-eca", name: "Educational Credential Assessment (ECA)", category: "Immigration", mandatory: false, description: "Required for foreign degree claims in Express Entry demo.", active: true, updatedAt: UPDATED_AT },
];

const PROG_TEMPLATES: {
  title: string;
  studyLevelId: string;
  subjectCategoryId: string;
  durationMonths: number;
  eligibilityId: string;
  languageRuleId: string;
}[] = [
  { title: "MSc Computer Science & Applied AI", studyLevelId: "sl-pg", subjectCategoryId: "sc-cs", durationMonths: 24, eligibilityId: "el-pg-comp", languageRuleId: "lr-ielts-65" },
  { title: "Master of Data Science & Analytics", studyLevelId: "sl-pg", subjectCategoryId: "sc-ds", durationMonths: 16, eligibilityId: "el-pg-std", languageRuleId: "lr-ielts-65" },
  { title: "Postgraduate Diploma in Cloud & Data Engineering", studyLevelId: "sl-pgd", subjectCategoryId: "sc-cs", durationMonths: 16, eligibilityId: "el-pgd-std", languageRuleId: "lr-ielts-60" },
  { title: "MBA Global Business & FinTech", studyLevelId: "sl-pg", subjectCategoryId: "sc-bus", durationMonths: 24, eligibilityId: "el-mba", languageRuleId: "lr-ielts-70" },
  { title: "MEng Robotics & Autonomous Systems", studyLevelId: "sl-pg", subjectCategoryId: "sc-eng", durationMonths: 24, eligibilityId: "el-pg-std", languageRuleId: "lr-ielts-65" },
  { title: "BSc Honours Software Engineering", studyLevelId: "sl-ug", subjectCategoryId: "sc-cs", durationMonths: 48, eligibilityId: "el-ug-std", languageRuleId: "lr-ielts-60" },
  { title: "MSc Health Informatics & Biotech", studyLevelId: "sl-pg", subjectCategoryId: "sc-bio", durationMonths: 24, eligibilityId: "el-pg-std", languageRuleId: "lr-ielts-65" },
  { title: "Master of Product Design & UX Strategy", studyLevelId: "sl-pg", subjectCategoryId: "sc-des", durationMonths: 16, eligibilityId: "el-pg-std", languageRuleId: "lr-ielts-65" },
  { title: "Postgraduate Diploma in Global Supply Chain", studyLevelId: "sl-pgd", subjectCategoryId: "sc-bus", durationMonths: 12, eligibilityId: "el-pgd-std", languageRuleId: "lr-ielts-60" },
  { title: "PhD Computational Intelligence", studyLevelId: "sl-phd", subjectCategoryId: "sc-cs", durationMonths: 48, eligibilityId: "el-phd", languageRuleId: "lr-ielts-70" },
];

function build60Programmes(): ProgrammeMaster[] {
  const result: ProgrammeMaster[] = [];
  for (let idx = 0; idx < 60; idx++) {
    const uni = UNIVERSITIES[idx % UNIVERSITIES.length];
    const tpl = PROG_TEMPLATES[Math.floor(idx / 6) % PROG_TEMPLATES.length];
    const variantSuffix = idx >= 20 ? (idx % 2 === 0 ? " (Co-op Track)" : " (Thesis / Applied)") : "";
    const isCanada = uni.countryId === "c-ca";
    const tuitionFeeId =
      uni.countryId === "c-ca"
        ? tpl.studyLevelId === "sl-pgd"
          ? "tf-ca-col"
          : idx % 3 === 0
            ? "tf-ca-top"
            : "tf-ca-pg"
        : uni.countryId === "c-uk"
          ? idx % 2 === 0
            ? "tf-uk-top"
            : "tf-uk-pg"
          : uni.countryId === "c-au"
            ? "tf-au-pg"
            : uni.countryId === "c-de"
              ? "tf-de-pub"
              : "tf-us-pg";

    const livingExpenseId =
      LIVING_EXPENSES.find((l) => l.cityId === uni.cityId)?.id ??
      (uni.countryId === "c-ca"
        ? "le-tor"
        : uni.countryId === "c-uk"
          ? "le-lon"
          : uni.countryId === "c-au"
            ? "le-mel"
            : uni.countryId === "c-de"
              ? "le-mun"
              : "le-bos");

    const scholarshipIds = SCHOLARSHIPS.filter((s) => s.countryId === uni.countryId).map((s) => s.id);

    result.push({
      id: `prog-${idx + 1}`,
      universityId: uni.id,
      countryId: uni.countryId,
      provinceId: uni.provinceId,
      cityId: uni.cityId,
      studyLevelId: tpl.studyLevelId,
      subjectCategoryId: tpl.subjectCategoryId,
      name: `${tpl.title}${variantSuffix}`,
      durationMonths: tpl.durationMonths,
      intakeIds: idx % 3 === 0 ? ["in-w27", "in-f27"] : idx % 3 === 1 ? ["in-s27", "in-f27"] : ["in-f27", "in-w28"],
      eligibilityId: tpl.eligibilityId,
      languageRuleId: tpl.languageRuleId,
      tuitionFeeId,
      livingExpenseId,
      scholarshipIds,
      pgwpEligibleDemo: isCanada && uni.dliVerifiedDemo,
      overview: `Illustrative curriculum combining foundational theory, applied labs, and industry capstone collaboration at ${uni.name}. Demo data only.`,
      curriculumHighlights: [
        "Core quantitative & domain foundations",
        "Applied industry capstone / co-op seminar",
        "Ethics, governance, and professional communication",
        "Research methods & portfolio evaluation",
      ],
      careerOutcomes: [
        "Systems & Applied Analyst",
        "Technical Product Specialist",
        "Senior Domain Associate",
      ],
      immigrationNotes: isCanada
        ? "Eligible for illustrative Canadian Study-to-PR simulation (subject to current IRCC rules and DLI verification)."
        : "Post-study work guidance summarised for reference; automated PR CRS simulation is currently configured for Canada only.",
      requiredDocumentIds: ["doc-tr", "doc-lang", "doc-sop", "doc-lor", "doc-pass", "doc-pof"],
      admissionEstimateModelAvailable: false,
      active: true,
      updatedAt: UPDATED_AT,
    });
  }
  return result;
}

export const PROGRAMMES: ProgrammeMaster[] = build60Programmes();

export const IMMIGRATION_RULES: ImmigrationRuleMaster[] = [
  {
    id: "ir-ca-2026",
    countryId: "c-ca",
    version: "CA-DEMO-2026.12",
    lastVerifiedDate: "2026-12-01",
    officialSourceUrl: "https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry.html",
    officialSourceLabel: "IRCC Express Entry Reference (Demo Ruleset)",
    pgwpDurationNote: "Illustrative: 8–23 month programs often align with shorter permits; >=24 month eligible programs may support up to 3-year work permits.",
    disclaimer: "Illustrative demo calculation only. Official immigration rules, CRS cut-offs, and PGWP eligibility change frequently and do not guarantee approval.",
    supported: true,
    active: true,
    updatedAt: UPDATED_AT,
  },
  {
    id: "ir-uk-2026",
    countryId: "c-uk",
    version: "UK-REF-2026.12",
    lastVerifiedDate: "2026-12-01",
    officialSourceUrl: "https://www.gov.uk/graduate-visa",
    officialSourceLabel: "UKVI Graduate Route Reference",
    pgwpDurationNote: "Points-based CRS simulation is not applicable to the UK; consult an immigration counsellor.",
    disclaimer: "Automated PR simulation is currently unavailable for the United Kingdom.",
    supported: false,
    active: true,
    updatedAt: UPDATED_AT,
  },
];

export const CRS_RULES: CrsRuleMaster[] = [
  { id: "crs-age", ruleVersion: "CA-DEMO-2026.12", category: "Age", label: "Age Factor (Demo)", maxPoints: 110, notes: "Peak points in 20–29 age band in demo Express Entry model.", active: true, updatedAt: UPDATED_AT },
  { id: "crs-edu", ruleVersion: "CA-DEMO-2026.12", category: "Education", label: "Level of Education + Canadian Credential Bonus", maxPoints: 180, notes: "Includes up to 30 demo bonus points for 2+ year Canadian study.", active: true, updatedAt: UPDATED_AT },
  { id: "crs-lang", ruleVersion: "CA-DEMO-2026.12", category: "Language", label: "First Official Language (CLB Demo)", maxPoints: 136, notes: "Derived from listening, reading, writing, and speaking bands.", active: true, updatedAt: UPDATED_AT },
  { id: "crs-cwork", ruleVersion: "CA-DEMO-2026.12", category: "CanadianWork", label: "Projected Canadian Work Experience", maxPoints: 80, notes: "Skill-transferability + core Canadian work years assumption.", active: true, updatedAt: UPDATED_AT },
  { id: "crs-fwork", ruleVersion: "CA-DEMO-2026.12", category: "ForeignWork", label: "Foreign Work + Skill Transferability", maxPoints: 50, notes: "Calculated from non-overlapping work experience.", active: true, updatedAt: UPDATED_AT },
  { id: "crs-pnp", ruleVersion: "CA-DEMO-2026.12", category: "ProvincialNomination", label: "Provincial Nomination / Family Bonus (Demo)", maxPoints: 600, notes: "Illustrative 600-point PNP assumption when selected.", active: true, updatedAt: UPDATED_AT },
];

export const LENDERS: LenderMaster[] = [
  { id: "lnd-1", name: "Meridian EduBank (Demo)", countryCode: "IN", lenderType: "Bank", demoNotice: "Fictional demonstration lender", active: true, updatedAt: UPDATED_AT },
  { id: "lnd-2", name: "Apex Global CrediFin (Demo)", countryCode: "IN", lenderType: "NBFC", demoNotice: "Fictional demonstration lender", active: true, updatedAt: UPDATED_AT },
  { id: "lnd-3", name: "NorthStar Student Finance (Demo)", countryCode: "CA", lenderType: "International", demoNotice: "Fictional demonstration lender", active: true, updatedAt: UPDATED_AT },
  { id: "lnd-4", name: "Horizon Public Bank (Demo)", countryCode: "IN", lenderType: "Bank", demoNotice: "Fictional demonstration lender", active: true, updatedAt: UPDATED_AT },
  { id: "lnd-5", name: "Commonwealth Bridge Lending (Demo)", countryCode: "GB", lenderType: "International", demoNotice: "Fictional demonstration lender", active: true, updatedAt: UPDATED_AT },
];

export const LOAN_SCHEMES: LoanSchemeMaster[] = [
  { id: "ls-1", lenderId: "lnd-1", name: "Global Scholar Secured (Demo)", supportedDestinationCountryIds: ["c-ca", "c-uk", "c-au", "c-de", "c-us"], sourceCountryCodes: ["IN"], interestRatePercent: 9.25, maxLoanAmount: 150000, currencyCode: "CAD", processingFeePercent: 0.75, maxTenureMonths: 144, moratoriumMonths: 24, collateralRequired: true, coApplicantRequired: true, requiredDocumentIds: ["doc-pass", "doc-pof", "doc-inc", "doc-col"], active: true, updatedAt: UPDATED_AT },
  { id: "ls-2", lenderId: "lnd-1", name: "Premier Unsecured STEM (Demo)", supportedDestinationCountryIds: ["c-ca", "c-us", "c-uk"], sourceCountryCodes: ["IN"], interestRatePercent: 10.65, maxLoanAmount: 75000, currencyCode: "CAD", processingFeePercent: 1.0, maxTenureMonths: 120, moratoriumMonths: 24, collateralRequired: false, coApplicantRequired: true, requiredDocumentIds: ["doc-pass", "doc-pof", "doc-inc"], active: true, updatedAt: UPDATED_AT },
  { id: "ls-3", lenderId: "lnd-2", name: "FastTrack Non-Collateral Plus (Demo)", supportedDestinationCountryIds: ["c-ca", "c-uk", "c-au", "c-us"], sourceCountryCodes: ["IN"], interestRatePercent: 11.4, maxLoanAmount: 90000, currencyCode: "CAD", processingFeePercent: 1.5, maxTenureMonths: 120, moratoriumMonths: 24, collateralRequired: false, coApplicantRequired: true, requiredDocumentIds: ["doc-pass", "doc-inc"], active: true, updatedAt: UPDATED_AT },
  { id: "ls-4", lenderId: "lnd-2", name: "Secured Property Advantage (Demo)", supportedDestinationCountryIds: ["c-ca", "c-uk", "c-au", "c-de", "c-us"], sourceCountryCodes: ["IN"], interestRatePercent: 9.8, maxLoanAmount: 180000, currencyCode: "CAD", processingFeePercent: 1.0, maxTenureMonths: 144, moratoriumMonths: 30, collateralRequired: true, coApplicantRequired: true, requiredDocumentIds: ["doc-pass", "doc-inc", "doc-col"], active: true, updatedAt: UPDATED_AT },
  { id: "ls-5", lenderId: "lnd-3", name: "No-Cosigner International Masters (Demo)", supportedDestinationCountryIds: ["c-ca", "c-us"], sourceCountryCodes: ["IN", "NG", "PK", "PH"], interestRatePercent: 11.9, maxLoanAmount: 100000, currencyCode: "USD", processingFeePercent: 2.0, maxTenureMonths: 120, moratoriumMonths: 24, collateralRequired: false, coApplicantRequired: false, requiredDocumentIds: ["doc-pass", "doc-tr", "doc-lang"], active: true, updatedAt: UPDATED_AT },
  { id: "ls-6", lenderId: "lnd-3", name: "NorthStar Co-signed Maple Loan (Demo)", supportedDestinationCountryIds: ["c-ca"], sourceCountryCodes: ["IN", "CA"], interestRatePercent: 8.6, maxLoanAmount: 120000, currencyCode: "CAD", processingFeePercent: 1.0, maxTenureMonths: 120, moratoriumMonths: 18, collateralRequired: false, coApplicantRequired: true, requiredDocumentIds: ["doc-pass", "doc-inc"], active: true, updatedAt: UPDATED_AT },
  { id: "ls-7", lenderId: "lnd-4", name: "Horizon Sovereign Education Loan (Demo)", supportedDestinationCountryIds: ["c-ca", "c-uk", "c-au", "c-de", "c-us"], sourceCountryCodes: ["IN"], interestRatePercent: 8.95, maxLoanAmount: 140000, currencyCode: "CAD", processingFeePercent: 0.5, maxTenureMonths: 180, moratoriumMonths: 30, collateralRequired: true, coApplicantRequired: true, requiredDocumentIds: ["doc-pass", "doc-inc", "doc-col"], active: true, updatedAt: UPDATED_AT },
  { id: "ls-8", lenderId: "lnd-4", name: "Horizon Merit Express (Demo)", supportedDestinationCountryIds: ["c-ca", "c-de", "c-uk"], sourceCountryCodes: ["IN"], interestRatePercent: 9.6, maxLoanAmount: 55000, currencyCode: "CAD", processingFeePercent: 0.5, maxTenureMonths: 108, moratoriumMonths: 18, collateralRequired: false, coApplicantRequired: true, requiredDocumentIds: ["doc-pass", "doc-inc"], active: true, updatedAt: UPDATED_AT },
  { id: "ls-9", lenderId: "lnd-5", name: "Bridge UK & Europe Postgraduate (Demo)", supportedDestinationCountryIds: ["c-uk", "c-de"], sourceCountryCodes: ["IN", "GB"], interestRatePercent: 9.4, maxLoanAmount: 85000, currencyCode: "GBP", processingFeePercent: 1.25, maxTenureMonths: 120, moratoriumMonths: 18, collateralRequired: false, coApplicantRequired: false, requiredDocumentIds: ["doc-pass", "doc-tr"], active: true, updatedAt: UPDATED_AT },
  { id: "ls-10", lenderId: "lnd-5", name: "Bridge Zero-Interest Partner Pilot (Demo)", supportedDestinationCountryIds: ["c-de", "c-ca"], sourceCountryCodes: ["IN", "DE"], interestRatePercent: 0, maxLoanAmount: 25000, currencyCode: "EUR", processingFeePercent: 1.5, maxTenureMonths: 60, moratoriumMonths: 12, collateralRequired: false, coApplicantRequired: true, requiredDocumentIds: ["doc-pass", "doc-inc"], active: true, updatedAt: UPDATED_AT },
];

export const CURRENCIES: CurrencyMaster[] = [
  { id: "cur-cad", code: "CAD", symbol: "CA$", name: "Canadian Dollar", decimals: 0, active: true, updatedAt: UPDATED_AT },
  { id: "cur-usd", code: "USD", symbol: "$", name: "US Dollar", decimals: 0, active: true, updatedAt: UPDATED_AT },
  { id: "cur-gbp", code: "GBP", symbol: "£", name: "British Pound", decimals: 0, active: true, updatedAt: UPDATED_AT },
  { id: "cur-aud", code: "AUD", symbol: "A$", name: "Australian Dollar", decimals: 0, active: true, updatedAt: UPDATED_AT },
  { id: "cur-eur", code: "EUR", symbol: "€", name: "Euro", decimals: 0, active: true, updatedAt: UPDATED_AT },
  { id: "cur-inr", code: "INR", symbol: "₹", name: "Indian Rupee", decimals: 0, active: true, updatedAt: UPDATED_AT },
];

export const EXCHANGE_RATES: ExchangeRateMaster[] = [
  { id: "fx-1", fromCurrency: "CAD", toCurrency: "USD", rate: 0.72, asOfDate: UPDATED_AT, active: true, updatedAt: UPDATED_AT },
  { id: "fx-2", fromCurrency: "GBP", toCurrency: "USD", rate: 1.27, asOfDate: UPDATED_AT, active: true, updatedAt: UPDATED_AT },
  { id: "fx-3", fromCurrency: "AUD", toCurrency: "USD", rate: 0.65, asOfDate: UPDATED_AT, active: true, updatedAt: UPDATED_AT },
  { id: "fx-4", fromCurrency: "EUR", toCurrency: "USD", rate: 1.08, asOfDate: UPDATED_AT, active: true, updatedAt: UPDATED_AT },
  { id: "fx-5", fromCurrency: "INR", toCurrency: "USD", rate: 0.0118, asOfDate: UPDATED_AT, active: true, updatedAt: UPDATED_AT },
];

export const COUNSELLORS: CounsellorMaster[] = [
  { id: "co-1", name: "Ananya Deshmukh", email: "ananya.d@cipexperts.demo", category: "Programme Counselling", languages: ["English", "Hindi", "Marathi"], timezone: "Asia/Kolkata (GMT+5:30)", ratingLabel: "Senior Education Advisor", bio: "10+ years placing STEM and business applicants across Canada and UK universities.", active: true, updatedAt: UPDATED_AT },
  { id: "co-2", name: "Marcus Chen", email: "marcus.c@cipexperts.demo", category: "Programme Counselling", languages: ["English", "Mandarin"], timezone: "America/Toronto (GMT-5:00)", ratingLabel: "University Admissions Specialist", bio: "Focuses on co-op engineering and graduate admissions.", active: true, updatedAt: UPDATED_AT },
  { id: "co-3", name: "Priya Ramanathan (RCIC Demo)", email: "priya.r@cipexperts.demo", category: "Immigration Counselling", languages: ["English", "Tamil", "Hindi"], timezone: "America/Toronto (GMT-5:00)", ratingLabel: "Study-to-PR Pathway Advisor", bio: "Advises on post-graduation work permit considerations and Express Entry planning.", active: true, updatedAt: UPDATED_AT },
  { id: "co-4", name: "Daniel Okafor", email: "daniel.o@cipexperts.demo", category: "Immigration Counselling", languages: ["English", "French"], timezone: "America/Toronto (GMT-5:00)", ratingLabel: "PNP & Bilingual Strategy Advisor", bio: "Guides applicants on provincial nominee pathways and bilingual CRS factors.", active: true, updatedAt: UPDATED_AT },
  { id: "co-5", name: "Rohan Kulkarni", email: "rohan.k@cipexperts.demo", category: "Education Loan Counselling", languages: ["English", "Hindi"], timezone: "Asia/Kolkata (GMT+5:30)", ratingLabel: "Education Finance Strategist", bio: "Specialises in secured/unsecured loan structuring and GIC proof-of-funds planning.", active: true, updatedAt: UPDATED_AT },
  { id: "co-6", name: "Elena Novak", email: "elena.n@cipexperts.demo", category: "Education Loan Counselling", languages: ["English", "German"], timezone: "Europe/London (GMT+0:00)", ratingLabel: "International Funding Advisor", bio: "Helps structure multi-currency funding plans and lender comparisons.", active: true, updatedAt: UPDATED_AT },
];

export const CONSULTATION_SLOTS: ConsultationSlotMaster[] = [
  { id: "slot-1", counsellorId: "co-1", date: relativeDateIso(1), startTime: "11:00", endTime: "11:45", timezone: "Asia/Kolkata (GMT+5:30)", booked: true, active: true, updatedAt: UPDATED_AT },
  { id: "slot-2", counsellorId: "co-1", date: relativeDateIso(2), startTime: "15:00", endTime: "15:45", timezone: "Asia/Kolkata (GMT+5:30)", booked: false, active: true, updatedAt: UPDATED_AT },
  { id: "slot-3", counsellorId: "co-2", date: relativeDateIso(3), startTime: "18:30", endTime: "19:15", timezone: "America/Toronto (GMT-5:00)", booked: false, active: true, updatedAt: UPDATED_AT },
  { id: "slot-4", counsellorId: "co-3", date: relativeDateIso(2), startTime: "19:00", endTime: "19:45", timezone: "America/Toronto (GMT-5:00)", booked: true, active: true, updatedAt: UPDATED_AT },
  { id: "slot-5", counsellorId: "co-3", date: relativeDateIso(4), startTime: "18:00", endTime: "18:45", timezone: "America/Toronto (GMT-5:00)", booked: false, active: true, updatedAt: UPDATED_AT },
  { id: "slot-6", counsellorId: "co-4", date: relativeDateIso(5), startTime: "17:00", endTime: "17:45", timezone: "America/Toronto (GMT-5:00)", booked: false, active: true, updatedAt: UPDATED_AT },
  { id: "slot-7", counsellorId: "co-5", date: relativeDateIso(3), startTime: "12:00", endTime: "12:45", timezone: "Asia/Kolkata (GMT+5:30)", booked: false, active: true, updatedAt: UPDATED_AT },
  { id: "slot-8", counsellorId: "co-6", date: relativeDateIso(6), startTime: "14:00", endTime: "14:45", timezone: "Europe/London (GMT+0:00)", booked: false, active: true, updatedAt: UPDATED_AT },
];

export const ROLE_PERMISSION_MASTERS: UserRolePermissionMaster[] = (
  Object.keys(ROLE_LABELS) as UserRole[]
).map((role, i) => ({
  id: `role-${i + 1}`,
  role,
  label: ROLE_LABELS[role],
  description: `Frontend demo permission matrix for ${ROLE_LABELS[role]}.`,
  permissions: ROLE_PERMISSIONS_MAP[role],
  active: true,
  updatedAt: UPDATED_AT,
}));

export function createInitialMasterData(): MasterDataStore {
  return {
    countries: COUNTRIES,
    provinces: PROVINCES,
    cities: CITIES,
    universities: UNIVERSITIES,
    programmes: PROGRAMMES,
    studyLevels: STUDY_LEVELS,
    qualifications: QUALIFICATIONS,
    subjectCategories: SUBJECT_CATEGORIES,
    eligibilities: ELIGIBILITIES,
    languageTests: LANGUAGE_TESTS,
    languageRules: LANGUAGE_RULES,
    intakes: INTAKES,
    tuitionFees: TUITION_FEES,
    livingExpenses: LIVING_EXPENSES,
    scholarships: SCHOLARSHIPS,
    immigrationRules: IMMIGRATION_RULES,
    crsRules: CRS_RULES,
    lenders: LENDERS,
    loanSchemes: LOAN_SCHEMES,
    currencies: CURRENCIES,
    exchangeRates: EXCHANGE_RATES,
    counsellors: COUNSELLORS,
    consultationSlots: CONSULTATION_SLOTS,
    documentRequirements: DOCUMENT_REQUIREMENTS,
    rolePermissions: ROLE_PERMISSION_MASTERS,
  };
}

export const INITIAL_STUDENT_PROFILE: StudentProfile = {
  id: "stu-101",
  photoInitials: "AV",
  photoTint: "#cdeedb",
  fullName: "Aarav Verma",
  email: "aarav.verma@student.cip.demo",
  mobileNumber: "+91 98204 55120",
  dateOfBirth: "2000-06-18",
  nationality: "India",
  currentCountry: "India",
  currentCity: "Pune",
  maritalStatus: "Single",
  preferredLanguage: "English",
  academicRecords: [
    {
      id: "acad-1",
      qualificationId: "q-b4",
      qualificationType: "Full-time Engineering",
      institution: "Pune Institute of Technology (Demo)",
      specialisation: "Computer Science & Engineering",
      gradingSystem: "CGPA_10",
      obtainedMarks: 8.3,
      maximumMarks: 10,
      normalizedPercentage: 83,
      passingYear: 2023,
      backlogs: 0,
      educationGapMonths: 0,
      educationGapExplanation: "",
    },
  ],
  languageTests: [
    {
      id: "lang-1",
      testId: "lt-ielts",
      testCode: "IELTS",
      listening: 8.0,
      reading: 7.5,
      writing: 6.5,
      speaking: 7.5,
      overall: 7.5,
      examDate: "2026-09-12",
      status: "Verified",
    },
  ],
  employmentStatus: "Employed",
  workExperiences: [
    {
      id: "work-1",
      companyName: "Northbridge Cloud Systems (Demo)",
      designation: "Software Engineer",
      occupation: "Software Developer",
      industry: "Information Technology",
      country: "India",
      startDate: "2023-07-10",
      endDate: "",
      currentlyWorking: true,
      employmentType: "Full-time",
    },
  ],
  preferredCountryIds: ["c-ca", "c-uk"],
  preferredCityIds: ["ct-tor", "ct-wat", "ct-van"],
  preferredStudyLevelIds: ["sl-pg", "sl-pgd"],
  preferredSubjectCategoryIds: ["sc-cs", "sc-ds"],
  preferredUniversityIds: ["u-1", "u-2", "u-4"],
  preferredIntakeId: "in-f27",
  annualBudget: 36000,
  preferredCurrency: "CAD",
  scholarshipRequired: true,
  careerObjective: "Specialise in applied machine learning and build scalable distributed data systems.",
  immigrationInterest: true,
  personalSavings: 18000,
  familyContribution: 22000,
  confirmedScholarshipAmount: 5000,
  otherFunding: 0,
  annualFamilyIncome: 45000,
  existingObligations: 1200,
  coApplicantAvailable: true,
  collateralAvailable: false,
  preferredLoanAmount: 45000,
  financialCurrency: "CAD",
  uploadedDocumentIds: ["doc-tr", "doc-lang", "doc-pass", "doc-sop"],
  updatedAt: "2026-12-10T10:00:00.000Z",
};

export const INITIAL_SHORTLIST: ShortlistEntry[] = [
  {
    id: "sl-1",
    programmeId: "prog-1",
    addedAt: relativeDateIso(-4),
    notes: "Strong AI research labs and co-op option in Ontario.",
  },
  {
    id: "sl-2",
    programmeId: "prog-2",
    addedAt: relativeDateIso(-2),
    notes: "Balanced tuition and co-op term in Waterloo.",
    counsellorRecommended: true,
  },
  {
    id: "sl-3",
    programmeId: "prog-9",
    addedAt: relativeDateIso(-1),
    notes: "UK option to compare against Canadian two-year programmes.",
  },
];

export const INITIAL_CONSULTATIONS: ConsultationAppointment[] = [
  {
    id: "apt-1",
    studentId: "stu-101",
    studentName: "Aarav Verma",
    category: "Programme Counselling",
    counsellorId: "co-1",
    slotId: "slot-1",
    preferredLanguage: "English",
    relatedType: "programme",
    relatedRecordId: "prog-1",
    relatedRecordLabel: "MSc Computer Science & Applied AI",
    date: relativeDateIso(1),
    startTime: "11:00",
    endTime: "11:45",
    timezone: "Asia/Kolkata (GMT+5:30)",
    meetingMode: "Video Call",
    status: "Scheduled",
    notes: "Review SOP structure and scholarship eligibility for Ontario universities.",
    counsellorSummaryNotes: "",
    createdAt: relativeDateIso(-3),
    updatedAt: relativeDateIso(-3),
  },
  {
    id: "apt-2",
    studentId: "stu-101",
    studentName: "Aarav Verma",
    category: "Immigration Counselling",
    counsellorId: "co-3",
    slotId: "slot-4",
    preferredLanguage: "English",
    relatedType: "simulation",
    relatedRecordId: "sim-1",
    relatedRecordLabel: "Ontario MSc + 1yr Canadian Work",
    date: relativeDateIso(2),
    startTime: "19:00",
    endTime: "19:45",
    timezone: "America/Toronto (GMT-5:00)",
    meetingMode: "Video Call",
    status: "Scheduled",
    notes: "Clarify post-study work duration and ECA documentation timeline.",
    counsellorSummaryNotes: "",
    createdAt: relativeDateIso(-2),
    updatedAt: relativeDateIso(-2),
  },
];

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: "not-1",
    category: "Deadline",
    title: "Upcoming intake deadline",
    message: "Jan 2027 (Winter) application deadline closes in 21 days for shortlisted programmes.",
    createdAt: relativeDateIso(0),
    unread: true,
    route: "/programme-matcher/shortlist",
    relatedRecordId: "prog-1",
  },
  {
    id: "not-2",
    category: "Consultation",
    title: "Upcoming Programme Counselling",
    message: "Video Call with Ananya Deshmukh tomorrow at 11:00 (Asia/Kolkata).",
    createdAt: relativeDateIso(0),
    unread: true,
    route: "/consultations",
    relatedRecordId: "apt-1",
  },
  {
    id: "not-3",
    category: "Loan",
    title: "Funding plan ready to review",
    message: "Your saved Toronto MSc Funding Plan shows estimated monthly EMI & gap breakdown.",
    createdAt: relativeDateIso(-1),
    unread: true,
    route: "/education-loan/results",
    relatedRecordId: "loan-1",
  },
];

export const INITIAL_ACTIVITY_LOGS: ActivityLogEntry[] = [
  {
    id: "act-1",
    actorRole: "student",
    actorName: "Aarav Verma",
    action: "Updated Central Student Profile",
    entityType: "StudentProfile",
    entityId: "stu-101",
    timestamp: relativeDateIso(-1),
  },
  {
    id: "act-2",
    actorRole: "education_counsellor",
    actorName: "Ananya Deshmukh",
    action: "Recommended Master of Data Science & Analytics",
    entityType: "Programme",
    entityId: "prog-2",
    timestamp: relativeDateIso(-1),
  },
];
