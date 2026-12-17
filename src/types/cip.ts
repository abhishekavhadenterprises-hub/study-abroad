export type UserRole =
  | "student"
  | "education_counsellor"
  | "immigration_counsellor"
  | "financial_counsellor"
  | "admin";

export type ThemeMode = "light" | "dark";
export type DateFormatOption = "MMM d, yyyy" | "dd/MM/yyyy" | "MM/dd/yyyy" | "yyyy-MM-dd";

export type PermissionAction =
  | "view_own_profile"
  | "edit_own_profile"
  | "view_assigned_students"
  | "review_academics"
  | "recommend_programmes"
  | "shortlist_programmes"
  | "run_pr_simulation"
  | "review_pr_simulation"
  | "flag_missing_info"
  | "run_loan_calculator"
  | "review_loan_calculation"
  | "book_consultation"
  | "manage_appointments"
  | "export_reports"
  | "manage_master_data"
  | "manage_roles"
  | "view_activity_logs"
  | "view_sensitive_financials";

/* -------------------------------------------------------------------------- */
/* Master Data Entities (25 Entities)                                         */
/* -------------------------------------------------------------------------- */

export interface MasterBase {
  id: string;
  active: boolean;
  updatedAt: string;
}

export interface CountryMaster extends MasterBase {
  code: string;
  name: string;
  region: string;
  defaultCurrencyCode: string;
  prSimulationSupported: boolean;
  postStudyWorkSummary: string;
}

export interface ProvinceMaster extends MasterBase {
  countryId: string;
  code: string;
  name: string;
  pnpAvailable: boolean;
}

export interface CityMaster extends MasterBase {
  countryId: string;
  provinceId: string;
  name: string;
  livingCostIndex: number;
}

export interface UniversityMaster extends MasterBase {
  name: string;
  shortName: string;
  countryId: string;
  provinceId: string;
  cityId: string;
  rankingBand: string;
  publicInstitution: boolean;
  dliVerifiedDemo: boolean;
  website: string;
}

export interface StudyLevelMaster extends MasterBase {
  name: string;
  code: string;
  rankOrder: number;
}

export interface QualificationMaster extends MasterBase {
  name: string;
  levelCode: string;
  typicalYears: number;
}

export interface SubjectCategoryMaster extends MasterBase {
  name: string;
  code: string;
}

export interface IntakeMaster extends MasterBase {
  label: string;
  term: "Fall" | "Winter" | "Spring" | "Summer";
  year: number;
  startDate: string;
  applicationDeadline: string;
}

export interface AcademicEligibilityMaster extends MasterBase {
  minPercentage: number;
  minGpa4: number;
  maxBacklogs: number;
  maxStudyGapYears: number;
  requiredQualificationIds: string[];
  minWorkExperienceYears: number;
}

export interface LanguageTestMaster extends MasterBase {
  name: string;
  code: "IELTS" | "TOEFL" | "PTE" | "DUOLINGO" | "CELPIP";
  minScore: number;
  maxScore: number;
  step: number;
  subScoreMax: number;
  subScores: ("listening" | "reading" | "writing" | "speaking")[];
}

export interface LanguageScoreRuleMaster extends MasterBase {
  testId: string;
  minOverall: number;
  minListening: number;
  minReading: number;
  minWriting: number;
  minSpeaking: number;
  clbEquivalentDemo?: number;
}

export interface TuitionFeeMaster extends MasterBase {
  annualAmount: number;
  currencyCode: string;
  applicationFee: number;
}

export interface LivingExpenseMaster extends MasterBase {
  cityId: string;
  annualLivingAmount: number;
  annualAccommodation: number;
  annualFood: number;
  annualTransport: number;
  annualInsurance: number;
  currencyCode: string;
}

export interface ScholarshipMaster extends MasterBase {
  name: string;
  countryId: string;
  maxAmount: number;
  currencyCode: string;
  type: "Merit" | "Need-based" | "Entrance" | "Partner";
  minPercentageRequired: number;
}

