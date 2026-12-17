import type { PermissionAction, UserRole } from "@/types/cip";

export interface NavSubItem {
  id: string;
  label: string;
  href: string;
}

export interface NavGroupItem {
  id: string;
  label: string;
  href?: string;
  iconKey:
    | "dashboard"
    | "matcher"
    | "pr"
    | "loan"
    | "tasks"
    | "communication"
    | "profile"
    | "consultations"
    | "notifications"
    | "settings"
    | "help"
    | "admin";
  adminOnly?: boolean;
  children?: NavSubItem[];
}

export const MAIN_NAV: NavGroupItem[] = [
  { id: "dashboard", label: "Dashboard", href: "/", iconKey: "dashboard" },
  {
    id: "programme-matcher",
    label: "Programme Matcher",
    iconKey: "matcher",
    children: [
      { id: "pm-find", label: "Find Programmes", href: "/programme-matcher/find" },
      { id: "pm-matches", label: "Matched Programmes", href: "/programme-matcher/matches" },
      { id: "pm-compare", label: "Compare Programmes", href: "/programme-matcher/compare" },
      { id: "pm-shortlist", label: "My Shortlist", href: "/programme-matcher/shortlist" },
    ],
  },
  {
    id: "pr-simulator",
    label: "PR Pathway Simulator",
    iconKey: "pr",
    children: [
      { id: "pr-new", label: "New Simulation", href: "/pr-simulator/new" },
      { id: "pr-results", label: "Simulation Results", href: "/pr-simulator/results" },
      { id: "pr-compare", label: "Compare Scenarios", href: "/pr-simulator/compare" },
      { id: "pr-saved", label: "Saved Scenarios", href: "/pr-simulator/saved" },
    ],
  },
  {
    id: "education-loan",
    label: "Education Loan",
    iconKey: "loan",
    children: [
      { id: "loan-calc", label: "Loan Calculator", href: "/education-loan/calculator" },
      { id: "loan-ready", label: "Loan Readiness", href: "/education-loan/readiness" },
      { id: "loan-lenders", label: "Compare Lenders", href: "/education-loan/lenders" },
      { id: "loan-saved", label: "Saved Calculations", href: "/education-loan/saved" },
    ],
  },
  {
    id: "tasks",
    label: "Tasks",
    iconKey: "tasks",
    children: [
      { id: "tasks-list", label: "Global Tasks", href: "/tasks/list" },
      { id: "tasks-approvals", label: "Task Approvals", href: "/tasks/approvals" },
      { id: "tasks-dependencies", label: "Task Dependencies", href: "/tasks/dependencies" },
    ],
  },
  {
    id: "communication",
    label: "Communication",
    iconKey: "communication",
    children: [
      { id: "comm-chat", label: "Messages & Channels", href: "/chat" },
      { id: "comm-announcements", label: "Announcements", href: "/announcements" },
    ],
  },
];

export const GENERAL_NAV: NavGroupItem[] = [
  { id: "consultations", label: "My Consultations", href: "/consultations", iconKey: "consultations" },
  { id: "settings", label: "Settings", href: "/settings", iconKey: "settings" },
];

export const ADMIN_NAV: NavGroupItem[] = [
  {
    id: "master-data",
    label: "Master Data Management",
    href: "/admin/master-data",
    iconKey: "admin",
    adminOnly: true,
  },
];

export const MATCH_WEIGHTS = {
  academic: 30,
  language: 20,
  budget: 20,
  preferences: 15,
  experience: 10,
  intake: 5,
} as const;

export const ACCENT_OPTIONS = [
  { id: "#1d7347", label: "CIP Forest", hex: "#1d7347" },
  { id: "#1f4fa8", label: "Ocean", hex: "#1f4fa8" },
  { id: "#0f766e", label: "Teal", hex: "#0f766e" },
  { id: "#b1491d", label: "Ember", hex: "#b1491d" },
];

export const TIMEZONE_OPTIONS = [
  "Asia/Kolkata (GMT+5:30)",
  "America/Toronto (GMT-5:00)",
  "Europe/London (GMT+0:00)",
  "Australia/Melbourne (GMT+10:00)",
  "Asia/Singapore (GMT+8:00)",
];

export const ROLE_LABELS: Record<UserRole, string> = {
  student: "International Student",
  education_counsellor: "Education Counsellor",
  immigration_counsellor: "Immigration Counsellor",
  financial_counsellor: "Financial Counsellor",
  admin: "Administrator",
};

export const ROLE_PERMISSIONS_MAP: Record<UserRole, PermissionAction[]> = {
  student: [
    "view_own_profile",
    "edit_own_profile",
    "shortlist_programmes",
    "run_pr_simulation",
    "run_loan_calculator",
    "book_consultation",
    "export_reports",
  ],
  education_counsellor: [
    "view_assigned_students",
    "review_academics",
    "recommend_programmes",
    "manage_appointments",
    "export_reports",
  ],
  immigration_counsellor: [
    "view_assigned_students",
    "review_pr_simulation",
    "flag_missing_info",
    "manage_appointments",
    "export_reports",
  ],
  financial_counsellor: [
    "view_assigned_students",
    "review_loan_calculation",
    "manage_appointments",
    "export_reports",
    "view_sensitive_financials",
  ],
  admin: [
    "view_own_profile",
    "edit_own_profile",
    "view_assigned_students",
    "review_academics",
    "recommend_programmes",
    "shortlist_programmes",
    "run_pr_simulation",
    "review_pr_simulation",
    "flag_missing_info",
    "run_loan_calculator",
    "review_loan_calculation",
    "book_consultation",
    "manage_appointments",
    "export_reports",
    "manage_master_data",
    "manage_roles",
    "view_activity_logs",
    "view_sensitive_financials",
  ],
};
