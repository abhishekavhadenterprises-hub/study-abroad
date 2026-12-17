"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ROLE_LABELS } from "@/constants/cip";
import {
  createInitialMasterData,
  INITIAL_ACTIVITY_LOGS,
  INITIAL_CONSULTATIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SHORTLIST,
  INITIAL_STUDENT_PROFILE,
} from "@/mock-data/master-data";
import {
  buildPrInputFromProfileAndProgramme,
  runPrSimulation,
} from "@/services/immigration.service";
import {
  buildLoanInputFromProfileAndProgramme,
  buildLoanRecord,
} from "@/services/loan.service";
import {
  checkMasterRecordDependencies,
  type MasterEntityKey,
} from "@/services/master-data.service";
import {
  buildSearchInputFromProfile,
  runProgrammeMatching,
} from "@/services/matching.service";
import { assertPermission, hasPermission } from "@/services/permission.service";
import {
  clearPersistedDemoState,
  loadPersistedDemoState,
  savePersistedDemoState,
} from "@/services/storage.service";
import {
  CURRENT_WORKSPACE_USER_ID,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_CHAT_CHANNELS,
  INITIAL_CHAT_MESSAGES,
  INITIAL_TASKS,
  TEAM_MEMBERS,
} from "@/mock-data/oms-modules";
import { wouldCreateDependencyCycle } from "@/services/tasks.service";
import type {
  ActivityLogEntry,
  AnnouncementCategory,
  AnnouncementPriority,
  AnnouncementRecord,
  AppNotification,
  ChatAttachment,
  ChatChannel,
  ChatChannelModeration,
  ChatChannelType,
  ChatMessage,
  ConsultationAppointment,
  ConsultationCategory,
  LoanCalculationRecord,
  LoanCalculatorInput,
  MasterDataStore,
  OmsTask,
  PermissionAction,
  ProgrammeMatchResult,
  ProgrammeMatchSearchInput,
  PrSimulationInput,
  PrSimulationRecord,
  ShortlistEntry,
  StudentProfile,
  TaskPriority,
  TaskStatus,
  TaskSubtask,
  TaskViewMode,
  TaskVisibleColumns,
  TeamMember,
  UserPreferences,
  UserRole,
} from "@/types/cip";
import { calculateProfileCompleteness } from "@/utils/format";
import { validateAppointmentConflict, validateLoanInput } from "@/validations/cip";

export interface BookingModalPreset {
  category?: ConsultationCategory;
  relatedType?: "programme" | "simulation" | "loan";
  relatedRecordId?: string;
  relatedRecordLabel?: string;
  rescheduleAppointmentId?: string;
}

export interface MatcherListFilters {
  countryId: string;
  provinceId: string;
  cityId: string;
  universityId: string;
  subjectCategoryId: string;
  studyLevelId: string;
  intakeId: string;
  eligibility: string;
  scholarshipOnly: boolean;
  minScore: number;
  maxTuition: number | "";
  maxDuration: number | "";
  sortBy: "best_match" | "lowest_tuition" | "highest_tuition" | "earliest_intake" | "university_name";
  viewMode: "grid" | "list";
}

export const DEFAULT_MATCHER_FILTERS: MatcherListFilters = {
  countryId: "",
  provinceId: "",
  cityId: "",
  universityId: "",
  subjectCategoryId: "",
  studyLevelId: "",
  intakeId: "",
  eligibility: "",
  scholarshipOnly: false,
  minScore: 0,
  maxTuition: "",
  maxDuration: "",
  sortBy: "best_match",
  viewMode: "grid",
};

const DEFAULT_PREFERENCES: UserPreferences = {
  theme: "light",
  accent: "#1d7347",
  preferredCurrency: "CAD",
  dateFormat: "MMM d, yyyy",
  timezone: "Asia/Kolkata (GMT+5:30)",
  sidebarCollapsed: false,
  notifications: {
    profileRecalc: true,
    deadlines: true,
    consultations: true,
    loanUpdates: true,
    simulationUpdates: true,
  },
};

function createSeedSimulations(profile: StudentProfile, master: MasterDataStore): PrSimulationRecord[] {
  const prog1 = master.programmes.find((p) => p.id === "prog-1") ?? master.programmes[0];
  const prog2 = master.programmes.find((p) => p.id === "prog-2") ?? master.programmes[1];

  const input1 = buildPrInputFromProfileAndProgramme(
    profile,
    master,
    prog1,
    "Ontario MSc + 1yr Canadian Work",
  );
  input1.projectedCanadianWorkYears = 1;
  const sim1 = runPrSimulation(input1, profile, master, "sim-1");

  const input2 = buildPrInputFromProfileAndProgramme(
    profile,
    master,
    prog2,
    "Waterloo Data Science + 2yr Work + CLB 9",
  );
  input2.projectedCanadianWorkYears = 2;
  input2.listening = 8.5;
  input2.reading = 8.0;
  input2.writing = 7.5;
  input2.speaking = 7.5;
  const sim2 = runPrSimulation(input2, profile, master, "sim-2");

  return [sim1, sim2];
}

function createSeedLoans(profile: StudentProfile, master: MasterDataStore): LoanCalculationRecord[] {
  const prog1 = master.programmes.find((p) => p.id === "prog-1") ?? master.programmes[0];
  const prog2 = master.programmes.find((p) => p.id === "prog-2") ?? master.programmes[1];

  const l1 = buildLoanInputFromProfileAndProgramme(profile, master, prog1, "Toronto MSc Funding Plan");
  const rec1 = buildLoanRecord(l1, profile, master, "loan-1");

  const l2 = buildLoanInputFromProfileAndProgramme(profile, master, prog2, "Waterloo Data Science Plan");
  l2.desiredLoanAmount = 32000;
  l2.interestRatePercent = 8.95;
  const rec2 = buildLoanRecord(l2, profile, master, "loan-2");

  return [rec1, rec2];
}