export interface ProgrammeMaster extends MasterBase {
  universityId: string;
  countryId: string;
  provinceId: string;
  cityId: string;
  studyLevelId: string;
  subjectCategoryId: string;
  name: string;
  durationMonths: number;
  intakeIds: string[];
  eligibilityId: string;
  languageRuleId: string;
  tuitionFeeId: string;
  livingExpenseId: string;
  scholarshipIds: string[];
  pgwpEligibleDemo: boolean;
  overview: string;
  curriculumHighlights: string[];
  careerOutcomes: string[];
  immigrationNotes: string;
  requiredDocumentIds: string[];
  admissionEstimateModelAvailable: boolean;
}

export interface ImmigrationRuleMaster extends MasterBase {
  countryId: string;
  version: string;
  lastVerifiedDate: string;
  officialSourceUrl: string;
  officialSourceLabel: string;
  pgwpDurationNote: string;
  disclaimer: string;
  supported: boolean;
}

export interface CrsRuleMaster extends MasterBase {
  ruleVersion: string;
  category: "Age" | "Education" | "Language" | "CanadianWork" | "ForeignWork" | "ProvincialNomination" | "Spouse";
  label: string;
  maxPoints: number;
  notes: string;
}

export interface LenderMaster extends MasterBase {
  name: string;
  countryCode: string;
  lenderType: "Bank" | "NBFC" | "International";
  demoNotice: string;
}

export interface LoanSchemeMaster extends MasterBase {
  lenderId: string;
  name: string;
  supportedDestinationCountryIds: string[];
  sourceCountryCodes: string[];
  interestRatePercent: number;
  maxLoanAmount: number;
  currencyCode: string;
  processingFeePercent: number;
  maxTenureMonths: number;
  moratoriumMonths: number;
  collateralRequired: boolean;
  coApplicantRequired: boolean;
  requiredDocumentIds: string[];
}

export interface CurrencyMaster extends MasterBase {
  code: string;
  symbol: string;
  name: string;
  decimals: number;
}

export interface ExchangeRateMaster extends MasterBase {
  fromCurrency: string;
  toCurrency: string;
  rate: number;
  asOfDate: string;
}

export interface CounsellorMaster extends MasterBase {
  name: string;
  email: string;
  category: ConsultationCategory;
  languages: string[];
  timezone: string;
  ratingLabel: string;
  bio: string;
}

export interface ConsultationSlotMaster extends MasterBase {
  counsellorId: string;
  date: string;
  startTime: string;
  endTime: string;
  timezone: string;
  booked: boolean;
}

export interface DocumentRequirementMaster extends MasterBase {
  name: string;
  category: "Academic" | "Language" | "Financial" | "Identity" | "Immigration";
  mandatory: boolean;
  description: string;
}

export interface UserRolePermissionMaster extends MasterBase {
  role: UserRole;
  label: string;
  description: string;
  permissions: PermissionAction[];
}

/* -------------------------------------------------------------------------- */
/* Central Student Profile                                                    */
/* -------------------------------------------------------------------------- */

export interface AcademicRecord {
  id: string;
  qualificationId: string;
  qualificationType: string;
  institution: string;
  specialisation: string;
  gradingSystem: "Percentage" | "CGPA_10" | "GPA_4";
  obtainedMarks: number;
  maximumMarks: number;
  normalizedPercentage: number;
  passingYear: number;
  backlogs: number;
  educationGapMonths: number;
  educationGapExplanation: string;
}

export interface LanguageTestRecord {
  id: string;
  testId: string;
  testCode: LanguageTestMaster["code"];
  listening: number;
  reading: number;
  writing: number;
  speaking: number;
  overall: number;
  examDate: string;
  status: "Verified" | "Awaiting Result" | "Planned";
}

export interface WorkExperienceRecord {
  id: string;
  companyName: string;
  designation: string;
  occupation: string;
  industry: string;
  country: string;
  startDate: string;
  endDate: string;
  currentlyWorking: boolean;
  employmentType: "Full-time" | "Part-time" | "Internship" | "Self-employed";
}

