"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  Bell,
  CalendarDays,
  Calculator,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Database,
  GraduationCap,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { ADMIN_NAV, GENERAL_NAV, MAIN_NAV, ROLE_LABELS, type NavGroupItem } from "@/constants/cip";
import { ConsultationBookingModal } from "@/components/shared/booking-modal";
import { GlobalSearchModal } from "@/components/shared/global-search-modal";
import {
  LOCKED_SIDEBAR_MODULES,
  UnlockContactModal,
} from "@/components/shared/unlock-contact-modal";
import { QuickChatDrawer } from "@/features/communication/quick-chat-drawer";
import { Avatar, CipLogo, ConfirmDialog, E_IN, E_OUT, SelectInput } from "@/components/shared/ui-kit";
import { cn } from "@/lib/utils";
import { useCIPStore } from "@/store/cip-store";
import type { UserRole } from "@/types/cip";

const ICON_MAP: Record<NavGroupItem["iconKey"], LucideIcon> = {
  dashboard: LayoutDashboard,
  matcher: GraduationCap,
  pr: Compass,
  loan: Calculator,
  tasks: CheckSquare,
  communication: MessageSquare,
  profile: UserRound,
  consultations: CalendarDays,
  notifications: Bell,
  settings: Settings,
  help: LifeBuoy,
  admin: Database,
};

function isItemActive(pathname: string, item: NavGroupItem): boolean {
  if (item.href === "/") return pathname === "/";
  if (item.href && pathname.startsWith(item.href)) return true;
  if (item.children) {
    if (item.id === "programme-matcher" && pathname.startsWith("/programme-matcher")) return true;
    if (item.id === "pr-simulator" && pathname.startsWith("/pr-simulator")) return true;
    if (item.id === "education-loan" && pathname.startsWith("/education-loan")) return true;
    if (item.id === "tasks" && pathname.startsWith("/tasks")) return true;
    if (
      item.id === "communication" &&
      (pathname.startsWith("/chat") || pathname.startsWith("/announcements"))
    ) {
      return true;
    }
    return item.children.some((c) => pathname.startsWith(c.href));
  }
  return false;
}

