"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronDown,
  Edit3,
  Megaphone,
  MessageSquare,
  MoreVertical,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  Avatar,
  Card,
  ChipButton,
  ConfirmDialog,
  E_OUT,
  EmptyState,
  FieldShell,
  MagneticButton,
  PageHeader,
  SelectInput,
  StatusBadge,
  TextInput,
  type BadgeTone,
} from "@/components/shared/ui-kit";
import { CURRENT_WORKSPACE_USER_ID } from "@/mock-data/oms-modules";
import { cn } from "@/lib/utils";
import { useCIPStore } from "@/store/cip-store";
import type {
  AnnouncementCategory,
  AnnouncementPriority,
  AnnouncementRecord,
} from "@/types/cip";

const CATEGORIES: ("All Feed" | AnnouncementCategory)[] = [
  "All Feed",
  "General",
  "Admissions & Visas",
  "Counselling Ops",
  "Immigration Updates",
  "Platform Systems",
];

function priorityTone(priority: AnnouncementPriority): BadgeTone {
  if (priority === "Critical Priority") return "danger";
  if (priority === "High Priority") return "warning";
  return "info";
}

export function AnnouncementsView() {
  const {
    announcements,
    createAnnouncement,
    updateAnnouncement,
    togglePinAnnouncement,
    deleteAnnouncement,
    toggleAcknowledgeAnnouncement,
    notifyToast,
  } = useCIPStore();

  const [activeCategory, setActiveCategory] = useState<"All Feed" | AnnouncementCategory>("All Feed");
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [authorFilter, setAuthorFilter] = useState("All");
  const [sortOrder, setSortOrder] = useState<"Newest" | "Oldest">("Newest");

  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AnnouncementRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form fields
  const [formTitle, setFormTitle] = useState("");
  const [formContent, setFormContent] = useState("");
  const [formPriority, setFormPriority] = useState<AnnouncementPriority>("Normal Priority");
  const [formCategory, setFormCategory] = useState<AnnouncementCategory>("General");
  const [formAudience, setFormAudience] = useState("All Students & Counsellors");

  const authors = useMemo(
    () => Array.from(new Set(announcements.map((a) => a.authorName))),
    [announcements],
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...announcements]
      .filter((item) => {
        if (activeCategory !== "All Feed" && item.category !== activeCategory) return false;
        if (priorityFilter !== "All" && item.priority !== priorityFilter) return false;
        if (authorFilter !== "All" && item.authorName !== authorFilter) return false;
        if (
          q &&
          !`${item.title} ${item.content} ${item.authorName}`.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return sortOrder === "Newest" ? b.timestamp - a.timestamp : a.timestamp - b.timestamp;
      });
  }, [activeCategory, announcements, authorFilter, priorityFilter, searchQuery, sortOrder]);

  const openCreateModal = () => {
    setEditingRecord(null);
    setFormTitle("");
    setFormContent("");
    setFormPriority("Normal Priority");
    setFormCategory("General");
    setFormAudience("All Students & Counsellors");
    setComposerOpen(true);
  };

  const openEditModal = (rec: AnnouncementRecord) => {
    setEditingRecord(rec);
    setFormTitle(rec.title);
    setFormContent(rec.content);
    setFormPriority(rec.priority);
    setFormCategory(rec.category);
    setFormAudience(rec.audience);
    setComposerOpen(true);
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formContent.trim()) {
      notifyToast("Title and content are required", "error");
      return;
    }
    if (editingRecord) {
      updateAnnouncement(editingRecord.id, {
        title: formTitle.trim(),
        content: formContent.trim(),
        priority: formPriority,
        category: formCategory,
        audience: formAudience,
      });
    } else {
      createAnnouncement({
        title: formTitle,
        content: formContent,
        priority: formPriority,
        category: formCategory,
        audience: formAudience,
      });
    }
    setComposerOpen(false);
  };

  const handleReset = () => {
    setActiveCategory("All Feed");
    setSearchQuery("");
    setPriorityFilter("All");
    setAuthorFilter("All");
    setSortOrder("Newest");
  };

  return (
    <div className="min-w-0 space-y-5">
      <PageHeader
        title="Announcements"
        subtitle="Organisation-wide advisories, intake cutoffs, IRCC rule updates, and cohort broadcasts."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Communication", href: "/chat" },
          { label: "Announcements" },
        ]}
        actions={
          <>
            <Link
              href="/chat"
              className="fy-chip fy-focus inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium"
            >
              <MessageSquare className="h-4 w-4 text-[var(--fy-700)]" />
              Messages &amp; Channels
            </Link>
            <MagneticButton onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              New Announcement
            </MagneticButton>
          </>
        }
      />

      {/* Search & Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_180px_180px_150px_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search announcements..."
              className="h-10 w-full rounded-full border border-border bg-muted pl-9 pr-4 text-sm outline-none focus-visible:border-[var(--fy-600)]"
            />
          </div>

          <SelectInput
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-10 text-xs"
          >
            <option value="All">Priority: All</option>
            <option value="Critical Priority">Critical Priority</option>
            <option value="High Priority">High Priority</option>
            <option value="Normal Priority">Normal Priority</option>
          </SelectInput>

          <SelectInput
            aria-label="Filter by author"
            value={authorFilter}
            onChange={(e) => setAuthorFilter(e.target.value)}
            className="h-10 text-xs"
          >
            <option value="All">Author: All</option>
            {authors.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </SelectInput>

          <SelectInput
            aria-label="Sort announcements"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as "Newest" | "Oldest")}
            className="h-10 text-xs"
          >
            <option value="Newest">Newest First</option>
            <option value="Oldest">Oldest First</option>
          </SelectInput>

          <ChipButton icon={RotateCcw} onClick={handleReset} className="h-10">
            Reset
          </ChipButton>
        </div>
      </Card>

      {/* Category Chips */}
      <div className="fy-noscroll flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => {
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={cn(
                "fy-focus flex-none rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:text-sm",
                active
                  ? "fy-primary text-[#f2f8f4]"
                  : "bg-card text-muted-foreground shadow-[var(--fy-shadow)] hover:text-foreground",
              )}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Feed */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No announcements match your filters"
          description="Try clearing your search or selecting All Feed."
          action={
            <ChipButton icon={RotateCcw} onClick={handleReset}>
              Clear All Filters
            </ChipButton>
          }
        />
      ) : (
        <div className="grid gap-4">
          {filtered.map((item) => {
            const expanded = Boolean(expandedIds[item.id]);
            const acked = item.acknowledgedByIds.includes(CURRENT_WORKSPACE_USER_ID);

            return (
              <Card
                key={item.id}
                className={cn(
                  "p-5 sm:p-6",
                  item.pinned && "border-l-4 border-l-[var(--fy-700)]",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone={priorityTone(item.priority)}>{item.priority}</StatusBadge>
                    <StatusBadge tone="neutral">{item.category}</StatusBadge>
                    {item.pinned ? (
                      <StatusBadge tone="success">
                        <Pin className="h-3 w-3" /> Pinned
                      </StatusBadge>
                    ) : null}
                    <span className="text-xs text-muted-foreground">{item.dateLabel}</span>
                  </div>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setOpenMenuId(openMenuId === item.id ? null : item.id)}
                      aria-label="Announcement options"
                      className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>
                    {openMenuId === item.id ? (
                      <div className="absolute right-0 top-full z-30 mt-1 w-44 rounded-2xl border border-border bg-card p-1.5 text-xs shadow-[var(--fy-pop)]">
                        <button
                          type="button"
                          onClick={() => {
                            togglePinAnnouncement(item.id);
                            setOpenMenuId(null);
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-muted"
                        >
                          <Pin className="h-3.5 w-3.5" />
                          {item.pinned ? "Unpin Post" : "Pin Post"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            openEditModal(item);
                            setOpenMenuId(null);
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-muted"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit Post
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteId(item.id);
                            setOpenMenuId(null);
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[var(--fy-rose)] hover:bg-[var(--fy-rose-bg)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete Post
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>

                <h2 className="mt-3 text-lg font-semibold tracking-tight sm:text-xl">
                  {item.title}
                </h2>
                <p
                  className={cn(
                    "mt-2 text-sm leading-relaxed text-muted-foreground",
                    !expanded && "line-clamp-3",
                  )}
                >
                  {item.content}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={item.authorName} tint={item.authorTint} size={34} />
                    <div>
                      <p className="text-xs font-semibold">{item.authorName}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {item.authorRole} · Audience: {item.audience}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => toggleAcknowledgeAnnouncement(item.id)}
                      className={cn(
                        "fy-focus inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors",
                        acked
                          ? "bg-[var(--fy-soft)] text-[var(--fy-text)]"
                          : "bg-muted text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {acked ? "Acknowledged" : "Acknowledge"} ({item.acknowledgedByIds.length})
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedIds((prev) => ({ ...prev, [item.id]: !expanded }))
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--fy-text)] hover:underline"
                    >
                      {expanded ? "Show Less" : "Read More"}
                      <ChevronDown
                        className={cn("h-3.5 w-3.5 transition-transform", expanded && "rotate-180")}
                      />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Announcement Modal */}
      <AnimatePresence>
        {composerOpen ? (
          <motion.div
            className="fixed inset-0 z-[74] grid place-items-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button
              type="button"
              aria-label="Close modal"
              className="absolute inset-0 bg-[rgb(13_24_17/0.45)] backdrop-blur-[3px]"
              onClick={() => setComposerOpen(false)}
            />
            <motion.form
              onSubmit={handlePublish}
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22, ease: E_OUT }}
              className="relative z-10 w-full max-w-2xl space-y-4 rounded-[24px] bg-card p-6 shadow-[var(--fy-pop)]"
            >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="text-lg font-semibold">
                  {editingRecord ? "Edit Announcement" : "Create Announcement"}
                </h2>
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <FieldShell label="Announcement Title" required>
                <TextInput
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Fall 2026 Scholarship Portal Extended"
                  required
                  autoFocus
                />
              </FieldShell>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <FieldShell label="Category">
                  <SelectInput
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as AnnouncementCategory)}
                  >
                    {CATEGORIES.filter((c) => c !== "All Feed").map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </SelectInput>
                </FieldShell>

                <FieldShell label="Priority">
                  <SelectInput
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as AnnouncementPriority)}
                  >
                    <option value="Normal Priority">Normal Priority</option>
                    <option value="High Priority">High Priority</option>
                    <option value="Critical Priority">Critical Priority</option>
                  </SelectInput>
                </FieldShell>

                <FieldShell label="Target Audience">
                  <SelectInput
                    value={formAudience}
                    onChange={(e) => setFormAudience(e.target.value)}
                  >
                    <option value="All Students & Counsellors">All Students &amp; Counsellors</option>
                    <option value="Canada Applicants">Canada Applicants</option>
                    <option value="Loan Readiness Cohort">Loan Readiness Cohort</option>
                    <option value="All Workspace Roles">All Workspace Roles</option>
                  </SelectInput>
                </FieldShell>
              </div>

              <FieldShell label="Announcement Message" required>
                <textarea
                  rows={5}
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  placeholder="Write the full announcement details..."
                  required
                  className="w-full rounded-xl border-[1.5px] border-border bg-muted p-3 text-sm outline-none focus-visible:border-[var(--fy-600)]"
                />
              </FieldShell>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="fy-ghost h-10 rounded-full px-4 text-xs font-medium"
                >
                  Cancel
                </button>
                <MagneticButton type="submit" className="!h-10 !px-5 !text-sm">
                  {editingRecord ? "Save Update" : "Publish Announcement"}
                </MagneticButton>
              </div>
            </motion.form>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        title="Delete Announcement?"
        description="Are you sure you want to remove this announcement?"
        confirmLabel="Delete"
        danger
        onConfirm={() => {
          if (confirmDeleteId) deleteAnnouncement(confirmDeleteId);
          setConfirmDeleteId(null);
        }}
        onCancel={() => setConfirmDeleteId(null)}
      />
    </div>
  );
}