interface CIPStoreValue {
  hydrated: boolean;
  role: UserRole;
  setRole: (role: UserRole) => void;
  can: (action: PermissionAction) => boolean;

  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>) => void;

  masterData: MasterDataStore;
  profile: StudentProfile;
  profileCompleteness: ReturnType<typeof calculateProfileCompleteness>;

  matcherSearchInput: ProgrammeMatchSearchInput;
  setMatcherSearchInput: (input: ProgrammeMatchSearchInput) => void;
  matcherFilters: MatcherListFilters;
  setMatcherFilters: (patch: Partial<MatcherListFilters>) => void;
  resetMatcherFilters: () => void;
  matchResults: ProgrammeMatchResult[];

  shortlist: ShortlistEntry[];
  compareProgrammeIds: string[];
  toggleShortlist: (programmeId: string, counsellorRecommended?: boolean) => void;
  updateShortlistNotes: (programmeId: string, notes: string) => void;
  toggleCompareProgramme: (programmeId: string) => void;
  removeCompareProgramme: (programmeId: string) => void;

  simulations: PrSimulationRecord[];
  activeSimulationId: string | null;
  compareSimulationIds: string[];
  prDraftInput: PrSimulationInput | null;
  setPrDraftInput: (input: PrSimulationInput | null) => void;
  transferToPrSimulator: (programmeId: string) => void;
  saveSimulation: (input: PrSimulationInput, existingId?: string) => { ok: boolean; record?: PrSimulationRecord; error?: string };
  duplicateSimulation: (id: string) => void;
  renameSimulation: (id: string, name: string) => { ok: boolean; error?: string };
  recalculateSimulation: (id: string) => void;
  deleteSimulation: (id: string) => void;
  setActiveSimulation: (id: string) => void;
  toggleCompareSimulation: (id: string) => void;
  addCounsellorPrReview: (id: string, note: string, flaggedMissing?: string) => void;

  loanCalculations: LoanCalculationRecord[];
  activeLoanCalculationId: string | null;
  loanDraftInput: LoanCalculatorInput | null;
  setLoanDraftInput: (input: LoanCalculatorInput | null) => void;
  transferToLoanCalculator: (programmeId: string) => void;
  saveLoanCalculation: (input: LoanCalculatorInput, existingId?: string) => { ok: boolean; record?: LoanCalculationRecord; error?: string };
  duplicateLoanCalculation: (id: string) => void;
  renameLoanCalculation: (id: string, name: string) => { ok: boolean; error?: string };
  deleteLoanCalculation: (id: string) => void;
  setActiveLoanCalculation: (id: string) => void;
  addCounsellorLoanReview: (id: string, note: string) => void;

  consultations: ConsultationAppointment[];
  bookingModalPreset: BookingModalPreset | null;
  openBookingModal: (preset?: BookingModalPreset) => void;
  closeBookingModal: () => void;
  bookConsultation: (payload: {
    category: ConsultationCategory;
    counsellorId: string;
    slotId: string;
    preferredLanguage: string;
    meetingMode: ConsultationAppointment["meetingMode"];
    notes: string;
    relatedType?: "programme" | "simulation" | "loan";
    relatedRecordId?: string;
    relatedRecordLabel?: string;
  }) => { ok: boolean; error?: string };
  rescheduleConsultation: (appointmentId: string, newSlotId: string, newCounsellorId?: string) => { ok: boolean; error?: string };
  cancelConsultation: (appointmentId: string) => void;
  addCounsellorAppointmentNote: (appointmentId: string, note: string, markCompleted?: boolean) => void;

  notifications: AppNotification[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  dismissNotification: (id: string) => void;

  activityLogs: ActivityLogEntry[];

  updateStudentProfile: (next: StudentProfile, silent?: boolean) => void;

  // Admin master data operations
  addMasterRecord: <K extends MasterEntityKey>(key: K, record: MasterDataStore[K][number]) => { ok: boolean; error?: string };
  updateMasterRecord: <K extends MasterEntityKey>(key: K, record: MasterDataStore[K][number]) => { ok: boolean; error?: string };
  toggleMasterRecordActive: <K extends MasterEntityKey>(key: K, id: string) => { ok: boolean; error?: string };
  deleteMasterRecord: <K extends MasterEntityKey>(key: K, id: string) => { ok: boolean; error?: string };

  // Global search & toast & reset
  globalSearchOpen: boolean;
  setGlobalSearchOpen: (open: boolean) => void;
  toast: { id: number; message: string; tone: "success" | "error" | "info" } | null;
  notifyToast: (message: string, tone?: "success" | "error" | "info") => void;
  resetDemoData: () => void;

  // OMS Tasks & Communication modules
  teamMembers: TeamMember[];
  tasks: OmsTask[];
  taskViewMode: TaskViewMode;
  setTaskViewMode: (mode: TaskViewMode) => void;
  taskVisibleColumns: TaskVisibleColumns;
  setTaskVisibleColumns: (cols: TaskVisibleColumns) => void;
  createTask: (payload: {
    title: string;
    subtitle?: string;
    description?: string;
    assigneeId?: string;
    watcherIds?: string[];
    project?: string;
    section?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    startDate?: string;
    deadline?: string;
    progress?: number;
    subtasks?: TaskSubtask[];
    dependsOnIds?: string[];
    connectedModules?: OmsTask["connectedModules"];
    calendarDayKey?: string;
  }) => OmsTask;
  updateTask: (taskId: string, patch: Partial<OmsTask>, activityAction?: string) => void;
  deleteTask: (taskId: string) => void;
  toggleTaskComplete: (taskId: string) => void;
  toggleSubtaskComplete: (taskId: string, subtaskId: string) => void;
  addSubtask: (taskId: string, title: string) => void;
  addTaskComment: (taskId: string, text: string, isRevisionRequest?: boolean) => void;
  addTaskDependency: (blockerId: string, targetTaskId: string) => { ok: boolean; error?: string };
  removeTaskDependency: (blockerId: string, targetTaskId: string) => void;
  approveTask: (taskId: string) => void;
  requestTaskRevision: (taskId: string, notes: string) => void;

  chatChannels: ChatChannel[];
  chatMessages: ChatMessage[];
  quickChatOpen: boolean;
  setQuickChatOpen: (open: boolean) => void;
  createChannel: (payload: { name: string; description?: string; type?: ChatChannelType }) => ChatChannel;
  updateChannel: (
    channelId: string,
    patch: Partial<Omit<ChatChannel, "moderation">> & { moderation?: Partial<ChatChannelModeration> },
  ) => void;
  addChannelMembers: (channelId: string, memberIds: string[]) => void;
  leaveChannel: (channelId: string) => void;
  muteChannel: (channelId: string, duration: ChatChannel["mutedUntil"]) => void;
  markChannelRead: (channelId: string) => void;
  markChannelUnread: (channelId: string) => void;
  startOrOpenDm: (memberId: string) => ChatChannel | null;
  sendChatMessage: (channelId: string, payload: { text: string; attachments?: ChatAttachment[] }) => void;
  deleteChatMessage: (messageId: string) => void;
  deleteChatMessages: (messageIds: string[]) => void;
  clearChannelMessages: (channelId: string) => void;
  toggleMessageReaction: (messageId: string, emoji: string) => void;
  toggleStarMessage: (messageId: string) => void;
  starMessages: (messageIds: string[]) => void;
  togglePinMessage: (messageId: string) => void;
  toggleEmbeddedChatTask: (messageId: string, embeddedTaskId: string) => void;
  addThreadReply: (messageId: string, text: string) => void;
  toggleThreadReplyReaction: (messageId: string, replyId: string, emoji: string) => void;
  forwardChatMessage: (messageId: string, targetChannelId: string) => void;

  announcements: AnnouncementRecord[];
  createAnnouncement: (payload: {
    title: string;
    content: string;
    priority: AnnouncementPriority;
    category: AnnouncementCategory;
    audience: string;
    pinned?: boolean;
  }) => AnnouncementRecord;
  updateAnnouncement: (id: string, patch: Partial<AnnouncementRecord>) => void;
  togglePinAnnouncement: (id: string) => void;
  deleteAnnouncement: (id: string) => void;
  toggleAcknowledgeAnnouncement: (id: string) => void;
}

const CIPStoreContext = createContext<CIPStoreValue | null>(null);