export interface StudentProfile {
  id: string;
  photoInitials: string;
  photoTint: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  dateOfBirth: string;
  nationality: string;
  currentCountry: string;
  currentCity: string;
  maritalStatus: "Single" | "Married" | "Other";
  preferredLanguage: string;

  academicRecords: AcademicRecord[];
  languageTests: LanguageTestRecord[];
  employmentStatus: "Employed" | "Student" | "Fresher" | "Self-employed";
  workExperiences: WorkExperienceRecord[];

  preferredCountryIds: string[];
  preferredCityIds: string[];
  preferredStudyLevelIds: string[];
  preferredSubjectCategoryIds: string[];
  preferredUniversityIds: string[];
  preferredIntakeId: string;
  annualBudget: number;
  preferredCurrency: string;
  scholarshipRequired: boolean;
  careerObjective: string;
  immigrationInterest: boolean;

  personalSavings: number;
  familyContribution: number;
  confirmedScholarshipAmount: number;
  otherFunding: number;
  annualFamilyIncome: number;
  existingObligations: number;
  coApplicantAvailable: boolean;
  collateralAvailable: boolean;
  preferredLoanAmount: number;
  financialCurrency: string;
  uploadedDocumentIds: string[];
  updatedAt: string;
}

/* -------------------------------------------------------------------------- */
/* Module 1 — AI Programme Matcher                                            */
/* -------------------------------------------------------------------------- */

export type EligibilityStatus =
  | "Meets listed requirements"
  | "Requirements not met"
  | "Additional information required"
  | "Requires counsellor review";

export interface EligibilityComparisonRow {
  requirement: string;
  programmeRequirement: string;
  studentQualification: string;
  status: "Met" | "Not Met" | "Missing Info" | "Review";
}

export interface MatchBreakdownItem {
  criterion: "Academic" | "Language" | "Budget" | "Preferences" | "Experience" | "Intake";
  weightPercent: number;
  scoreOutOf100: number;
  weightedContribution: number;
  available: boolean;
  explanation: string;
}

export interface ProgrammeMatchSearchInput {
  countryId: string;
  provinceId: string;
  cityId: string;
  studyLevelId: string;
  subjectCategoryId: string;
  programmeQuery: string;
  universityId: string;
  qualificationId: string;
  academicPercentage: number | "";
  gradingSystem: AcademicRecord["gradingSystem"];
  languageTestId: string;
  languageOverall: number | "";
  languageMinBand: number | "";
  workExperienceYears: number | "";
  backlogs: number | "";
  studyGapYears: number | "";
  preferredIntakeId: string;
  maxTuitionFees: number | "";
  currency: string;
  scholarshipOnly: boolean;
  maxDurationMonths: number | "";
}

export interface ProgrammeMatchResult {
  programmeId: string;
  eligibilityStatus: EligibilityStatus;
  compatibilityScore: number;
  admissionProbabilityLabel: string;
  breakdown: MatchBreakdownItem[];
  eligibilityComparison: EligibilityComparisonRow[];
  missingFields: string[];
  normalizedAnnualTuition: number;
  normalizedLivingCost: number;
  displayCurrency: string;
}

export interface ShortlistEntry {
  id: string;
  programmeId: string;
  addedAt: string;
  notes: string;
  counsellorRecommended?: boolean;
}

/* -------------------------------------------------------------------------- */
/* Module 2 — Study-to-PR Pathway Simulator                                   */
/* -------------------------------------------------------------------------- */

