import type {
  ActivityLogEntry,
  AnnouncementRecord,
  AppNotification,
  ChatChannel,
  ChatMessage,
  ConsultationAppointment,
  LoanCalculationRecord,
  MasterDataStore,
  OmsTask,
  PrSimulationRecord,
  ShortlistEntry,
  StudentProfile,
  TaskViewMode,
  TaskVisibleColumns,
  UserPreferences,
  UserRole,
} from "@/types/cip";

const STORAGE_KEY = "cip_study_abroad_demo_state_v1";

/**
 * Only non-sensitive fictional demo state and UI preferences are persisted in browser storage.
 * Real PII, financial credentials, auth tokens, and uploaded documents must never be persisted here.
 */
export interface PersistedDemoState {
  version: 1;
  role: UserRole;
  preferences: UserPreferences;
  profile: StudentProfile;
  shortlist: ShortlistEntry[];
  compareProgrammeIds: string[];
  simulations: PrSimulationRecord[];
  activeSimulationId: string | null;
  compareSimulationIds: string[];
  loanCalculations: LoanCalculationRecord[];
  activeLoanCalculationId: string | null;
  consultations: ConsultationAppointment[];
  notifications: AppNotification[];
  activityLogs: ActivityLogEntry[];
  masterData: MasterDataStore;
  tasks?: OmsTask[];
  taskViewMode?: TaskViewMode;
  taskVisibleColumns?: TaskVisibleColumns;
  chatChannels?: ChatChannel[];
  chatMessages?: ChatMessage[];
  announcements?: AnnouncementRecord[];
}

export function loadPersistedDemoState(): Partial<PersistedDemoState> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedDemoState>;
    if (parsed?.version !== 1) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function savePersistedDemoState(state: PersistedDemoState): void {
  if (typeof window === "undefined") return;
  try {
    // Strip uploadedDocumentIds from storage if considered sensitive document markers in prod
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearPersistedDemoState(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore errors
  }
}