function SidebarNavList({
  items,
  pathname,
  collapsed,
  openGroups,
  onToggleGroup,
  onNavigate,
  unreadCount,
  shortlistCount,
  unreadChatCount,
  pendingApprovalCount,
}: {
  items: NavGroupItem[];
  pathname: string;
  collapsed: boolean;
  openGroups: Record<string, boolean>;
  onToggleGroup: (id: string) => void;
  onNavigate?: () => void;
  unreadCount: number;
  shortlistCount: number;
  unreadChatCount: number;
  pendingApprovalCount: number;
}) {
  return (
    <ul className="grid gap-1">
      {items.map((item) => {
        const Icon = ICON_MAP[item.iconKey];
        const active = isItemActive(pathname, item);
        const hasChildren = Boolean(item.children?.length);
        const expanded = Boolean(openGroups[item.id] ?? active);

        if (!hasChildren && item.href) {
          return (
            <li key={item.id}>
              <Link
                href={item.href}
                onClick={onNavigate}
                title={collapsed ? item.label : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "fy-focus-in relative flex items-center gap-3 rounded-2xl px-3.5 py-2 text-[14px] transition-colors",
                  collapsed ? "justify-center px-2" : "",
                  active
                    ? "bg-card font-semibold text-foreground shadow-[var(--fy-shadow)]"
                    : "text-muted-foreground hover:bg-card/60 hover:text-foreground",
                )}
              >
                {active && !collapsed ? (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[var(--fy-700)]"
                  />
                ) : null}
                <Icon
                  className={cn("h-5 w-5 flex-none", active ? "text-[var(--fy-mark)]" : "")}
                  strokeWidth={1.8}
                />
                {!collapsed ? <span className="min-w-0 flex-1 truncate">{item.label}</span> : null}
                {!collapsed && item.id === "notifications" && unreadCount > 0 ? (
                  <span className="rounded-md bg-[var(--fy-950)] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#f0f7f2]">
                    {unreadCount}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        }

        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onToggleGroup(item.id)}
              aria-expanded={expanded}
              title={collapsed ? item.label : undefined}
              className={cn(
                "fy-focus-in relative flex w-full items-center gap-3 rounded-2xl px-3.5 py-2 text-left text-[14px] transition-colors",
                collapsed ? "justify-center px-2" : "",
                active
                  ? "bg-card/90 font-semibold text-foreground"
                  : "text-muted-foreground hover:bg-card/60 hover:text-foreground",
              )}
            >
              {active && !collapsed ? (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[var(--fy-700)]"
                />
              ) : null}
              <Icon
                className={cn("h-5 w-5 flex-none", active ? "text-[var(--fy-mark)]" : "")}
                strokeWidth={1.8}
              />
              {!collapsed ? (
                <>
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 flex-none transition-transform duration-200",
                      expanded ? "rotate-180" : "",
                    )}
                  />
                </>
              ) : null}
            </button>

            {!collapsed && expanded && item.children ? (
              <ul className="mt-1 ml-4 grid gap-0.5 border-l border-border pl-3">
                {item.children.map((sub) => {
                  const subActive =
                    pathname === sub.href ||
                    (sub.href === "/chat" && pathname.startsWith("/chat")) ||
                    (sub.href === "/tasks/list" && pathname === "/tasks");
                  const badgeVal =
                    sub.id === "pm-shortlist"
                      ? shortlistCount
                      : sub.id === "comm-chat"
                        ? unreadChatCount
                        : sub.id === "tasks-approvals"
                          ? pendingApprovalCount
                          : 0;
                  return (
                    <li key={sub.id}>
                      <Link
                        href={sub.href}
                        onClick={onNavigate}
                        aria-current={subActive ? "page" : undefined}
                        className={cn(
                          "fy-focus-in flex items-center justify-between rounded-xl px-2.5 py-1.5 text-[13px] transition-colors",
                          subActive
                            ? "bg-[var(--fy-soft)] font-semibold text-foreground"
                            : "text-muted-foreground hover:bg-card/70 hover:text-foreground",
                        )}
                      >
                        <span className="truncate">{sub.label}</span>
                        {badgeVal > 0 ? (
                          <span className="rounded-md bg-[var(--fy-950)] px-1.5 py-0.5 text-[10px] font-semibold text-[#f0f7f2]">
                            {badgeVal}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    role,
    setRole,
    can,
    preferences,
    updatePreferences,
    profile,
    profileCompleteness,
    shortlist,
    notifications,
    tasks,
    chatChannels,
    quickChatOpen,
    setQuickChatOpen,
    markNotificationRead,
    markAllNotificationsRead,
    setGlobalSearchOpen,
    toast,
    resetDemoData,
    notifyToast,
  } = useCIPStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [trayOpen, setTrayOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const activeGroup = MAIN_NAV.find((item) => item.children && isItemActive(pathname, item));
    return { [activeGroup?.id ?? "programme-matcher"]: true };
  });

  const bellRef = useRef<HTMLButtonElement | null>(null);
  const trayRef = useRef<HTMLDivElement | null>(null);
  const profileBtnRef = useRef<HTMLButtonElement | null>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  const dark = preferences.theme === "dark";
  const collapsed = preferences.sidebarCollapsed;
  const unreadCount = notifications.filter((n) => n.unread).length;
  const unreadChatCount = chatChannels.reduce((acc, c) => acc + c.unreadCount, 0);
  const pendingApprovalCount = tasks.filter(
    (t) => t.status === "In Review" || t.approvalStatus === "Pending Review",
  ).length;
  const showAdmin = can("manage_master_data");

  useEffect(() => {
    const html = document.documentElement;
    if (dark) html.classList.add("dark");
    else html.classList.remove("dark");
  }, [dark]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setGlobalSearchOpen(true);
      }
      if (e.key === "Escape") {
        setTrayOpen(false);
        setProfileMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setGlobalSearchOpen]);

  useEffect(() => {
    if (!trayOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!trayRef.current?.contains(e.target as Node) && !bellRef.current?.contains(e.target as Node)) {
        setTrayOpen(false);
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [trayOpen]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest?.("[data-cip-select-menu]")) return;
      if (
        !profileMenuRef.current?.contains(target) &&
        !profileBtnRef.current?.contains(target)
      ) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [profileMenuOpen]);

  const toggleGroup = (id: string) => {
    if (collapsed) {
      updatePreferences({ sidebarCollapsed: false });
      setOpenGroups({ [id]: true });
      return;
    }
    setOpenGroups((prev) => (prev[id] ? {} : { [id]: true }));
  };

  const rootStyle = { "--fy-a": preferences.accent } as CSSProperties;

  const sidebarContent = (isMobileDrawer: boolean) => (
    <div className="flex h-full flex-col">
      <div className={cn("flex items-center gap-3 px-4", collapsed && !isMobileDrawer ? "justify-center px-2" : "")}>
        <Link href="/" className="flex items-center gap-3" onClick={() => setMobileMenuOpen(false)}>
          <CipLogo className="h-9 w-9 flex-none text-[var(--fy-mark)]" />
          {!collapsed || isMobileDrawer ? (
            <div className="min-w-0">
              <span className="block truncate text-[18px] font-semibold leading-tight tracking-[-0.03em]">
                CIP Study Abroad
              </span>
              <span className="block truncate text-[10.5px] font-medium text-[var(--fy-faint)]">
                &amp; Immigration Experts
              </span>
            </div>
          ) : null}
        </Link>
        {!isMobileDrawer ? (
          <button
            type="button"
            onClick={() => updatePreferences({ sidebarCollapsed: !collapsed })}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="fy-focus ml-auto grid h-8 w-8 flex-none place-items-center rounded-full bg-card text-muted-foreground hover:text-foreground"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation drawer"
            className="fy-focus ml-auto grid h-9 w-9 place-items-center rounded-full bg-card text-muted-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="fy-scroll mt-4 flex-1 overflow-y-auto px-3">
        <nav aria-label="Main Menu">
          {!collapsed || isMobileDrawer ? (
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
              Main Menu
            </p>
          ) : null}
          <SidebarNavList
            items={MAIN_NAV}
            pathname={pathname}
            collapsed={collapsed && !isMobileDrawer}
            openGroups={openGroups}
            onToggleGroup={toggleGroup}
            onNavigate={() => setMobileMenuOpen(false)}
            unreadCount={unreadCount}
            shortlistCount={shortlist.length}
            unreadChatCount={unreadChatCount}
            pendingApprovalCount={pendingApprovalCount}
          />
        </nav>

        <nav aria-label="General" className="mt-3.5">
          {!collapsed || isMobileDrawer ? (
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
              General
            </p>
          ) : null}
          <SidebarNavList
            items={GENERAL_NAV}
            pathname={pathname}
            collapsed={collapsed && !isMobileDrawer}
            openGroups={openGroups}
            onToggleGroup={toggleGroup}
            onNavigate={() => setMobileMenuOpen(false)}
            unreadCount={unreadCount}
            shortlistCount={shortlist.length}
            unreadChatCount={unreadChatCount}
            pendingApprovalCount={pendingApprovalCount}
          />
        </nav>

        <section aria-label="Locked Modules" className="mt-3.5">
          {!collapsed || isMobileDrawer ? (
            <>
              <div className="flex items-center justify-between px-3 pb-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                  More Modules
                </p>
                <span className="inline-flex items-center gap-1 rounded-full bg-card px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
                  <Lock className="h-2.5 w-2.5" />
                  Pro
                </span>
              </div>
              <div className="relative overflow-hidden rounded-[20px] border border-border/80 bg-card/45 p-1.5">
                <ul
                  aria-hidden="true"
                  className="pointer-events-none grid select-none gap-0.5 opacity-80 blur-[3.2px]"
                >
                  {LOCKED_SIDEBAR_MODULES.map((mod) => {
                    const ModIcon = mod.icon;
                    return (
                      <li
                        key={mod.id}
                        className="flex items-center gap-3 rounded-2xl px-3 py-2 text-[13.5px] font-medium text-muted-foreground"
                      >
                        <ModIcon className="h-4.5 w-4.5 flex-none" strokeWidth={1.8} />
                        <span className="truncate">{mod.label}</span>
                      </li>
                    );
                  })}
                </ul>

                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[rgb(245_247_244/0.38)] px-3 text-center backdrop-blur-[1.5px] dark:bg-[rgb(13_24_17/0.46)]">
                  <span className="inline-flex items-center gap-1 rounded-full bg-card/90 px-2.5 py-0.5 text-[10.5px] font-medium text-muted-foreground shadow-xs">
                    <Lock className="h-3 w-3 text-[var(--fy-mark)]" />
                    4 Upcoming Modules
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setUnlockModalOpen(true);
                    }}
                    className="fy-primary fy-focus inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12px] font-semibold shadow-sm"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Unlock Modules
                  </button>
                </div>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setUnlockModalOpen(true)}
              title="Unlock Premium Modules"
              aria-label="Unlock Premium Modules"
              className="fy-focus-in mx-auto flex h-10 w-10 items-center justify-center rounded-2xl bg-card/80 text-[var(--fy-mark)] transition-colors hover:bg-card"
            >
              <Lock className="h-4.5 w-4.5" strokeWidth={1.8} />
            </button>
          )}
        </section>

        {showAdmin ? (
          <nav aria-label="Admin Only" className="mt-3.5">
            {!collapsed || isMobileDrawer ? (
              <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                Admin Only
              </p>
            ) : null}
            <SidebarNavList
              items={ADMIN_NAV}
              pathname={pathname}
              collapsed={collapsed && !isMobileDrawer}
              openGroups={openGroups}
              onToggleGroup={toggleGroup}
              onNavigate={() => setMobileMenuOpen(false)}
              unreadCount={unreadCount}
              shortlistCount={shortlist.length}
              unreadChatCount={unreadChatCount}
              pendingApprovalCount={pendingApprovalCount}
            />
          </nav>
        ) : null}
      </div>

      {!collapsed || isMobileDrawer ? (
        <div className="fy-swirl mx-3 mt-3 rounded-[20px] px-4 pb-3.5 pt-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#b9d4c3]">
              Profile Status
            </span>
            <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold">
              {profileCompleteness.percentage}%
            </span>
          </div>
          <p className="mt-1.5 text-[15.5px] font-semibold leading-tight tracking-[-0.02em]">
            {profileCompleteness.missingItems.length === 0
              ? "Profile ready across modules"
              : `${profileCompleteness.missingItems.length} missing ${
                  profileCompleteness.missingItems.length === 1 ? "item" : "items"
                }`}
          </p>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[rgb(238_246_241/0.18)]">
            <div
              className="h-full rounded-full bg-[#eef6f1] transition-all duration-500"
              style={{ width: `${profileCompleteness.percentage}%` }}
            />
          </div>
          <Link
            href="/profile"
            onClick={() => setMobileMenuOpen(false)}
            className="mt-3 block w-full rounded-full bg-[var(--fy-800)] py-2 text-center text-[13px] font-semibold text-inherit transition-colors hover:bg-[var(--fy-700)]"
          >
            Complete Profile
          </Link>
        </div>
      ) : null}
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("fy-root min-h-screen w-full", dark && "fy-dark")} style={rootStyle}>
        <div className="flex min-h-[100dvh] w-full gap-[14px] p-2.5 sm:p-[14px] lg:h-[100dvh] lg:min-h-0 lg:overflow-hidden">
          {/* Desktop Sidebar */}
          <aside
            aria-label="Primary Sidebar"
            className={cn(
              "fy-no-print hidden h-full flex-none flex-col rounded-[26px] bg-muted pb-4 pt-5 transition-[width] duration-200 lg:flex",
              collapsed ? "w-[82px]" : "w-[258px] xl:w-[272px]",
            )}
          >
            {sidebarContent(false)}
          </aside>

          {/* Mobile Drawer */}
          <AnimatePresence>
            {mobileMenuOpen ? (
              <motion.div
                className="fixed inset-0 z-[65] flex lg:hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <button
                  type="button"
                  aria-label="Close navigation"
                  className="absolute inset-0 bg-[rgb(13_24_17/0.4)] backdrop-blur-[2px]"
                  onClick={() => setMobileMenuOpen(false)}
                />
                <motion.aside
                  initial={{ x: "-100%" }}
                  animate={{ x: 0 }}
                  exit={{ x: "-100%" }}
                  transition={{ duration: 0.28, ease: E_OUT }}
                  className="relative z-10 flex h-full w-[286px] max-w-[85vw] flex-col bg-muted pb-4 pt-5 shadow-[var(--fy-pop)]"
                >
                  {sidebarContent(true)}
                </motion.aside>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {/* Main Column */}
          <div className="flex min-w-0 flex-1 flex-col gap-2.5 sm:gap-[14px] lg:min-h-0">
            {/* Top Bar */}
            <header className="fy-no-print relative z-30 flex min-w-0 flex-wrap items-center gap-2 rounded-[22px] bg-muted p-2.5 sm:flex-nowrap sm:gap-2.5 sm:rounded-[26px] sm:px-4 sm:py-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="fy-focus grid h-11 w-11 flex-none place-items-center rounded-full bg-card text-foreground lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => setGlobalSearchOpen(true)}
                className="fy-focus flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full bg-card px-4 text-left text-sm text-[var(--fy-faint)] sm:h-12 sm:max-w-[260px] xl:max-w-[320px] 2xl:max-w-[400px]"
              >
                <Search className="h-4 w-4 flex-none text-foreground" />
                <span className="truncate">Search universities, programmes, plans...</span>
                <kbd className="ml-auto hidden rounded-md bg-muted px-1.5 py-0.5 text-[10.5px] font-semibold text-muted-foreground sm:inline-block">
                  Ctrl K
                </kbd>
              </button>

              {/* Development Role Switcher */}
              <div className="hidden items-center gap-1.5 rounded-full bg-card pl-3 pr-1.5 py-1 xl:flex">
                <ShieldCheck className="h-4 w-4 flex-none text-[var(--fy-700)]" aria-hidden="true" />
                <label htmlFor="cip-role-switch" className="whitespace-nowrap text-[11px] font-semibold text-muted-foreground">
                  Demo Role:
                </label>
                <SelectInput
                  id="cip-role-switch"
                  aria-label="Demo Role Switcher"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="h-8 min-w-[168px] border-0 bg-transparent px-2 text-xs font-semibold shadow-none hover:bg-muted/70"
                >
                  {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </SelectInput>
              </div>

              <div className="ml-auto flex items-center gap-1.5 sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => setQuickChatOpen(!quickChatOpen)}
                  aria-label={unreadChatCount ? `Quick Chat, ${unreadChatCount} unread` : "Quick Chat"}
                  title="Quick Chat"
                  className="fy-focus relative grid h-11 w-11 place-items-center rounded-full bg-card sm:h-12 sm:w-12"
                >
                  <MessageSquare className="h-5 w-5" />
                  {unreadChatCount > 0 ? (
                    <span className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-[var(--fy-700)] px-1 text-[10px] font-bold leading-5 text-white shadow-[0_0_0_2px_var(--card)]">
                      {unreadChatCount}
                    </span>
                  ) : null}
                </button>

                <button
                  type="button"
                  onClick={() => updatePreferences({ theme: dark ? "light" : "dark" })}
                  aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
                  className="fy-focus grid h-11 w-11 place-items-center rounded-full bg-card sm:h-12 sm:w-12"
                >
                  {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                </button>

                {/* Notification Bell + Tray */}
                <div className="relative">
                  <button
                    ref={bellRef}
                    type="button"
                    onClick={() => setTrayOpen((o) => !o)}
                    aria-expanded={trayOpen}
                    aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
                    className="fy-focus relative grid h-11 w-11 place-items-center rounded-full bg-card sm:h-12 sm:w-12"
                  >
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 ? (
                      <span className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-[var(--fy-rose)] px-1 text-[10px] font-bold leading-5 text-white shadow-[0_0_0_2px_var(--card)]">
                        {unreadCount}
                      </span>
                    ) : null}
                  </button>

                  <AnimatePresence>
                    {trayOpen ? (
                      <motion.div
                        ref={trayRef}
                        role="dialog"
                        aria-label="Notifications tray"
                        initial={{ opacity: 0, scale: 0.94, y: -6 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: -4 }}
                        transition={{ duration: 0.2, ease: E_OUT }}
                        className="fixed inset-x-3 top-[74px] z-50 rounded-[20px] bg-card p-4 shadow-[var(--fy-pop)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+10px)] sm:w-[360px]"
                      >
                        <div className="mb-2.5 flex items-center justify-between">
                          <p className="font-semibold">Notifications</p>
                          <div className="flex items-center gap-3 text-xs font-semibold">
                            <button
                              type="button"
                              onClick={markAllNotificationsRead}
                              className="text-[var(--fy-text)] hover:underline"
                            >
                              Mark all read
                            </button>
                            <Link
                              href="/notifications"
                              onClick={() => setTrayOpen(false)}
                              className="text-muted-foreground hover:text-foreground"
                            >
                              View all
                            </Link>
                          </div>
                        </div>
                        <ul className="fy-scroll grid max-h-72 gap-1.5 overflow-y-auto">
                          {notifications.slice(0, 6).map((n) => (
                            <li key={n.id}>
                              <button
                                type="button"
                                onClick={() => {
                                  markNotificationRead(n.id);
                                  setTrayOpen(false);
                                  router.push(n.route);
                                }}
                                className={cn(
                                  "fy-focus flex w-full flex-col gap-0.5 rounded-xl p-2.5 text-left text-xs transition-colors hover:bg-muted",
                                  n.unread && "bg-[var(--fy-soft)]",
                                )}
                              >
                                <span className="font-semibold text-foreground">{n.title}</span>
                                <span className="text-muted-foreground">{n.message}</span>
                                <span className="text-[10.5px] text-[var(--fy-faint)]">
                                  {n.category} · {n.createdAt}
                                </span>
                              </button>
                            </li>
                          ))}
                          {notifications.length === 0 ? (
                            <li className="py-4 text-center text-xs text-muted-foreground">
                              No notifications yet.
                            </li>
                          ) : null}
                        </ul>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>

                {/* Profile Avatar + Dropdown */}
                <div className="relative">
                  <button
                    ref={profileBtnRef}
                    type="button"
                    onClick={() => setProfileMenuOpen((o) => !o)}
                    aria-expanded={profileMenuOpen}
                    aria-label={`Account menu for ${profile.fullName}`}
                    className="fy-focus flex min-w-0 items-center gap-2 rounded-full py-0.5 pl-0.5 pr-2 text-left"
                  >
                    <Avatar name={profile.fullName} tint={profile.photoTint} size={40} />
                    <span className="hidden xl:grid">
                      <span className="max-w-[135px] truncate text-[13.5px] font-semibold leading-tight">
                        {profile.fullName}
                      </span>
                      <span className="max-w-[135px] truncate text-[11.5px] text-muted-foreground">
                        {profile.email}
                      </span>
                    </span>
                    <ChevronDown className="hidden h-4 w-4 flex-none text-muted-foreground sm:block" />
                  </button>

                  <AnimatePresence>
                    {profileMenuOpen ? (
                      <motion.div
                        ref={profileMenuRef}
                        role="menu"
                        initial={{ opacity: 0, scale: 0.94, y: -6 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: -4 }}
                        transition={{ duration: 0.2, ease: E_OUT }}
                        className="absolute right-0 top-[calc(100%+10px)] z-50 w-64 rounded-[20px] bg-card p-2 shadow-[var(--fy-pop)]"
                      >
                        <div className="border-b border-border px-3 py-2">
                          <p className="truncate text-sm font-semibold">{profile.fullName}</p>
                          <p className="truncate text-xs text-muted-foreground">{profile.email}</p>
                          <p className="mt-1 text-[11px] font-medium text-[var(--fy-text)]">
                            Role: {ROLE_LABELS[role]}
                          </p>
                        </div>

                        <div className="border-b border-border px-2 py-2 xl:hidden">
                          <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                            Demo Role Switcher
                          </label>
                          <SelectInput
                            aria-label="Demo Role Switcher"
                            value={role}
                            onChange={(e) => setRole(e.target.value as UserRole)}
                            className="h-9 text-xs font-medium"
                          >
                            {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                              <option key={r} value={r}>
                                {ROLE_LABELS[r]}
                              </option>
                            ))}
                          </SelectInput>
                        </div>

                        <div className="mt-1 grid gap-0.5">
                          <Link
                            href="/profile"
                            onClick={() => setProfileMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-muted"
                          >
                            <UserRound className="h-4 w-4" />
                            My Profile ({profileCompleteness.percentage}%)
                          </Link>
                          <Link
                            href="/settings"
                            onClick={() => setProfileMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-muted"
                          >
                            <Settings className="h-4 w-4" />
                            Settings
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              setResetConfirmOpen(true);
                            }}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm hover:bg-muted"
                          >
                            <RotateCcw className="h-4 w-4" />
                            Reset Demo Data
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              notifyToast("Demo prototype uses local sandbox session (no live auth logout).", "info");
                            }}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-[var(--fy-rose)] hover:bg-[var(--fy-rose-bg)]"
                          >
                            <LogOut className="h-4 w-4" />
                            Sign Out (Demo)
                          </button>
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              </div>
            </header>

            {/* Main Scrollable Board */}
            <main className="fy-scroll min-w-0 flex-1 rounded-[22px] bg-muted px-3 pb-10 pt-5 sm:rounded-[26px] sm:px-[22px] sm:pt-6 lg:min-h-0 lg:overflow-y-auto lg:pb-[24px]">
              {children}
            </main>
          </div>
        </div>

        <GlobalSearchModal />
        <ConsultationBookingModal />
        <QuickChatDrawer />
        <UnlockContactModal
          open={unlockModalOpen}
          onClose={() => setUnlockModalOpen(false)}
        />

        <ConfirmDialog
          open={resetConfirmOpen}
          title="Reset Demo Data?"
          description="This clears locally stored demo changes (profile edits, shortlisted programmes, saved PR scenarios, and loan plans) and restores the default CIP Study Abroad dataset."
          confirmLabel="Reset Demo Data"
          danger
          onConfirm={() => {
            setResetConfirmOpen(false);
            resetDemoData();
          }}
          onCancel={() => setResetConfirmOpen(false)}
        />

        {/* Toast */}
        <div
          aria-live="polite"
          className="fy-no-print pointer-events-none fixed inset-x-0 bottom-5 z-[80] flex justify-center px-4"
        >
          <AnimatePresence>
            {toast ? (
              <motion.p
                key={toast.id}
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, transition: { duration: 0.25, ease: E_IN } }}
                transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                className={cn(
                  "max-w-full rounded-full px-5 py-3 text-sm font-medium shadow-[0_16px_40px_-14px_rgb(13_58_35/0.6)]",
                  toast.tone === "error"
                    ? "bg-[var(--fy-rose)] text-white"
                    : "bg-[var(--fy-950)] text-[#f1f8f3]",
                )}
              >
                {toast.message}
              </motion.p>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