export interface PrSimulationInput {
  scenarioName: string;
  destinationCountryId: string;
  provinceId: string;
  universityId: string;
  programmeId: string;
  studyLevelId: string;
  durationMonths: number;
  studyStartDate: string;
  expectedGraduationDate: string;
  dateOfBirth: string;
  nationality: string;
  countryOfResidence: string;
  maritalStatus: "Single" | "Married" | "Other";
  currentQualificationId: string;
  educationAssessmentDone: boolean;
  languageTestCode: LanguageTestMaster["code"];
  languageTestDate: string;
  listening: number;
  reading: number;
  writing: number;
  speaking: number;
  occupation: string;
  foreignWorkYears: number;
  projectedCanadianWorkYears: number;
  employmentType: "Full-time" | "Part-time";
  provincialNomination: boolean;
  canadianFamilyConnection: boolean;
  spouseQualificationId: string;
  spouseLanguageOverall: number;
  spouseCanadianWorkYears: number;
}

export interface PathwayStageDetail {
  id: string;
  order: number;
  title: string;
  description: string;
  requirements: string[];
  documents: string[];
  conditions: string[];
  dependencies: string[];
  estimatedDuration: string;
}

export interface CrsBreakdownRow {
  factor: string;
  points: number;
  maxPoints: number;
  source: "Actual Profile" | "Projected Assumption";
  note: string;
}

export interface PrSimulationRecord {
  id: string;
  scenarioName: string;
  input: PrSimulationInput;
  supported: boolean;
  estimatedCrsScore: number | null;
  currentProfileScore: number | null;
  breakdown: CrsBreakdownRow[];
  missingInformation: string[];
  potentialPathways: string[];
  workPermitEligibility: string;
  programmeConditions: string[];
  recommendations: string[];
  counsellorNotes: string[];
  flaggedMissingByCounsellor: string[];
  stages: PathwayStageDetail[];
  rulesVersion: string;
  lastVerifiedDate: string;
  officialSourceUrl: string;
  assumptions: string[];
  status: "Up to date" | "Requires Recalculation" | "Calculation Unavailable";
  profileSnapshotAt: string;
  createdAt: string;
  updatedAt: string;
}

/* -------------------------------------------------------------------------- */
/* Module 3 — Education Loan Readiness Calculator                             */
/* -------------------------------------------------------------------------- */

export type ExpenseFrequency = "One-time" | "Monthly" | "Semester" | "Annual";

export interface ExpenseRow {
  id: string;
  name: string;
  amount: number;
  currency: string;
  frequency: ExpenseFrequency;
  periods: number;
  category: "Tuition" | "Living" | "Fees" | "Travel" | "Other";
  isCustom?: boolean;
}

export interface LoanCalculatorInput {
  calculationName: string;
  sourceCountry: string;
  destinationCountryId: string;
  universityId: string;
  programmeId: string;
  durationMonths: number;
  intakeId: string;
  currency: string;
  expenses: ExpenseRow[];
  personalSavings: number;
  familyContribution: number;
  confirmedScholarships: number;
  grants: number;
  otherFunding: number;
  desiredLoanAmount: number;
  interestRatePercent: number;
  loanTenureMonths: number;
  repaymentFrequency: "Monthly";
  moratoriumMonths: number;
  interestDuringMoratorium: "Simple Accrual" | "Capitalised" | "Interest Serviced Monthly";
  processingFeePercent: number;
  coApplicantAvailable: boolean;
  collateralAvailable: boolean;
}

export interface AmortisationRow {
  paymentNumber: number;
  openingBalance: number;
  emi: number;
  principalComponent: number;
  interestComponent: number;
  closingBalance: number;
}

export interface LoanCalculationSummary {
  totalEducationCost: number;
  totalTuitionFees: number;
  totalLivingAndOtherExpenses: number;
  totalAvailableFunds: number;
  fundingPercentageRaw: number;
  fundingPercentageCapped: number;
  fundingSurplus: number;
  fundingGap: number;
  proposedLoanAmount: number;
  effectivePrincipalAfterMoratorium: number;
  remainingUnfundedAmount: number;
  estimatedEmi: number;
  totalInterest: number;
  processingCharges: number;
  totalRepayment: number;
  proofOfFundsGapEstimate: number;
  assumptions: string[];
  schedule: AmortisationRow[];
}