export function CIPStoreProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [role, setRoleState] = useState<UserRole>("student");
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [masterData, setMasterData] = useState<MasterDataStore>(createInitialMasterData);
  const [profile, setProfile] = useState<StudentProfile>(INITIAL_STUDENT_PROFILE);
  const [matcherSearchInput, setMatcherSearchInput] = useState<ProgrammeMatchSearchInput>(() =>
    buildSearchInputFromProfile(INITIAL_STUDENT_PROFILE, createInitialMasterData()),
  );
  const [matcherFilters, setMatcherFiltersState] = useState<MatcherListFilters>(DEFAULT_MATCHER_FILTERS);

  const [shortlist, setShortlist] = useState<ShortlistEntry[]>(INITIAL_SHORTLIST);
  const [compareProgrammeIds, setCompareProgrammeIds] = useState<string[]>(["prog-1", "prog-2"]);

  const [simulations, setSimulations] = useState<PrSimulationRecord[]>(() =>
    createSeedSimulations(INITIAL_STUDENT_PROFILE, createInitialMasterData()),
  );
  const [activeSimulationId, setActiveSimulationId] = useState<string | null>("sim-1");
  const [compareSimulationIds, setCompareSimulationIds] = useState<string[]>(["sim-1", "sim-2"]);
  const [prDraftInput, setPrDraftInput] = useState<PrSimulationInput | null>(null);

  const [loanCalculations, setLoanCalculations] = useState<LoanCalculationRecord[]>(() =>
    createSeedLoans(INITIAL_STUDENT_PROFILE, createInitialMasterData()),
  );
  const [activeLoanCalculationId, setActiveLoanCalculationId] = useState<string | null>("loan-1");
  const [loanDraftInput, setLoanDraftInput] = useState<LoanCalculatorInput | null>(null);

  const [consultations, setConsultations] = useState<ConsultationAppointment[]>(INITIAL_CONSULTATIONS);
  const [bookingModalPreset, setBookingModalPreset] = useState<BookingModalPreset | null>(null);

  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>(INITIAL_ACTIVITY_LOGS);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; message: string; tone: "success" | "error" | "info" } | null>(null);

  const [tasks, setTasks] = useState<OmsTask[]>(INITIAL_TASKS);
  const [taskViewMode, setTaskViewMode] = useState<TaskViewMode>("list");
  const [taskVisibleColumns, setTaskVisibleColumns] = useState<TaskVisibleColumns>({
    assignee: true,
    project: true,
    status: true,
    priority: true,
    startDate: true,
    deadline: true,
    progress: true,
  });
  const [chatChannels, setChatChannels] = useState<ChatChannel[]>(INITIAL_CHAT_CHANNELS);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(INITIAL_CHAT_MESSAGES);
  const [quickChatOpen, setQuickChatOpen] = useState(false);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>(INITIAL_ANNOUNCEMENTS);

  const notifyToast = useCallback(
    (message: string, tone: "success" | "error" | "info" = "info") => {
      setToast({ id: Date.now(), message, tone });
    },
    [],
  );

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Hydrate persisted non-sensitive demo records asynchronously after mount
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const saved = loadPersistedDemoState();
      if (saved) {
        if (saved.role) setRoleState(saved.role);
        if (saved.preferences) setPreferences({ ...DEFAULT_PREFERENCES, ...saved.preferences });
        if (saved.masterData) setMasterData(saved.masterData);
        if (saved.profile) {
          setProfile(saved.profile);
          setMatcherSearchInput(
            buildSearchInputFromProfile(saved.profile, saved.masterData ?? createInitialMasterData()),
          );
        }
        if (saved.shortlist) setShortlist(saved.shortlist);
        if (saved.compareProgrammeIds) setCompareProgrammeIds(saved.compareProgrammeIds);
        if (saved.simulations) setSimulations(saved.simulations);
        if (saved.activeSimulationId !== undefined)
          setActiveSimulationId(saved.activeSimulationId);
        if (saved.compareSimulationIds) setCompareSimulationIds(saved.compareSimulationIds);
        if (saved.loanCalculations) setLoanCalculations(saved.loanCalculations);
        if (saved.activeLoanCalculationId !== undefined)
          setActiveLoanCalculationId(saved.activeLoanCalculationId);
        if (saved.consultations) setConsultations(saved.consultations);
        if (saved.notifications) setNotifications(saved.notifications);
        if (saved.activityLogs) setActivityLogs(saved.activityLogs);
        if (saved.tasks) setTasks(saved.tasks);
        if (saved.taskViewMode) setTaskViewMode(saved.taskViewMode);
        if (saved.taskVisibleColumns) setTaskVisibleColumns(saved.taskVisibleColumns);
        if (saved.chatChannels) setChatChannels(saved.chatChannels);
        if (saved.chatMessages) setChatMessages(saved.chatMessages);
        if (saved.announcements) setAnnouncements(saved.announcements);
      }
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist non-sensitive demo records after hydration
  useEffect(() => {
    if (!hydrated) return;
    savePersistedDemoState({
      version: 1,
      role,
      preferences,
      profile,
      shortlist,
      compareProgrammeIds,
      simulations,
      activeSimulationId,
      compareSimulationIds,
      loanCalculations,
      activeLoanCalculationId,
      consultations,
      notifications,
      activityLogs,
      masterData,
      tasks,
      taskViewMode,
      taskVisibleColumns,
      chatChannels,
      chatMessages,
      announcements,
    });
  }, [
    hydrated,
    role,
    preferences,
    profile,
    shortlist,
    compareProgrammeIds,
    simulations,
    activeSimulationId,
    compareSimulationIds,
    loanCalculations,
    activeLoanCalculationId,
    consultations,
    notifications,
    activityLogs,
    masterData,
    tasks,
    taskViewMode,
    taskVisibleColumns,
    chatChannels,
    chatMessages,
    announcements,
  ]);

  const appendLog = useCallback(
    (action: string, entityType: string, entityId?: string) => {
      setActivityLogs((prev) => [
        {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          actorRole: role,
          actorName: role === "student" ? profile.fullName : ROLE_LABELS[role],
          action,
          entityType,
          entityId,
          timestamp: new Date().toISOString().slice(0, 10),
        },
        ...prev.slice(0, 49),
      ]);
    },
    [profile.fullName, role],
  );

  const pushNotification = useCallback(
    (
      category: AppNotification["category"],
      title: string,
      message: string,
      route: string,
      relatedRecordId?: string,
    ) => {
      setNotifications((prev) => [
        {
          id: `not-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          category,
          title,
          message,
          createdAt: new Date().toISOString().slice(0, 10),
          unread: true,
          route,
          relatedRecordId,
        },
        ...prev,
      ]);
    },
    [],
  );

  const can = useCallback(
    (action: PermissionAction) => hasPermission(role, action, masterData.rolePermissions),
    [masterData.rolePermissions, role],
  );

  const setRole = useCallback(
    (nextRole: UserRole) => {
      setRoleState(nextRole);
      notifyToast(`Switched demo view to ${ROLE_LABELS[nextRole]}`, "info");
    },
    [notifyToast],
  );

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...patch }));
  }, []);

  const profileCompleteness = useMemo(() => calculateProfileCompleteness(profile), [profile]);

  const matchResults = useMemo(
    () => runProgrammeMatching(masterData.programmes, matcherSearchInput, profile, masterData),
    [masterData, matcherSearchInput, profile],
  );

  const setMatcherFilters = useCallback((patch: Partial<MatcherListFilters>) => {
    setMatcherFiltersState((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetMatcherFilters = useCallback(() => {
    setMatcherFiltersState(DEFAULT_MATCHER_FILTERS);
  }, []);

  const updateStudentProfile = useCallback(
    (next: StudentProfile, silent = false) => {
      const check = assertPermission(role, "edit_own_profile", masterData.rolePermissions);
      if (!check.ok) {
        notifyToast(check.error, "error");
        return;
      }
      const stamped: StudentProfile = { ...next, updatedAt: new Date().toISOString() };
      setProfile(stamped);
      setMatcherSearchInput(buildSearchInputFromProfile(stamped, masterData));

      // Flag saved simulations & loan calculations as requiring recalculation without overwriting
      setSimulations((prev) =>
        prev.map((s) =>
          s.status === "Calculation Unavailable"
            ? s
            : { ...s, status: "Requires Recalculation" },
        ),
      );
      setLoanCalculations((prev) =>
        prev.map((l) => ({ ...l, status: "Requires Recalculation" })),
      );

      if (!silent) {
        if (preferences.notifications.profileRecalc) {
          pushNotification(
            "Profile",
            "Profile updated — recalculation advised",
            "Your saved PR simulations and loan calculations have been flagged for review without overwriting previous assumptions.",
            "/pr-simulator/saved",
          );
        }
        appendLog("Updated Central Student Profile", "StudentProfile", stamped.id);
        notifyToast("Student profile saved and connected modules updated", "success");
      }
    },
    [appendLog, masterData, notifyToast, preferences.notifications.profileRecalc, pushNotification, role],
  );

  const toggleShortlist = useCallback(
    (programmeId: string, counsellorRecommended = false) => {
      const action: PermissionAction = counsellorRecommended
        ? "recommend_programmes"
        : "shortlist_programmes";
      const check = assertPermission(role, action, masterData.rolePermissions);
      if (!check.ok) {
        notifyToast(check.error, "error");
        return;
      }

      const prog = masterData.programmes.find((p) => p.id === programmeId);
      const exists = shortlist.some((s) => s.programmeId === programmeId);

      if (exists) {
        setShortlist((prev) => prev.filter((s) => s.programmeId !== programmeId));
        notifyToast(`Removed "${prog?.name ?? "Programme"}" from shortlist`, "info");
        appendLog("Removed programme from shortlist", "Shortlist", programmeId);
      } else {
        setShortlist((prev) => [
          {
            id: `sl-${Date.now()}`,
            programmeId,
            addedAt: new Date().toISOString().slice(0, 10),
            notes: counsellorRecommended ? "Recommended during counselling review." : "",
            counsellorRecommended,
          },
          ...prev,
        ]);
        pushNotification(
          "Programme",
          counsellorRecommended ? "Counsellor recommended a programme" : "Programme shortlisted",
          `${prog?.name ?? "Programme"} added to your shortlist.`,
          "/programme-matcher/shortlist",
          programmeId,
        );
        appendLog("Added programme to shortlist", "Shortlist", programmeId);
        notifyToast(`Added "${prog?.name ?? "Programme"}" to shortlist`, "success");
      }
    },
    [appendLog, masterData.programmes, masterData.rolePermissions, notifyToast, pushNotification, role, shortlist],
  );

  const updateShortlistNotes = useCallback((programmeId: string, notes: string) => {
    setShortlist((prev) =>
      prev.map((s) => (s.programmeId === programmeId ? { ...s, notes } : s)),
    );
  }, []);

  const toggleCompareProgramme = useCallback(
    (programmeId: string) => {
      setCompareProgrammeIds((prev) => {
        if (prev.includes(programmeId)) {
          return prev.filter((id) => id !== programmeId);
        }
        if (prev.length >= 3) {
          notifyToast("You can compare up to 3 programmes at a time. Remove one first.", "error");
          return prev;
        }
        return [...prev, programmeId];
      });
    },
    [notifyToast],
  );

  const removeCompareProgramme = useCallback((programmeId: string) => {
    setCompareProgrammeIds((prev) => prev.filter((id) => id !== programmeId));
  }, []);

  const transferToPrSimulator = useCallback(
    (programmeId: string) => {
      const prog = masterData.programmes.find((p) => p.id === programmeId);
      const draft = buildPrInputFromProfileAndProgramme(profile, masterData, prog);
      setPrDraftInput(draft);
    },
    [masterData, profile],
  );

  const transferToLoanCalculator = useCallback(
    (programmeId: string) => {
      const prog = masterData.programmes.find((p) => p.id === programmeId);
      const draft = buildLoanInputFromProfileAndProgramme(profile, masterData, prog);
      setLoanDraftInput(draft);
    },
    [masterData, profile],
  );

  const saveSimulation = useCallback(
    (input: PrSimulationInput, existingId?: string) => {
      const check = assertPermission(role, "run_pr_simulation", masterData.rolePermissions);
      if (!check.ok) {
        notifyToast(check.error, "error");
        return { ok: false, error: check.error };
      }
      const cleanName = input.scenarioName.trim();
      if (!cleanName) {
        return { ok: false, error: "Scenario name is required." };
      }
      const dup = simulations.some(
        (s) => s.id !== existingId && s.scenarioName.toLowerCase() === cleanName.toLowerCase(),
      );
      if (dup) {
        return { ok: false, error: `A scenario named "${cleanName}" already exists.` };
      }
      const record = runPrSimulation(input, profile, masterData, existingId);
      setSimulations((prev) => {
        const idx = prev.findIndex((s) => s.id === record.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...record, createdAt: prev[idx].createdAt, counsellorNotes: prev[idx].counsellorNotes };
          return copy;
        }
        return [record, ...prev];
      });
      setActiveSimulationId(record.id);
      if (preferences.notifications.simulationUpdates) {
        pushNotification(
          "Simulation",
          "PR simulation saved",
          `"${record.scenarioName}" (${record.supported && record.estimatedCrsScore !== null ? `Demo CRS ${record.estimatedCrsScore}` : record.status}) is now active on your dashboard.`,
          "/pr-simulator/results",
          record.id,
        );
      }
      appendLog("Saved PR simulation scenario", "PrSimulation", record.id);
      notifyToast(`Saved simulation "${record.scenarioName}"`, "success");
      return { ok: true, record };
    },
    [appendLog, masterData, notifyToast, preferences.notifications.simulationUpdates, profile, pushNotification, role, simulations],
  );

  const duplicateSimulation = useCallback(
    (id: string) => {
      const src = simulations.find((s) => s.id === id);
      if (!src) return;
      const copyName = `${src.scenarioName} (Copy)`;
      const rec = runPrSimulation(
        { ...src.input, scenarioName: copyName },
        profile,
        masterData,
      );
      setSimulations((prev) => [rec, ...prev]);
      notifyToast(`Duplicated "${src.scenarioName}"`, "success");
    },
    [masterData, notifyToast, profile, simulations],
  );

  const renameSimulation = useCallback(
    (id: string, name: string) => {
      const clean = name.trim();
      if (!clean) return { ok: false, error: "Scenario name cannot be empty." };
      if (simulations.some((s) => s.id !== id && s.scenarioName.toLowerCase() === clean.toLowerCase())) {
        return { ok: false, error: `A scenario named "${clean}" already exists.` };
      }
      setSimulations((prev) =>
        prev.map((s) =>
          s.id === id
            ? {
                ...s,
                scenarioName: clean,
                input: { ...s.input, scenarioName: clean },
                updatedAt: new Date().toISOString(),
              }
            : s,
        ),
      );
      notifyToast("Scenario renamed", "success");
      return { ok: true };
    },
    [notifyToast, simulations],
  );

  const recalculateSimulation = useCallback(
    (id: string) => {
      const src = simulations.find((s) => s.id === id);
      if (!src) return;
      const updated = runPrSimulation(src.input, profile, masterData, id);
      setSimulations((prev) =>
        prev.map((s) =>
          s.id === id
            ? {
                ...updated,
                createdAt: s.createdAt,
                counsellorNotes: s.counsellorNotes,
                flaggedMissingByCounsellor: s.flaggedMissingByCounsellor,
              }
            : s,
        ),
      );
      notifyToast(`Recalculated "${src.scenarioName}"`, "success");
    },
    [masterData, notifyToast, profile, simulations],
  );

  const deleteSimulation = useCallback(
    (id: string) => {
      setSimulations((prev) => {
        const next = prev.filter((s) => s.id !== id);
        if (activeSimulationId === id) {
          setActiveSimulationId(next[0]?.id ?? null);
        }
        return next;
      });
      setCompareSimulationIds((prev) => prev.filter((x) => x !== id));
      notifyToast("Saved simulation deleted", "info");
    },
    [activeSimulationId, notifyToast],
  );

  const toggleCompareSimulation = useCallback(
    (id: string) => {
      setCompareSimulationIds((prev) => {
        if (prev.includes(id)) return prev.filter((x) => x !== id);
        if (prev.length >= 3) {
          notifyToast("Compare up to 3 scenarios at a time.", "error");
          return prev;
        }
        return [...prev, id];
      });
    },
    [notifyToast],
  );

  const addCounsellorPrReview = useCallback(
    (id: string, note: string, flaggedMissing?: string) => {
      const check = assertPermission(role, "review_pr_simulation", masterData.rolePermissions);
      if (!check.ok) {
        notifyToast(check.error, "error");
        return;
      }
      setSimulations((prev) =>
        prev.map((s) =>
          s.id === id
            ? {
                ...s,
                counsellorNotes: note.trim() ? [...s.counsellorNotes, note.trim()] : s.counsellorNotes,
                flaggedMissingByCounsellor: flaggedMissing?.trim()
                  ? [...s.flaggedMissingByCounsellor, flaggedMissing.trim()]
                  : s.flaggedMissingByCounsellor,
              }
            : s,
        ),
      );
      pushNotification(
        "Simulation",
        "Immigration counsellor added review notes",
        "Review recommendations and flagged items on your PR pathway simulation.",
        "/pr-simulator/results",
        id,
      );
      notifyToast("Immigration review note saved", "success");
    },
    [masterData.rolePermissions, notifyToast, pushNotification, role],
  );

  const saveLoanCalculation = useCallback(
    (input: LoanCalculatorInput, existingId?: string) => {
      const check = assertPermission(role, "run_loan_calculator", masterData.rolePermissions);
      if (!check.ok) {
        notifyToast(check.error, "error");
        return { ok: false, error: check.error };
      }
      const issues = validateLoanInput(input);
      if (issues.length > 0) {
        return { ok: false, error: `${issues[0].message} ${issues[0].recovery}` };
      }
      const cleanName = input.calculationName.trim();
      const dup = loanCalculations.some(
        (l) => l.id !== existingId && l.calculationName.toLowerCase() === cleanName.toLowerCase(),
      );
      if (dup) {
        return { ok: false, error: `A calculation named "${cleanName}" already exists.` };
      }
      const record = buildLoanRecord(input, profile, masterData, existingId);
      setLoanCalculations((prev) => {
        const idx = prev.findIndex((l) => l.id === record.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...record, createdAt: prev[idx].createdAt, counsellorNotes: prev[idx].counsellorNotes };
          return copy;
        }
        return [record, ...prev];
      });
      setActiveLoanCalculationId(record.id);
      if (preferences.notifications.loanUpdates) {
        pushNotification(
          "Loan",
          "Education loan calculation updated",
          `"${record.calculationName}" saved and synced with your Dashboard Funding Progress.`,
          "/education-loan/results",
          record.id,
        );
      }
      appendLog("Saved education loan calculation", "LoanCalculation", record.id);
      notifyToast(`Saved "${record.calculationName}"`, "success");
      return { ok: true, record };
    },
    [appendLog, loanCalculations, masterData, notifyToast, preferences.notifications.loanUpdates, profile, pushNotification, role],
  );

  const duplicateLoanCalculation = useCallback(
    (id: string) => {
      const src = loanCalculations.find((l) => l.id === id);
      if (!src) return;
      const rec = buildLoanRecord(
        { ...src.input, calculationName: `${src.calculationName} (Copy)` },
        profile,
        masterData,
      );
      setLoanCalculations((prev) => [rec, ...prev]);
      notifyToast(`Duplicated "${src.calculationName}"`, "success");
    },
    [loanCalculations, masterData, notifyToast, profile],
  );

  const renameLoanCalculation = useCallback(
    (id: string, name: string) => {
      const clean = name.trim();
      if (!clean) return { ok: false, error: "Calculation name cannot be empty." };
      if (loanCalculations.some((l) => l.id !== id && l.calculationName.toLowerCase() === clean.toLowerCase())) {
        return { ok: false, error: `A calculation named "${clean}" already exists.` };
      }
      setLoanCalculations((prev) =>
        prev.map((l) =>
          l.id === id
            ? {
                ...l,
                calculationName: clean,
                input: { ...l.input, calculationName: clean },
                updatedAt: new Date().toISOString(),
              }
            : l,
        ),
      );
      notifyToast("Calculation renamed", "success");
      return { ok: true };
    },
    [loanCalculations, notifyToast],
  );

  const deleteLoanCalculation = useCallback(
    (id: string) => {
      setLoanCalculations((prev) => {
        const next = prev.filter((l) => l.id !== id);
        if (activeLoanCalculationId === id) {
          setActiveLoanCalculationId(next[0]?.id ?? null);
        }
        return next;
      });
      notifyToast("Saved calculation deleted", "info");
    },
    [activeLoanCalculationId, notifyToast],
  );

  const addCounsellorLoanReview = useCallback(
    (id: string, note: string) => {
      const check = assertPermission(role, "review_loan_calculation", masterData.rolePermissions);
      if (!check.ok) {
        notifyToast(check.error, "error");
        return;
      }
      if (!note.trim()) return;
      setLoanCalculations((prev) =>
        prev.map((l) =>
          l.id === id ? { ...l, counsellorNotes: [...l.counsellorNotes, note.trim()] } : l,
        ),
      );
      pushNotification(
        "Loan",
        "Financial counsellor reviewed your loan plan",
        "A new funding recommendation note was added to your loan calculation.",
        "/education-loan/results",
        id,
      );
      notifyToast("Financial review note added", "success");
    },
    [masterData.rolePermissions, notifyToast, pushNotification, role],
  );

  const openBookingModal = useCallback((preset: BookingModalPreset = {}) => {
    setBookingModalPreset(preset);
  }, []);

  const closeBookingModal = useCallback(() => {
    setBookingModalPreset(null);
  }, []);

  const bookConsultation = useCallback(
    (payload: {
      category: ConsultationCategory;
      counsellorId: string;
      slotId: string;
      preferredLanguage: string;
      meetingMode: ConsultationAppointment["meetingMode"];
      notes: string;
      relatedType?: "programme" | "simulation" | "loan";
      relatedRecordId?: string;
      relatedRecordLabel?: string;
    }) => {
      const check = assertPermission(role, "book_consultation", masterData.rolePermissions);
      if (!check.ok) {
        return { ok: false, error: check.error };
      }
      const slot = masterData.consultationSlots.find((s) => s.id === payload.slotId);
      if (!slot || slot.booked) {
        return { ok: false, error: "Selected slot is no longer available. Choose another open slot." };
      }
      const issues = validateAppointmentConflict(
        {
          counsellorId: payload.counsellorId,
          date: slot.date,
          startTime: slot.startTime,
          slotId: slot.id,
          category: payload.category,
        },
        consultations,
      );
      if (issues.length > 0) {
        return { ok: false, error: `${issues[0].message} ${issues[0].recovery}` };
      }

      const nowIso = new Date().toISOString().slice(0, 10);
      const appt: ConsultationAppointment = {
        id: `apt-${Date.now()}`,
        studentId: profile.id,
        studentName: profile.fullName,
        category: payload.category,
        counsellorId: payload.counsellorId,
        slotId: slot.id,
        preferredLanguage: payload.preferredLanguage || profile.preferredLanguage,
        relatedType: payload.relatedType,
        relatedRecordId: payload.relatedRecordId,
        relatedRecordLabel: payload.relatedRecordLabel,
        date: slot.date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        timezone: slot.timezone,
        meetingMode: payload.meetingMode,
        status: "Scheduled",
        notes: payload.notes,
        counsellorSummaryNotes: "",
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      setConsultations((prev) => [appt, ...prev]);
      setMasterData((prev) => ({
        ...prev,
        consultationSlots: prev.consultationSlots.map((s) =>
          s.id === slot.id ? { ...s, booked: true } : s,
        ),
      }));

      if (preferences.notifications.consultations) {
        pushNotification(
          "Consultation",
          `${payload.category} confirmed`,
          `Scheduled for ${slot.date} at ${slot.startTime} (${slot.timezone}).`,
          "/consultations",
          appt.id,
        );
      }
      appendLog("Booked consultation", "Consultation", appt.id);
      notifyToast("Consultation booked", "success");
      return { ok: true };
    },
    [appendLog, consultations, masterData.consultationSlots, masterData.rolePermissions, notifyToast, preferences.notifications.consultations, profile.fullName, profile.id, profile.preferredLanguage, pushNotification, role],
  );

  const rescheduleConsultation = useCallback(
    (appointmentId: string, newSlotId: string, newCounsellorId?: string) => {
      const existing = consultations.find((a) => a.id === appointmentId);
      const slot = masterData.consultationSlots.find((s) => s.id === newSlotId);
      if (!existing || !slot || slot.booked) {
        return { ok: false, error: "Selected slot is unavailable." };
      }
      const targetCounsellor = newCounsellorId ?? slot.counsellorId;
      const issues = validateAppointmentConflict(
        {
          id: appointmentId,
          counsellorId: targetCounsellor,
          date: slot.date,
          startTime: slot.startTime,
          slotId: slot.id,
          category: existing.category,
        },
        consultations,
      );
      if (issues.length > 0) {
        return { ok: false, error: `${issues[0].message} ${issues[0].recovery}` };
      }

      setMasterData((prev) => ({
        ...prev,
        consultationSlots: prev.consultationSlots.map((s) =>
          s.id === existing.slotId
            ? { ...s, booked: false }
            : s.id === slot.id
              ? { ...s, booked: true }
              : s,
        ),
      }));
      setConsultations((prev) =>
        prev.map((a) =>
          a.id === appointmentId
            ? {
                ...a,
                counsellorId: targetCounsellor,
                slotId: slot.id,
                date: slot.date,
                startTime: slot.startTime,
                endTime: slot.endTime,
                timezone: slot.timezone,
                status: "Rescheduled",
                updatedAt: new Date().toISOString().slice(0, 10),
              }
            : a,
        ),
      );
      pushNotification(
        "Consultation",
        "Appointment rescheduled",
        `Moved to ${slot.date} at ${slot.startTime}.`,
        "/consultations",
        appointmentId,
      );
      notifyToast("Consultation rescheduled", "success");
      return { ok: true };
    },
    [consultations, masterData.consultationSlots, notifyToast, pushNotification],
  );

  const cancelConsultation = useCallback(
    (appointmentId: string) => {
      const existing = consultations.find((a) => a.id === appointmentId);
      if (!existing) return;
      setMasterData((prev) => ({
        ...prev,
        consultationSlots: prev.consultationSlots.map((s) =>
          s.id === existing.slotId ? { ...s, booked: false } : s,
        ),
      }));
      setConsultations((prev) =>
        prev.map((a) =>
          a.id === appointmentId
            ? { ...a, status: "Cancelled", updatedAt: new Date().toISOString().slice(0, 10) }
            : a,
        ),
      );
      pushNotification(
        "Consultation",
        "Appointment cancelled",
        `${existing.category} on ${existing.date} was cancelled.`,
        "/consultations",
        appointmentId,
      );
      notifyToast("Appointment cancelled", "info");
    },
    [consultations, notifyToast, pushNotification],
  );

  const addCounsellorAppointmentNote = useCallback(
    (appointmentId: string, note: string, markCompleted = false) => {
      const check = assertPermission(role, "manage_appointments", masterData.rolePermissions);
      if (!check.ok) {
        notifyToast(check.error, "error");
        return;
      }
      setConsultations((prev) =>
        prev.map((a) =>
          a.id === appointmentId
            ? {
                ...a,
                counsellorSummaryNotes: note,
                status: markCompleted ? "Completed" : a.status,
                updatedAt: new Date().toISOString().slice(0, 10),
              }
            : a,
        ),
      );
      notifyToast("Counsellor summary updated", "success");
    },
    [masterData.rolePermissions, notifyToast, role],
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const triggerMasterRippleIfNeeded = useCallback(
    (key: MasterEntityKey) => {
      const feeOrLoanKeys: MasterEntityKey[] = [
        "tuitionFees",
        "livingExpenses",
        "exchangeRates",
        "scholarships",
      ];
      const immKeys: MasterEntityKey[] = ["immigrationRules", "crsRules", "programmes"];
      if (feeOrLoanKeys.includes(key)) {
        setLoanCalculations((prev) =>
          prev.map((l) => ({ ...l, status: "Requires Recalculation" })),
        );
        pushNotification(
          "System",
          "Master financial rules updated",
          "Tuition, living cost, or exchange rate master data changed. Saved loan calculations marked for review.",
          "/education-loan/saved",
        );
      }
      if (immKeys.includes(key)) {
        setSimulations((prev) =>
          prev.map((s) =>
            s.status === "Calculation Unavailable"
              ? s
              : { ...s, status: "Requires Recalculation" },
          ),
        );
        pushNotification(
          "System",
          "Immigration or programme master updated",
          "Saved PR simulations marked as Requires Recalculation while preserving prior assumptions.",
          "/pr-simulator/saved",
        );
      }
    },
    [pushNotification],
  );

  const addMasterRecord = useCallback(
    <K extends MasterEntityKey>(key: K, record: MasterDataStore[K][number]) => {
      const check = assertPermission(role, "manage_master_data", masterData.rolePermissions);
      if (!check.ok) return { ok: false, error: check.error };
      setMasterData((prev) => ({
        ...prev,
        [key]: [record, ...prev[key]],
      }));
      triggerMasterRippleIfNeeded(key);
      appendLog(`Added ${key} master record`, key, record.id);
      notifyToast(`Added record in ${key}`, "success");
      return { ok: true };
    },
    [appendLog, masterData.rolePermissions, notifyToast, role, triggerMasterRippleIfNeeded],
  );

  const updateMasterRecord = useCallback(
    <K extends MasterEntityKey>(key: K, record: MasterDataStore[K][number]) => {
      const check = assertPermission(role, "manage_master_data", masterData.rolePermissions);
      if (!check.ok) return { ok: false, error: check.error };
      setMasterData((prev) => ({
        ...prev,
        [key]: (prev[key] as MasterDataStore[K][number][]).map((item) =>
          item.id === record.id ? record : item,
        ),
      }));
      triggerMasterRippleIfNeeded(key);
      appendLog(`Updated ${key} master record`, key, record.id);
      notifyToast(`Updated record in ${key}`, "success");
      return { ok: true };
    },
    [appendLog, masterData.rolePermissions, notifyToast, role, triggerMasterRippleIfNeeded],
  );

  const toggleMasterRecordActive = useCallback(
    <K extends MasterEntityKey>(key: K, id: string) => {
      const check = assertPermission(role, "manage_master_data", masterData.rolePermissions);
      if (!check.ok) return { ok: false, error: check.error };
      setMasterData((prev) => ({
        ...prev,
        [key]: (prev[key] as MasterDataStore[K][number][]).map((item) =>
          item.id === id
            ? { ...item, active: !item.active, updatedAt: new Date().toISOString().slice(0, 10) }
            : item,
        ),
      }));
      triggerMasterRippleIfNeeded(key);
      appendLog(`Toggled active state on ${key}`, key, id);
      notifyToast("Master record status updated", "info");
      return { ok: true };
    },
    [appendLog, masterData.rolePermissions, notifyToast, role, triggerMasterRippleIfNeeded],
  );

  const deleteMasterRecord = useCallback(
    <K extends MasterEntityKey>(key: K, id: string) => {
      const check = assertPermission(role, "manage_master_data", masterData.rolePermissions);
      if (!check.ok) return { ok: false, error: check.error };
      const deps = checkMasterRecordDependencies(key, id, masterData);
      if (!deps.canDelete) {
        return {
          ok: false,
          error: `Cannot delete referenced record. Used by: ${deps.referencedBy.join(", ")}. Deactivate instead.`,
        };
      }
      setMasterData((prev) => ({
        ...prev,
        [key]: (prev[key] as MasterDataStore[K][number][]).filter((item) => item.id !== id),
      }));
      appendLog(`Deleted ${key} master record`, key, id);
      notifyToast("Master record deleted", "info");
      return { ok: true };
    },
    [appendLog, masterData, notifyToast, role],
  );

  const createTask = useCallback<CIPStoreValue["createTask"]>(
    (payload) => {
      const today = new Date().toISOString().slice(0, 10);
      const created: OmsTask = {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title: payload.title.trim(),
        subtitle: payload.subtitle?.trim() || "Action item",
        description: payload.description?.trim() || "No description provided.",
        assigneeId: payload.assigneeId || CURRENT_WORKSPACE_USER_ID,
        watcherIds: payload.watcherIds ?? [CURRENT_WORKSPACE_USER_ID],
        reporterId: CURRENT_WORKSPACE_USER_ID,
        project: payload.project || "Fall 2026 Admissions",
        section: payload.section || "Recently assigned",
        status: payload.status || "Active",
        priority: payload.priority || "Medium",
        startDate: payload.startDate || today,
        deadline: payload.deadline || "",
        progress: payload.status === "Completed" ? 100 : (payload.progress ?? 0),
        subtasks: payload.subtasks ?? [],
        dependsOnIds: payload.dependsOnIds ?? [],
        attachments: [],
        connectedModules: payload.connectedModules ?? [],
        comments: [],
        activityLog: [
          {
            id: `tact-${Date.now()}`,
            actorName: profile.fullName,
            action: "created this task",
            category: "update",
            timestamp: "Just now",
            unread: true,
          },
        ],
        approvalStatus: payload.status === "In Review" ? "Pending Review" : undefined,
        reviewStartedAt: payload.status === "In Review" ? new Date().toISOString() : undefined,
        calendarDayKey: payload.calendarDayKey,
        createdAt: today,
        updatedAt: today,
      };
      setTasks((prev) => [created, ...prev]);
      appendLog(`Created task "${created.title}"`, "task", created.id);
      notifyToast(`Task "${created.title}" created`, "success");
      return created;
    },
    [appendLog, notifyToast, profile.fullName],
  );

  const updateTask = useCallback<CIPStoreValue["updateTask"]>(
    (taskId, patch, activityAction) => {
      const today = new Date().toISOString().slice(0, 10);
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          const nextStatus = patch.status ?? t.status;
          const nextProgress =
            nextStatus === "Completed" ? 100 : (patch.progress ?? t.progress);
          const nextLog = activityAction
            ? [
                {
                  id: `tact-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                  actorName: profile.fullName,
                  action: activityAction,
                  category: "update" as const,
                  timestamp: "Just now",
                  unread: true,
                },
                ...t.activityLog,
              ]
            : t.activityLog;
          return {
            ...t,
            ...patch,
            status: nextStatus,
            progress: nextProgress,
            approvalStatus:
              nextStatus === "In Review"
                ? "Pending Review"
                : patch.approvalStatus !== undefined
                  ? patch.approvalStatus
                  : t.approvalStatus,
            reviewStartedAt:
              nextStatus === "In Review" && !t.reviewStartedAt
                ? new Date().toISOString()
                : t.reviewStartedAt,
            activityLog: nextLog,
            updatedAt: today,
          };
        }),
      );
      appendLog(activityAction ?? "Updated task", "task", taskId);
    },
    [appendLog, profile.fullName],
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      setTasks((prev) =>
        prev
          .filter((t) => t.id !== taskId)
          .map((t) => ({
            ...t,
            dependsOnIds: t.dependsOnIds.filter((d) => d !== taskId),
          })),
      );
      appendLog("Deleted task", "task", taskId);
      notifyToast("Task deleted", "info");
    },
    [appendLog, notifyToast],
  );

  const toggleTaskComplete = useCallback(
    (taskId: string) => {
      const today = new Date().toISOString().slice(0, 10);
      let completedTitle = "";
      let becameDone = false;
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          const nextDone = t.status !== "Completed";
          completedTitle = t.title;
          becameDone = nextDone;
          return {
            ...t,
            status: nextDone ? "Completed" : "Active",
            progress: nextDone ? 100 : Math.min(t.progress, 75),
            approvalStatus: nextDone && t.approvalStatus === "Pending Review" ? "Approved" : t.approvalStatus,
            activityLog: [
              {
                id: `tact-${Date.now()}`,
                actorName: profile.fullName,
                action: nextDone ? "marked task Completed" : "reopened task",
                category: "status",
                timestamp: "Just now",
              },
              ...t.activityLog,
            ],
            updatedAt: today,
          };
        }),
      );
      if (completedTitle) {
        notifyToast(
          becameDone ? `"${completedTitle}" marked complete` : `"${completedTitle}" reopened`,
          "success",
        );
      }
    },
    [notifyToast, profile.fullName],
  );

  const toggleSubtaskComplete = useCallback((taskId: string, subtaskId: string) => {
    const toggleRecursive = (items: TaskSubtask[]): TaskSubtask[] =>
      items.map((s) =>
        s.id === subtaskId
          ? { ...s, completed: !s.completed }
          : s.subtasks
            ? { ...s, subtasks: toggleRecursive(s.subtasks) }
            : s,
      );
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const nextSubs = toggleRecursive(t.subtasks);
        const doneCount = nextSubs.filter((s) => s.completed).length;
        const nextProgress = nextSubs.length > 0 ? Math.round((doneCount / nextSubs.length) * 100) : t.progress;
        return { ...t, subtasks: nextSubs, progress: nextProgress };
      }),
    );
  }, []);

  const addSubtask = useCallback((taskId: string, title: string) => {
    if (!title.trim()) return;
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const nextSubs = [
          ...t.subtasks,
          {
            id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            title: title.trim(),
            completed: false,
            assigneeId: t.assigneeId,
          },
        ];
        const doneCount = nextSubs.filter((s) => s.completed).length;
        const nextProgress = Math.round((doneCount / nextSubs.length) * 100);
        return {
          ...t,
          subtasks: nextSubs,
          progress: nextProgress,
          activityLog: [
            {
              id: `tact-${Date.now()}`,
              actorName: "Workspace",
              action: `added subtask "${title.trim()}"`,
              category: "update",
              timestamp: "Just now",
            },
            ...t.activityLog,
          ],
        };
      }),
    );
  }, []);

  const addTaskComment = useCallback(
    (taskId: string, text: string, isRevisionRequest = false) => {
      if (!text.trim()) return;
      const nowLabel = new Date().toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                comments: [
                  ...t.comments,
                  {
                    id: `tc-${Date.now()}`,
                    authorId: CURRENT_WORKSPACE_USER_ID,
                    authorName: profile.fullName,
                    authorTint: profile.photoTint,
                    text: text.trim(),
                    createdAt: nowLabel,
                    isRevisionRequest,
                  },
                ],
                activityLog: [
                  {
                    id: `tact-${Date.now()}`,
                    actorName: profile.fullName,
                    action: isRevisionRequest ? "requested revision in comments" : "commented on task",
                    category: "comment",
                    timestamp: "Just now",
                  },
                  ...t.activityLog,
                ],
              }
            : t,
        ),
      );
    },
    [profile.fullName, profile.photoTint],
  );

  const addTaskDependency = useCallback(
    (blockerId: string, targetTaskId: string) => {
      if (blockerId === targetTaskId) {
        return { ok: false, error: "A task cannot depend on itself." };
      }
      const target = tasks.find((t) => t.id === targetTaskId);
      if (target?.dependsOnIds.includes(blockerId)) {
        return { ok: false, error: "Dependency link already exists." };
      }
      if (wouldCreateDependencyCycle(tasks, blockerId, targetTaskId)) {
        return { ok: false, error: "Cannot add dependency: circular chain detected." };
      }
      const blockerTitle = tasks.find((t) => t.id === blockerId)?.title ?? blockerId;
      setTasks((prev) =>
        prev.map((t) =>
          t.id === targetTaskId
            ? {
                ...t,
                dependsOnIds: [...t.dependsOnIds, blockerId],
                activityLog: [
                  {
                    id: `tact-${Date.now()}`,
                    actorName: profile.fullName,
                    action: `added dependency "${blockerTitle}"`,
                    category: "dependency",
                    timestamp: "Just now",
                  },
                  ...t.activityLog,
                ],
              }
            : t,
        ),
      );
      notifyToast("Dependency connection created", "success");
      return { ok: true };
    },
    [notifyToast, profile.fullName, tasks],
  );

  const removeTaskDependency = useCallback(
    (blockerId: string, targetTaskId: string) => {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === targetTaskId
            ? {
                ...t,
                dependsOnIds: t.dependsOnIds.filter((d) => d !== blockerId),
                activityLog: [
                  {
                    id: `tact-${Date.now()}`,
                    actorName: profile.fullName,
                    action: "removed a task dependency",
                    category: "dependency",
                    timestamp: "Just now",
                  },
                  ...t.activityLog,
                ],
              }
            : t,
        ),
      );
      notifyToast("Dependency removed", "info");
    },
    [notifyToast, profile.fullName],
  );

  const approveTask = useCallback(
    (taskId: string) => {
      const nowIso = new Date().toISOString();
      const target = tasks.find((t) => t.id === taskId);
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: "Completed",
                progress: 100,
                approvalStatus: "Approved",
                reviewCompletedAt: nowIso,
                activityLog: [
                  {
                    id: `tact-${Date.now()}`,
                    actorName: ROLE_LABELS[role],
                    action: "approved task submission",
                    category: "status",
                    timestamp: "Just now",
                  },
                  ...t.activityLog,
                ],
                updatedAt: nowIso.slice(0, 10),
              }
            : t,
        ),
      );
      if (target) {
        pushNotification(
          "Task",
          "Task approved",
          `"${target.title}" was approved and marked complete.`,
          "/tasks/approvals",
          taskId,
        );
      }
      notifyToast("Task approved successfully", "success");
    },
    [notifyToast, pushNotification, role, tasks],
  );

  const requestTaskRevision = useCallback(
    (taskId: string, notes: string) => {
      const cleanNotes = notes.trim() || "Please review deliverables and update details.";
      const nowIso = new Date().toISOString();
      const target = tasks.find((t) => t.id === taskId);
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: "Active",
                approvalStatus: "Revision Requested",
                revisionNotes: cleanNotes,
                reviewCompletedAt: nowIso,
                comments: [
                  ...t.comments,
                  {
                    id: `tc-${Date.now()}`,
                    authorId: CURRENT_WORKSPACE_USER_ID,
                    authorName: ROLE_LABELS[role],
                    authorTint: "#fde8c8",
                    text: `[Revision Requested]: ${cleanNotes}`,
                    createdAt: "Just now",
                    isRevisionRequest: true,
                  },
                ],
                activityLog: [
                  {
                    id: `tact-${Date.now()}`,
                    actorName: ROLE_LABELS[role],
                    action: "requested revision",
                    category: "comment",
                    timestamp: "Just now",
                  },
                  ...t.activityLog,
                ],
                updatedAt: nowIso.slice(0, 10),
              }
            : t,
        ),
      );
      if (target) {
        pushNotification(
          "Task",
          "Revision requested",
          `"${target.title}": ${cleanNotes}`,
          "/tasks/approvals",
          taskId,
        );
      }
      notifyToast("Revision requested", "info");
    },
    [notifyToast, pushNotification, role, tasks],
  );

  const createChannel = useCallback<CIPStoreValue["createChannel"]>(
    ({ name, description, type = "PUBLIC" }) => {
      const formatted = name.trim().toLowerCase().replace(/^#/, "").replace(/\s+/g, "-");
      const created: ChatChannel = {
        id: `ch-${Date.now()}`,
        name: formatted || "new-channel",
        type,
        description: description?.trim() || "Cohort collaboration channel",
        memberIds: [CURRENT_WORKSPACE_USER_ID, "tm-ashwini"],
        unreadCount: 0,
        mutedUntil: null,
        disappearingTimer: null,
        moderation: {
          slowModeSeconds: 0,
          allowExternalLinks: true,
          requireThreadReplies: false,
          mutedMemberIds: [],
        },
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setChatChannels((prev) => [...prev, created]);
      notifyToast(`Channel #${created.name} created`, "success");
      return created;
    },
    [notifyToast],
  );

  const updateChannel = useCallback<CIPStoreValue["updateChannel"]>(
    (channelId, patch) => {
      setChatChannels((prev) =>
        prev.map((c) => {
          if (c.id !== channelId) return c;
          const { moderation, ...rest } = patch;
          return {
            ...c,
            ...rest,
            moderation: moderation ? { ...c.moderation, ...moderation } : c.moderation,
          };
        }),
      );
    },
    [],
  );

  const addChannelMembers = useCallback(
    (channelId: string, memberIds: string[]) => {
      setChatChannels((prev) =>
        prev.map((c) =>
          c.id === channelId
            ? { ...c, memberIds: Array.from(new Set([...c.memberIds, ...memberIds])) }
            : c,
        ),
      );
      notifyToast("Channel members updated", "success");
    },
    [notifyToast],
  );

  const leaveChannel = useCallback(
    (channelId: string) => {
      setChatChannels((prev) => prev.filter((c) => c.id !== channelId));
      notifyToast("Left channel", "info");
    },
    [notifyToast],
  );

  const muteChannel = useCallback(
    (channelId: string, duration: ChatChannel["mutedUntil"]) => {
      setChatChannels((prev) =>
        prev.map((c) => (c.id === channelId ? { ...c, mutedUntil: duration } : c)),
      );
      notifyToast(duration ? `Muted notifications (${duration})` : "Notifications unmuted", "info");
    },
    [notifyToast],
  );

  const markChannelRead = useCallback((channelId: string) => {
    setChatChannels((prev) =>
      prev.map((c) => (c.id === channelId && c.unreadCount > 0 ? { ...c, unreadCount: 0 } : c)),
    );
  }, []);

  const markChannelUnread = useCallback(
    (channelId: string) => {
      setChatChannels((prev) =>
        prev.map((c) => (c.id === channelId ? { ...c, unreadCount: Math.max(1, c.unreadCount) } : c)),
      );
      notifyToast("Marked as unread", "info");
    },
    [notifyToast],
  );

  const startOrOpenDm = useCallback(
    (memberId: string): ChatChannel | null => {
      const member = TEAM_MEMBERS.find((m) => m.id === memberId);
      if (!member || memberId === CURRENT_WORKSPACE_USER_ID) return null;
      const existing = chatChannels.find(
        (c) => c.type === "DM" && c.memberIds.includes(memberId),
      );
      if (existing) return existing;
      const created: ChatChannel = {
        id: `dm-${memberId}-${Date.now()}`,
        name: member.name,
        type: "DM",
        description: `${member.role} — ${member.department}`,
        memberIds: [CURRENT_WORKSPACE_USER_ID, memberId],
        unreadCount: 0,
        mutedUntil: null,
        disappearingTimer: null,
        moderation: {
          slowModeSeconds: 0,
          allowExternalLinks: true,
          requireThreadReplies: false,
          mutedMemberIds: [],
        },
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setChatChannels((prev) => [...prev, created]);
      return created;
    },
    [chatChannels],
  );

  const sendChatMessage = useCallback<CIPStoreValue["sendChatMessage"]>(
    (channelId, { text, attachments }) => {
      if (!text.trim() && (!attachments || attachments.length === 0)) return;
      const msg: ChatMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        channelId,
        senderId: CURRENT_WORKSPACE_USER_ID,
        senderName: profile.fullName,
        senderTint: profile.photoTint,
        text: text.trim(),
        createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        reactions: [],
        attachments: attachments ?? [],
        starredByIds: [],
        pinned: false,
        replies: [],
      };
      setChatMessages((prev) => [...prev, msg]);
      setChatChannels((prev) =>
        prev.map((c) => (c.id === channelId ? { ...c, unreadCount: 0 } : c)),
      );
    },
    [profile.fullName, profile.photoTint],
  );

  const deleteChatMessage = useCallback(
    (messageId: string) => {
      setChatMessages((prev) => prev.filter((m) => m.id !== messageId));
      notifyToast("Message deleted", "info");
    },
    [notifyToast],
  );

  const deleteChatMessages = useCallback(
    (messageIds: string[]) => {
      const set = new Set(messageIds);
      setChatMessages((prev) => prev.filter((m) => !set.has(m.id)));
      notifyToast(`Deleted ${messageIds.length} messages`, "info");
    },
    [notifyToast],
  );

  const clearChannelMessages = useCallback(
    (channelId: string) => {
      setChatMessages((prev) => prev.filter((m) => m.channelId !== channelId));
      notifyToast("Conversation cleared", "info");
    },
    [notifyToast],
  );

  const toggleMessageReaction = useCallback((messageId: string, emoji: string) => {
    setChatMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId) return m;
        const existing = m.reactions.find((r) => r.emoji === emoji);
        if (!existing) {
          return {
            ...m,
            reactions: [...m.reactions, { emoji, userIds: [CURRENT_WORKSPACE_USER_ID] }],
          };
        }
        const hasReacted = existing.userIds.includes(CURRENT_WORKSPACE_USER_ID);
        const nextUserIds = hasReacted
          ? existing.userIds.filter((id) => id !== CURRENT_WORKSPACE_USER_ID)
          : [...existing.userIds, CURRENT_WORKSPACE_USER_ID];
        return {
          ...m,
          reactions:
            nextUserIds.length === 0
              ? m.reactions.filter((r) => r.emoji !== emoji)
              : m.reactions.map((r) => (r.emoji === emoji ? { ...r, userIds: nextUserIds } : r)),
        };
      }),
    );
  }, []);

  const toggleStarMessage = useCallback((messageId: string) => {
    setChatMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId) return m;
        const starred = m.starredByIds.includes(CURRENT_WORKSPACE_USER_ID);
        return {
          ...m,
          starredByIds: starred
            ? m.starredByIds.filter((id) => id !== CURRENT_WORKSPACE_USER_ID)
            : [...m.starredByIds, CURRENT_WORKSPACE_USER_ID],
        };
      }),
    );
  }, []);

  const starMessages = useCallback(
    (messageIds: string[]) => {
      const set = new Set(messageIds);
      setChatMessages((prev) =>
        prev.map((m) =>
          set.has(m.id) && !m.starredByIds.includes(CURRENT_WORKSPACE_USER_ID)
            ? { ...m, starredByIds: [...m.starredByIds, CURRENT_WORKSPACE_USER_ID] }
            : m,
        ),
      );
      notifyToast(`Starred ${messageIds.length} messages`, "success");
    },
    [notifyToast],
  );

  const togglePinMessage = useCallback(
    (messageId: string) => {
      setChatMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, pinned: !m.pinned } : m)),
      );
      notifyToast("Pinned status updated", "info");
    },
    [notifyToast],
  );

  const toggleEmbeddedChatTask = useCallback((messageId: string, embeddedTaskId: string) => {
    setChatMessages((prev) =>
      prev.map((m) =>
        m.id === messageId && m.embeddedTasks
          ? {
              ...m,
              embeddedTasks: m.embeddedTasks.map((et) =>
                et.id === embeddedTaskId ? { ...et, done: !et.done } : et,
              ),
            }
          : m,
      ),
    );
  }, []);

  const addThreadReply = useCallback(
    (messageId: string, text: string) => {
      if (!text.trim()) return;
      setChatMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? {
                ...m,
                replies: [
                  ...m.replies,
                  {
                    id: `rep-${Date.now()}`,
                    senderId: CURRENT_WORKSPACE_USER_ID,
                    senderName: profile.fullName,
                    senderTint: profile.photoTint,
                    text: text.trim(),
                    createdAt: new Date().toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    }),
                    reactions: [],
                  },
                ],
              }
            : m,
        ),
      );
    },
    [profile.fullName, profile.photoTint],
  );

  const toggleThreadReplyReaction = useCallback(
    (messageId: string, replyId: string, emoji: string) => {
      setChatMessages((prev) =>
        prev.map((m) => {
          if (m.id !== messageId) return m;
          return {
            ...m,
            replies: m.replies.map((rep) => {
              if (rep.id !== replyId) return rep;
              const existing = rep.reactions.find((r) => r.emoji === emoji);
              if (!existing) {
                return {
                  ...rep,
                  reactions: [...rep.reactions, { emoji, userIds: [CURRENT_WORKSPACE_USER_ID] }],
                };
              }
              const hasReacted = existing.userIds.includes(CURRENT_WORKSPACE_USER_ID);
              const nextUsers = hasReacted
                ? existing.userIds.filter((id) => id !== CURRENT_WORKSPACE_USER_ID)
                : [...existing.userIds, CURRENT_WORKSPACE_USER_ID];
              return {
                ...rep,
                reactions:
                  nextUsers.length === 0
                    ? rep.reactions.filter((r) => r.emoji !== emoji)
                    : rep.reactions.map((r) =>
                        r.emoji === emoji ? { ...r, userIds: nextUsers } : r,
                      ),
              };
            }),
          };
        }),
      );
    },
    [],
  );

  const forwardChatMessage = useCallback(
    (messageId: string, targetChannelId: string) => {
      const original = chatMessages.find((m) => m.id === messageId);
      const sourceChannel = chatChannels.find((c) => c.id === original?.channelId);
      const targetChannel = chatChannels.find((c) => c.id === targetChannelId);
      if (!original || !targetChannel) return;
      const forwarded: ChatMessage = {
        id: `msg-${Date.now()}`,
        channelId: targetChannelId,
        senderId: CURRENT_WORKSPACE_USER_ID,
        senderName: profile.fullName,
        senderTint: profile.photoTint,
        text: original.text,
        createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        reactions: [],
        attachments: original.attachments,
        starredByIds: [],
        pinned: false,
        replies: [],
        forwardedFrom: sourceChannel
          ? sourceChannel.type === "DM"
            ? sourceChannel.name
            : `#${sourceChannel.name}`
          : "Chat",
      };
      setChatMessages((prev) => [...prev, forwarded]);
      notifyToast(
        `Forwarded message to ${targetChannel.type === "DM" ? targetChannel.name : `#${targetChannel.name}`}`,
        "success",
      );
    },
    [chatChannels, chatMessages, notifyToast, profile.fullName, profile.photoTint],
  );

  const createAnnouncement = useCallback<CIPStoreValue["createAnnouncement"]>(
    (payload) => {
      const created: AnnouncementRecord = {
        id: `ann-${Date.now()}`,
        title: payload.title.trim(),
        content: payload.content.trim(),
        priority: payload.priority,
        category: payload.category,
        audience: payload.audience,
        authorId: CURRENT_WORKSPACE_USER_ID,
        authorName: profile.fullName,
        authorRole: ROLE_LABELS[role],
        authorTint: profile.photoTint,
        dateLabel: "Just now",
        timestamp: Date.now(),
        pinned: Boolean(payload.pinned),
        metaLabel: payload.audience,
        acknowledgedByIds: [],
      };
      setAnnouncements((prev) => [created, ...prev]);
      pushNotification(
        "Communication",
        "New announcement published",
        `${created.title} (${created.audience})`,
        "/announcements",
        created.id,
      );
      notifyToast(`Published "${created.title}"`, "success");
      return created;
    },
    [notifyToast, profile.fullName, profile.photoTint, pushNotification, role],
  );

  const updateAnnouncement = useCallback(
    (id: string, patch: Partial<AnnouncementRecord>) => {
      setAnnouncements((prev) =>
        prev.map((a) =>
          a.id === id ? { ...a, ...patch, dateLabel: "Edited just now" } : a,
        ),
      );
      notifyToast("Announcement updated", "success");
    },
    [notifyToast],
  );

  const togglePinAnnouncement = useCallback(
    (id: string) => {
      setAnnouncements((prev) =>
        prev.map((a) => (a.id === id ? { ...a, pinned: !a.pinned } : a)),
      );
      notifyToast("Announcement pin status updated", "info");
    },
    [notifyToast],
  );

  const deleteAnnouncement = useCallback(
    (id: string) => {
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      notifyToast("Announcement deleted", "info");
    },
    [notifyToast],
  );

  const toggleAcknowledgeAnnouncement = useCallback((id: string) => {
    setAnnouncements((prev) =>
      prev.map((a) => {
        if (a.id !== id) return a;
        const has = a.acknowledgedByIds.includes(CURRENT_WORKSPACE_USER_ID);
        return {
          ...a,
          acknowledgedByIds: has
            ? a.acknowledgedByIds.filter((x) => x !== CURRENT_WORKSPACE_USER_ID)
            : [...a.acknowledgedByIds, CURRENT_WORKSPACE_USER_ID],
        };
      }),
    );
  }, []);

  const resetDemoData = useCallback(() => {
    clearPersistedDemoState();
    const freshMaster = createInitialMasterData();
    setRoleState("student");
    setPreferences(DEFAULT_PREFERENCES);
    setMasterData(freshMaster);
    setProfile(INITIAL_STUDENT_PROFILE);
    setMatcherSearchInput(buildSearchInputFromProfile(INITIAL_STUDENT_PROFILE, freshMaster));
    setMatcherFiltersState(DEFAULT_MATCHER_FILTERS);
    setShortlist(INITIAL_SHORTLIST);
    setCompareProgrammeIds(["prog-1", "prog-2"]);
    setSimulations(createSeedSimulations(INITIAL_STUDENT_PROFILE, freshMaster));
    setActiveSimulationId("sim-1");
    setCompareSimulationIds(["sim-1", "sim-2"]);
    setPrDraftInput(null);
    setLoanCalculations(createSeedLoans(INITIAL_STUDENT_PROFILE, freshMaster));
    setActiveLoanCalculationId("loan-1");
    setLoanDraftInput(null);
    setConsultations(INITIAL_CONSULTATIONS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setActivityLogs(INITIAL_ACTIVITY_LOGS);
    setTasks(INITIAL_TASKS);
    setTaskViewMode("list");
    setChatChannels(INITIAL_CHAT_CHANNELS);
    setChatMessages(INITIAL_CHAT_MESSAGES);
    setAnnouncements(INITIAL_ANNOUNCEMENTS);
    notifyToast("Demo data restored to defaults", "success");
  }, [notifyToast]);

  const value: CIPStoreValue = {
    hydrated,
    role,
    setRole,
    can,
    preferences,
    updatePreferences,
    masterData,
    profile,
    profileCompleteness,
    matcherSearchInput,
    setMatcherSearchInput,
    matcherFilters,
    setMatcherFilters,
    resetMatcherFilters,
    matchResults,
    shortlist,
    compareProgrammeIds,
    toggleShortlist,
    updateShortlistNotes,
    toggleCompareProgramme,
    removeCompareProgramme,
    simulations,
    activeSimulationId,
    compareSimulationIds,
    prDraftInput,
    setPrDraftInput,
    transferToPrSimulator,
    saveSimulation,
    duplicateSimulation,
    renameSimulation,
    recalculateSimulation,
    deleteSimulation,
    setActiveSimulation: setActiveSimulationId,
    toggleCompareSimulation,
    addCounsellorPrReview,
    loanCalculations,
    activeLoanCalculationId,
    loanDraftInput,
    setLoanDraftInput,
    transferToLoanCalculator,
    saveLoanCalculation,
    duplicateLoanCalculation,
    renameLoanCalculation,
    deleteLoanCalculation,
    setActiveLoanCalculation: setActiveLoanCalculationId,
    addCounsellorLoanReview,
    consultations,
    bookingModalPreset,
    openBookingModal,
    closeBookingModal,
    bookConsultation,
    rescheduleConsultation,
    cancelConsultation,
    addCounsellorAppointmentNote,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    activityLogs,
    updateStudentProfile,
    addMasterRecord,
    updateMasterRecord,
    toggleMasterRecordActive,
    deleteMasterRecord,
    globalSearchOpen,
    setGlobalSearchOpen,
    toast,
    notifyToast,
    resetDemoData,
    teamMembers: TEAM_MEMBERS,
    tasks,
    taskViewMode,
    setTaskViewMode,
    taskVisibleColumns,
    setTaskVisibleColumns,
    createTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    toggleSubtaskComplete,
    addSubtask,
    addTaskComment,
    addTaskDependency,
    removeTaskDependency,
    approveTask,
    requestTaskRevision,
    chatChannels,
    chatMessages,
    quickChatOpen,
    setQuickChatOpen,
    createChannel,
    updateChannel,
    addChannelMembers,
    leaveChannel,
    muteChannel,
    markChannelRead,
    markChannelUnread,
    startOrOpenDm,
    sendChatMessage,
    deleteChatMessage,
    deleteChatMessages,
    clearChannelMessages,
    toggleMessageReaction,
    toggleStarMessage,
    starMessages,
    togglePinMessage,
    toggleEmbeddedChatTask,
    addThreadReply,
    toggleThreadReplyReaction,
    forwardChatMessage,
    announcements,
    createAnnouncement,
    updateAnnouncement,
    togglePinAnnouncement,
    deleteAnnouncement,
    toggleAcknowledgeAnnouncement,
  };

  return <CIPStoreContext.Provider value={value}>{children}</CIPStoreContext.Provider>;
}

export function useCIPStore(): CIPStoreValue {
  const ctx = useContext(CIPStoreContext);
  if (!ctx) {
    throw new Error("useCIPStore must be used inside CIPStoreProvider");
  }
  return ctx;
}