export interface LoanCalculationRecord {
  id: string;
  calculationName: string;
  input: LoanCalculatorInput;
  summary: LoanCalculationSummary;
  status: "Up to date" | "Requires Recalculation";
  counsellorNotes: string[];
  profileSnapshotAt: string;
  createdAt: string;
  updatedAt: string;
}

/* -------------------------------------------------------------------------- */
/* Supporting Functionality                                                   */
/* -------------------------------------------------------------------------- */

export type ConsultationCategory =
  | "Programme Counselling"
  | "Immigration Counselling"
  | "Education Loan Counselling";

export type AppointmentStatus = "Scheduled" | "Rescheduled" | "Completed" | "Cancelled";

export interface ConsultationAppointment {
  id: string;
  studentId: string;
  studentName: string;
  category: ConsultationCategory;
  counsellorId: string;
  slotId: string;
  preferredLanguage: string;
  relatedType?: "programme" | "simulation" | "loan";
  relatedRecordId?: string;
  relatedRecordLabel?: string;
  date: string;
  startTime: string;
  endTime: string;
  timezone: string;
  meetingMode: "Video Call" | "Phone Call" | "In-Person";
  status: AppointmentStatus;
  notes: string;
  counsellorSummaryNotes: string;
  createdAt: string;
  updatedAt: string;
}

export type NotificationCategory =
  | "Profile"
  | "Programme"
  | "Deadline"
  | "Consultation"
  | "Loan"
  | "Simulation"
  | "Task"
  | "Communication"
  | "System";

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  createdAt: string;
  unread: boolean;
  route: string;
  relatedRecordId?: string;
}

export interface ActivityLogEntry {
  id: string;
  actorRole: UserRole;
  actorName: string;
  action: string;
  entityType: string;
  entityId?: string;
  timestamp: string;
}

export interface UserPreferences {
  theme: ThemeMode;
  accent: string;
  preferredCurrency: string;
  dateFormat: DateFormatOption;
  timezone: string;
  sidebarCollapsed: boolean;
  notifications: {
    profileRecalc: boolean;
    deadlines: boolean;
    consultations: boolean;
    loanUpdates: boolean;
    simulationUpdates: boolean;
  };
}

export interface MasterDataStore {
  countries: CountryMaster[];
  provinces: ProvinceMaster[];
  cities: CityMaster[];
  universities: UniversityMaster[];
  programmes: ProgrammeMaster[];
  studyLevels: StudyLevelMaster[];
  qualifications: QualificationMaster[];
  subjectCategories: SubjectCategoryMaster[];
  eligibilities: AcademicEligibilityMaster[];
  languageTests: LanguageTestMaster[];
  languageRules: LanguageScoreRuleMaster[];
  intakes: IntakeMaster[];
  tuitionFees: TuitionFeeMaster[];
  livingExpenses: LivingExpenseMaster[];
  scholarships: ScholarshipMaster[];
  immigrationRules: ImmigrationRuleMaster[];
  crsRules: CrsRuleMaster[];
  lenders: LenderMaster[];
  loanSchemes: LoanSchemeMaster[];
  currencies: CurrencyMaster[];
  exchangeRates: ExchangeRateMaster[];
  counsellors: CounsellorMaster[];
  consultationSlots: ConsultationSlotMaster[];
  documentRequirements: DocumentRequirementMaster[];
  rolePermissions: UserRolePermissionMaster[];
}

/* -------------------------------------------------------------------------- */
/* OMS Tasks & Communication Modules                                          */
/* -------------------------------------------------------------------------- */

export type TaskStatus = "Planning" | "Active" | "In Review" | "On Hold" | "Completed";
export type TaskPriority = "Critical" | "High" | "Medium" | "Low";
export type TaskViewMode = "list" | "kanban" | "calendar" | "grid";

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  department: string;
  email: string;
  tint: string;
  online: boolean;
}

export interface TaskSubtask {
  id: string;
  title: string;
  completed: boolean;
  assigneeId?: string;
  dueDate?: string;
  description?: string;
  subtasks?: TaskSubtask[];
}

export interface TaskAttachment {
  id: string;
  name: string;
  sizeLabel: string;
  mimeType: string;
  uploadedAt: string;
  uploadedBy: string;
}

export interface TaskComment {
  id: string;
  authorId: string;
  authorName: string;
  authorTint: string;
  text: string;
  createdAt: string;
  isRevisionRequest?: boolean;
}

export interface TaskActivityItem {
  id: string;
  actorName: string;
  action: string;
  category: "status" | "assignment" | "comment" | "dependency" | "update";
  timestamp: string;
  unread?: boolean;
  mentionedUserIds?: string[];
}

export interface TaskConnectedModule {
  type: "programme" | "simulation" | "loan" | "consultation";
  recordId: string;
  label: string;
}

export interface OmsTask {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  assigneeId: string;
  watcherIds: string[];
  reporterId: string;
  project: string;
  section: string;
  status: TaskStatus;
  priority: TaskPriority;
  startDate: string;
  deadline: string;
  progress: number;
  subtasks: TaskSubtask[];
  dependsOnIds: string[];
  attachments: TaskAttachment[];
  connectedModules: TaskConnectedModule[];
  comments: TaskComment[];
  activityLog: TaskActivityItem[];
  approvalStatus?: "Pending Review" | "Approved" | "Revision Requested";
  revisionNotes?: string;
  reviewStartedAt?: string;
  reviewCompletedAt?: string;
  calendarDayKey?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskVisibleColumns {
  assignee: boolean;
  project: boolean;
  status: boolean;
  priority: boolean;
  startDate: boolean;
  deadline: boolean;
  progress: boolean;
}

export type ChatChannelType = "PUBLIC" | "PRIVATE" | "DM";

export interface ChatReaction {
  emoji: string;
  userIds: string[];
}

export interface ChatAttachment {
  id: string;
  name: string;
  sizeLabel: string;
  type: "DOCUMENT" | "IMAGE" | "SPREADSHEET";
  uploadedAt: string;
}

export interface ChatReply {
  id: string;
  senderId: string;
  senderName: string;
  senderTint: string;
  text: string;
  createdAt: string;
  reactions: ChatReaction[];
}

export interface ChatMessage {
  id: string;
  channelId: string;
  senderId: string;
  senderName: string;
  senderTint: string;
  text: string;
  createdAt: string;
  reactions: ChatReaction[];
  attachments: ChatAttachment[];
  starredByIds: string[];
  pinned: boolean;
  replies: ChatReply[];
  embeddedTasks?: { id: string; label: string; done: boolean }[];
  forwardedFrom?: string;
}

export interface ChatChannelModeration {
  slowModeSeconds: number;
  allowExternalLinks: boolean;
  requireThreadReplies: boolean;
  mutedMemberIds: string[];
}

export interface ChatChannel {
  id: string;
  name: string;
  type: ChatChannelType;
  description: string;
  memberIds: string[];
  linkedProject?: string;
  linkedProgrammeId?: string;
  unreadCount: number;
  mutedUntil?: "8h" | "1w" | "indefinite" | null;
  disappearingTimer?: 86400 | 604800 | null;
  moderation: ChatChannelModeration;
  createdAt: string;
}

export type AnnouncementPriority = "Critical Priority" | "High Priority" | "Normal Priority";

export type AnnouncementCategory =
  | "General"
  | "Admissions & Visas"
  | "Counselling Ops"
  | "Immigration Updates"
  | "Platform Systems";

export interface AnnouncementRecord {
  id: string;
  title: string;
  content: string;
  priority: AnnouncementPriority;
  category: AnnouncementCategory;
  audience: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  authorTint: string;
  dateLabel: string;
  timestamp: number;
  pinned: boolean;
  metaLabel: string;
  acknowledgedByIds: string[];
}
