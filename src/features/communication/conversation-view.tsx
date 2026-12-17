"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BellOff,
  Bold,
  Check,
  CheckSquare,
  ChevronLeft,
  Code,
  Copy,
  Download,
  FileText,
  Forward,
  Hash,
  Info,
  Italic,
  ListTodo,
  Lock,
  MailOpen,
  MessageSquare,
  MoreVertical,
  Paperclip,
  Phone,
  Pin,
  Plus,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Smile,
  Star,
  Timer,
  Trash2,
  UserPlus,
  Video,
  X,
} from "lucide-react";
import {
  Avatar,
  CheckboxField,
  ConfirmDialog,
  EmptyState,
  FieldShell,
  MagneticButton,
  SelectInput,
  StatusBadge,
  TextInput,
} from "@/components/shared/ui-kit";
import { CURRENT_WORKSPACE_USER_ID, TASK_PROJECTS } from "@/mock-data/oms-modules";
import { cn } from "@/lib/utils";
import { exportChannelTranscript } from "@/services/chat.service";
import { triggerDownload } from "@/services/tasks.service";
import { useCIPStore } from "@/store/cip-store";
import type { ChatAttachment, ChatChannel, ChatMessage } from "@/types/cip";
import {
  CreateTaskFromChatModal,
  EmojiPickerPopover,
  FormattedChatText,
  ForwardMessageModal,
  SimulatedCallOverlay,
} from "./chat-helpers";

type SidebarTab = "details" | "thread" | "search" | "moderation";

export function ConversationView({ channelId }: { channelId: string }) {
  const router = useRouter();
  const {
    chatChannels,
    chatMessages,
    teamMembers,
    masterData,
    markChannelRead,
    markChannelUnread,
    muteChannel,
    updateChannel,
    addChannelMembers,
    leaveChannel,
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
    notifyToast,
  } = useCIPStore();

  const channel = chatChannels.find((c) => c.id === channelId) ?? null;

  const [draftMessage, setDraftMessage] = useState("");
  const [attachedFile, setAttachedFile] = useState<ChatAttachment | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showMentionMenu, setShowMentionMenu] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("details");
  const [threadMessageId, setThreadMessageId] = useState<string | null>(null);
  const [threadReplyDraft, setThreadReplyDraft] = useState("");
  const [inChatSearch, setInChatSearch] = useState("");

  const [menuOpen, setMenuOpen] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [starredOnly, setStarredOnly] = useState(false);

  const [callState, setCallState] = useState<{ open: boolean; audioOnly: boolean }>({
    open: false,
    audioOnly: false,
  });
  const [taskModalState, setTaskModalState] = useState<{ open: boolean; context: string }>({
    open: false,
    context: "",
  });
  const [forwardMessageId, setForwardMessageId] = useState<string | null>(null);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [editChannelOpen, setEditChannelOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (channel && channel.unreadCount > 0) {
      markChannelRead(channel.id);
    }
  }, [channel, markChannelRead]);

  const channelMessages = useMemo(() => {
    return chatMessages.filter((m) => {
      if (m.channelId !== channelId) return false;
      if (starredOnly && !m.starredByIds.includes(CURRENT_WORKSPACE_USER_ID)) return false;
      return true;
    });
  }, [channelId, chatMessages, starredOnly]);

  const pinnedMessages = useMemo(
    () => chatMessages.filter((m) => m.channelId === channelId && m.pinned),
    [channelId, chatMessages],
  );

  const sharedFiles = useMemo(
    () =>
      chatMessages
        .filter((m) => m.channelId === channelId)
        .flatMap((m) => m.attachments),
    [channelId, chatMessages],
  );

  const activeThreadMessage = useMemo(
    () => chatMessages.find((m) => m.id === threadMessageId) ?? null,
    [chatMessages, threadMessageId],
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [channelMessages.length]);

  if (!channel) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <EmptyState
          icon={MessageSquare}
          title="Conversation not found"
          description="This channel or direct message may have been left or removed."
          action={
            <Link
              href="/chat"
              className="fy-primary inline-flex h-10 items-center rounded-full px-5 text-sm font-medium"
            >
              Back to Message Hub
            </Link>
          }
        />
      </div>
    );
  }

  const isDm = channel.type === "DM";
  const dmOtherMember = isDm
    ? teamMembers.find((m) => m.id !== CURRENT_WORKSPACE_USER_ID && channel.memberIds.includes(m.id))
    : null;

  const handleSend = () => {
    if (!draftMessage.trim() && !attachedFile) return;
    sendChatMessage(channel.id, {
      text: draftMessage,
      attachments: attachedFile ? [attachedFile] : undefined,
    });
    setDraftMessage("");
    setAttachedFile(null);
    setShowMentionMenu(false);
  };

  const applyWrapFormat = (wrapper: string) => {
    const el = textareaRef.current;
    if (!el) {
      setDraftMessage((prev) => `${prev}${wrapper}text${wrapper}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = draftMessage.slice(start, end) || "text";
    const next =
      draftMessage.slice(0, start) + wrapper + selected + wrapper + draftMessage.slice(end);
    setDraftMessage(next);
    window.setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + wrapper.length, start + wrapper.length + selected.length);
    }, 10);
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    const type: ChatAttachment["type"] = ["png", "jpg", "jpeg", "webp"].includes(ext)
      ? "IMAGE"
      : ["csv", "xls", "xlsx"].includes(ext)
        ? "SPREADSHEET"
        : "DOCUMENT";
    setAttachedFile({
      id: `catt-${Date.now()}`,
      name: file.name,
      sizeLabel:
        file.size > 1024 * 1024
          ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.max(1, Math.round(file.size / 1024))} KB`,
      type,
      uploadedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    });
    e.target.value = "";
  };

  return (
    <div className="relative flex h-full min-w-0 flex-1 overflow-hidden bg-card">
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleFilePick}
      />

      {/* Main Conversation Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/chat"
              aria-label="Back to conversations"
              className="grid h-9 w-9 flex-none place-items-center rounded-full bg-muted text-muted-foreground hover:text-foreground lg:hidden"
            >
              <ChevronLeft className="h-4 w-4" />
            </Link>

            {isDm ? (
              <Avatar
                name={channel.name}
                tint={dmOtherMember?.tint ?? "#cdeedb"}
                size={38}
              />
            ) : (
              <span className="grid h-10 w-10 flex-none place-items-center rounded-2xl bg-[var(--fy-soft)] text-[var(--fy-text)]">
                {channel.type === "PRIVATE" ? (
                  <Lock className="h-4 w-4" />
                ) : (
                  <Hash className="h-5 w-5" />
                )}
              </span>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-base font-semibold">
                  {isDm ? channel.name : `#${channel.name}`}
                </h2>
                {channel.mutedUntil ? (
                  <StatusBadge tone="neutral">
                    <BellOff className="h-3 w-3" /> Muted
                  </StatusBadge>
                ) : null}
                {channel.disappearingTimer ? (
                  <StatusBadge tone="warning">
                    <Timer className="h-3 w-3" />
                    {channel.disappearingTimer === 86400 ? "24h" : "7d"}
                  </StatusBadge>
                ) : null}
                {starredOnly ? <StatusBadge tone="info">Starred Only</StatusBadge> : null}
              </div>
              <p className="truncate text-xs text-muted-foreground">{channel.description}</p>
            </div>
          </div>

          <div className="relative flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCallState({ open: true, audioOnly: true })}
              aria-label="Start audio call"
              title="Audio Call"
              className="fy-focus grid h-9 w-9 place-items-center rounded-full bg-muted text-foreground hover:bg-[var(--fy-soft)]"
            >
              <Phone className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCallState({ open: true, audioOnly: false })}
              aria-label="Start video call"
              title="Video Call"
              className="fy-focus grid h-9 w-9 place-items-center rounded-full bg-muted text-foreground hover:bg-[var(--fy-soft)]"
            >
              <Video className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setSidebarOpen((o) => !o);
                setSidebarTab("details");
              }}
              aria-label="Toggle details sidebar"
              title="Channel / Contact Details"
              className={cn(
                "fy-focus grid h-9 w-9 place-items-center rounded-full",
                sidebarOpen
                  ? "bg-[var(--fy-soft)] text-[var(--fy-text)]"
                  : "bg-muted text-foreground hover:bg-[var(--fy-soft)]",
              )}
            >
              <Info className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="More conversation actions"
              className="fy-focus grid h-9 w-9 place-items-center rounded-full bg-muted text-foreground hover:bg-[var(--fy-soft)]"
            >
              <MoreVertical className="h-4 w-4" />
            </button>

            {menuOpen ? (
              <ConversationActionsMenu
                channel={channel}
                selectionMode={selectionMode}
                starredOnly={starredOnly}
                onClose={() => setMenuOpen(false)}
                onOpenSidebar={(tab) => {
                  setSidebarTab(tab);
                  setSidebarOpen(true);
                }}
                onToggleSelect={() => {
                  setSelectionMode((s) => !s);
                  setSelectedIds(new Set());
                }}
                onToggleStarredOnly={() => setStarredOnly((s) => !s)}
                onMute={(dur) => muteChannel(channel.id, dur)}
                onDisappearing={(secs) => {
                  updateChannel(channel.id, { disappearingTimer: secs });
                  notifyToast(
                    secs
                      ? `Disappearing messages set to ${secs === 86400 ? "24 hours" : "7 days"}`
                      : "Disappearing messages turned off",
                    "info",
                  );
                }}
                onMarkUnread={() => markChannelUnread(channel.id)}
                onCreateTask={() =>
                  setTaskModalState({
                    open: true,
                    context: channelMessages[channelMessages.length - 1]?.text ?? "",
                  })
                }
                onExport={(fmt) => {
                  exportChannelTranscript(channel, channelMessages, fmt);
                  notifyToast(`Exported ${fmt.toUpperCase()} transcript`, "success");
                }}
                onClear={() => setConfirmClearOpen(true)}
                onLeave={() => setConfirmLeaveOpen(true)}
              />
            ) : null}
          </div>
        </header>

        {/* Messages Feed */}
        <div className="fy-scroll relative flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          {channelMessages.length === 0 ? (
            <EmptyState
              icon={MessageSquare}
              title={starredOnly ? "No starred messages" : "No messages yet"}
              description={
                starredOnly
                  ? "Star important messages to filter and revisit them quickly."
                  : "Send the first message below to start collaborating."
              }
            />
          ) : (
            channelMessages.map((msg) => (
              <ChatMessageRow
                key={msg.id}
                msg={msg}
                selectionMode={selectionMode}
                selected={selectedIds.has(msg.id)}
                onToggleSelect={() => {
                  setSelectedIds((prev) => {
                    const next = new Set(prev);
                    if (next.has(msg.id)) next.delete(msg.id);
                    else next.add(msg.id);
                    return next;
                  });
                }}
                onReact={(emoji) => toggleMessageReaction(msg.id, emoji)}
                onOpenThread={() => {
                  setThreadMessageId(msg.id);
                  setSidebarTab("thread");
                  setSidebarOpen(true);
                }}
                onToggleStar={() => toggleStarMessage(msg.id)}
                onTogglePin={() => togglePinMessage(msg.id)}
                onCreateTask={() =>
                  setTaskModalState({ open: true, context: msg.text })
                }
                onForward={() => setForwardMessageId(msg.id)}
                onCopy={() => {
                  navigator.clipboard?.writeText(msg.text);
                  notifyToast("Copied message to clipboard", "info");
                }}
                onDelete={() => deleteChatMessage(msg.id)}
                onToggleEmbeddedTask={(etId) => toggleEmbeddedChatTask(msg.id, etId)}
                onDownloadAttachment={(att) =>
                  triggerDownload(
                    `Sample attachment content for ${att.name}`,
                    "text/plain",
                    att.name,
                  )
                }
              />
            ))
          )}
          <div ref={endRef} />

          {/* Floating Selection Action Bar */}
          {selectionMode ? (
            <div className="sticky bottom-2 mx-auto flex w-fit items-center gap-3 rounded-full bg-[var(--fy-950)] px-5 py-2.5 text-xs font-semibold text-white shadow-[var(--fy-pop)]">
              <span>{selectedIds.size} selected</span>
              <button
                type="button"
                disabled={selectedIds.size === 0}
                onClick={() => {
                  starMessages(Array.from(selectedIds));
                  setSelectionMode(false);
                  setSelectedIds(new Set());
                }}
                className="rounded-full bg-white/15 px-3 py-1 hover:bg-white/25 disabled:opacity-40"
              >
                Star
              </button>
              <button
                type="button"
                disabled={selectedIds.size === 0}
                onClick={() => {
                  deleteChatMessages(Array.from(selectedIds));
                  setSelectionMode(false);
                  setSelectedIds(new Set());
                }}
                className="rounded-full bg-[var(--fy-rose)] px-3 py-1 disabled:opacity-40"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectionMode(false);
                  setSelectedIds(new Set());
                }}
                className="p-1 opacity-80 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : null}
        </div>

        {/* Composer */}
        <div className="border-t border-border bg-muted/30 p-3.5 sm:p-4">
          {attachedFile ? (
            <div className="mb-2 flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2 text-xs">
              <span className="flex items-center gap-2 truncate font-medium">
                <FileText className="h-4 w-4 text-[var(--fy-700)]" />
                {attachedFile.name} ({attachedFile.sizeLabel})
              </span>
              <button
                type="button"
                onClick={() => setAttachedFile(null)}
                className="rounded-full p-1 text-muted-foreground hover:text-[var(--fy-rose)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}

          <div className="relative rounded-2xl border border-border bg-card p-3 shadow-sm">
            {showEmojiPicker ? (
              <div className="absolute bottom-full left-0 z-30 mb-2">
                <EmojiPickerPopover
                  onSelect={(emoji) => setDraftMessage((prev) => prev + emoji)}
                  onClose={() => setShowEmojiPicker(false)}
                />
              </div>
            ) : null}

            {showMentionMenu ? (
              <div className="absolute bottom-full left-10 z-30 mb-2 w-60 rounded-2xl border border-border bg-card p-2 shadow-[var(--fy-pop)]">
                <p className="px-2 py-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                  Mention Member
                </p>
                {teamMembers.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      const handle = `@${m.name.replace(/\s+/g, "")} `;
                      setDraftMessage((prev) => `${prev}${handle}`);
                      setShowMentionMenu(false);
                      textareaRef.current?.focus();
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs hover:bg-muted"
                  >
                    <Avatar name={m.name} tint={m.tint} size={22} />
                    <span className="truncate font-medium">{m.name}</span>
                  </button>
                ))}
              </div>
            ) : null}

            <textarea
              ref={textareaRef}
              value={draftMessage}
              onChange={(e) => setDraftMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              rows={2}
              placeholder={`Message ${isDm ? channel.name : `#${channel.name}`}... (supports **bold**, *italic*, \`code\`, @mention)`}
              className="w-full resize-none bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />

            <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/60 pt-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Attach file"
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <Paperclip className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMentionMenu((m) => !m);
                    setShowEmojiPicker(false);
                  }}
                  title="Mention member"
                  className="rounded-lg px-2 py-1 text-sm font-bold text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  @
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowEmojiPicker((e) => !e);
                    setShowMentionMenu(false);
                  }}
                  title="Insert emoji"
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <Smile className="h-4 w-4" />
                </button>
                <span className="mx-1 h-4 w-px bg-border" />
                <button
                  type="button"
                  onClick={() => applyWrapFormat("**")}
                  title="Bold"
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <Bold className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => applyWrapFormat("*")}
                  title="Italic"
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <Italic className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => applyWrapFormat("`")}
                  title="Inline code"
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <Code className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleSend}
                aria-label="Send message"
                className="fy-primary fy-focus inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
              >
                <Send className="h-3.5 w-3.5" />
                Send
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Context Sidebar (Details / Thread / Search / Moderation) */}
      {sidebarOpen ? (
        <aside className="flex w-full flex-col border-l border-border bg-card sm:w-[340px] sm:flex-none">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div className="flex items-center gap-1">
              {(["details", "thread", "search", "moderation"] as SidebarTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSidebarTab(tab)}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-xs font-semibold capitalize transition-colors",
                    sidebarTab === tab
                      ? "bg-[var(--fy-soft)] text-[var(--fy-text)]"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="fy-scroll flex-1 overflow-y-auto p-4">
            {sidebarTab === "details" ? (
              <div className="space-y-5">
                <section className="rounded-2xl border border-border bg-muted/40 p-3.5">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                      About
                    </p>
                    {!isDm ? (
                      <button
                        type="button"
                        onClick={() => {
                          setEditName(channel.name);
                          setEditDesc(channel.description);
                          setEditChannelOpen(true);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--fy-text)] hover:underline"
                      >
                        <Settings className="h-3 w-3" /> Edit
                      </button>
                    ) : null}
                  </div>
                  <p className="mt-1.5 text-sm font-semibold">
                    {isDm ? channel.name : `#${channel.name}`}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{channel.description}</p>
                  <div className="mt-3">
                    <FieldShell label="Linked Track">
                      <SelectInput
                        value={channel.linkedProject ?? ""}
                        onChange={(e) => {
                          updateChannel(channel.id, { linkedProject: e.target.value });
                          notifyToast("Linked project updated", "success");
                        }}
                        className="h-9 text-xs"
                      >
                        <option value="">None</option>
                        {TASK_PROJECTS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </SelectInput>
                    </FieldShell>
                  </div>
                  <div className="mt-3">
                    <FieldShell label="Linked CIP Programme">
                      <SelectInput
                        value={channel.linkedProgrammeId ?? ""}
                        onChange={(e) => {
                          updateChannel(channel.id, { linkedProgrammeId: e.target.value });
                          notifyToast("Linked programme updated", "success");
                        }}
                        className="h-9 text-xs"
                      >
                        <option value="">None</option>
                        {masterData.programmes.slice(0, 10).map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </SelectInput>
                    </FieldShell>
                  </div>
                </section>

                {/* Pinned Messages */}
                <section>
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                    <Pin className="h-3.5 w-3.5" /> Pinned Messages ({pinnedMessages.length})
                  </p>
                  {pinnedMessages.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No pinned messages yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {pinnedMessages.map((pm) => (
                        <div
                          key={pm.id}
                          className="rounded-xl border border-border bg-muted/40 p-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">{pm.senderName}</span>
                            <button
                              type="button"
                              onClick={() => togglePinMessage(pm.id)}
                              className="text-[11px] text-[var(--fy-rose)] hover:underline"
                            >
                              Unpin
                            </button>
                          </div>
                          <p className="mt-1 line-clamp-2 text-muted-foreground">{pm.text}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Shared Files */}
                <section>
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                    <FileText className="h-3.5 w-3.5" /> Shared Files ({sharedFiles.length})
                  </p>
                  {sharedFiles.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No shared files yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {sharedFiles.map((att) => (
                        <button
                          key={att.id}
                          type="button"
                          onClick={() =>
                            triggerDownload(`Sample content for ${att.name}`, "text/plain", att.name)
                          }
                          className="flex w-full items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 p-2.5 text-left text-xs hover:bg-muted"
                        >
                          <span className="min-w-0 flex-1 truncate font-medium">{att.name}</span>
                          <Download className="h-3.5 w-3.5 text-[var(--fy-700)]" />
                        </button>
                      ))}
                    </div>
                  )}
                </section>

                {/* Members */}
                <section>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                      Members ({channel.memberIds.length})
                    </p>
                    {!isDm ? (
                      <button
                        type="button"
                        onClick={() => setAddMemberOpen((v) => !v)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--fy-text)] hover:underline"
                      >
                        <UserPlus className="h-3.5 w-3.5" /> Add
                      </button>
                    ) : null}
                  </div>
                  {addMemberOpen ? (
                    <div className="mb-2 space-y-1 rounded-xl border border-border bg-muted/40 p-2">
                      {teamMembers
                        .filter((m) => !channel.memberIds.includes(m.id))
                        .map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              addChannelMembers(channel.id, [m.id]);
                              setAddMemberOpen(false);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-card"
                          >
                            <Plus className="h-3 w-3 text-[var(--fy-700)]" />
                            <span>{m.name}</span>
                          </button>
                        ))}
                    </div>
                  ) : null}
                  <div className="space-y-1.5">
                    {channel.memberIds.map((id) => {
                      const m = teamMembers.find((tm) => tm.id === id);
                      if (!m) return null;
                      return (
                        <div key={id} className="flex items-center gap-2.5 text-xs">
                          <Avatar name={m.name} tint={m.tint} size={26} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold">{m.name}</p>
                            <p className="truncate text-[11px] text-muted-foreground">{m.role}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            ) : null}

            {/* THREAD TAB */}
            {sidebarTab === "thread" ? (
              activeThreadMessage ? (
                <div className="flex h-full flex-col justify-between gap-4">
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-border bg-muted/40 p-3">
                      <div className="flex items-center gap-2">
                        <Avatar
                          name={activeThreadMessage.senderName}
                          tint={activeThreadMessage.senderTint}
                          size={28}
                        />
                        <span className="text-xs font-semibold">
                          {activeThreadMessage.senderName}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {activeThreadMessage.createdAt}
                        </span>
                      </div>
                      <p className="mt-2 text-sm">
                        <FormattedChatText text={activeThreadMessage.text} />
                      </p>
                    </div>

                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                      Replies ({activeThreadMessage.replies.length})
                    </p>

                    <div className="space-y-3">
                      {activeThreadMessage.replies.map((rep) => (
                        <div key={rep.id} className="flex gap-2.5">
                          <Avatar name={rep.senderName} tint={rep.senderTint} size={28} />
                          <div className="min-w-0 flex-1 rounded-2xl border border-border bg-muted/30 p-2.5">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold">{rep.senderName}</span>
                              <span className="text-[10.5px] text-muted-foreground">
                                {rep.createdAt}
                              </span>
                            </div>
                            <p className="mt-1 text-xs">
                              <FormattedChatText text={rep.text} />
                            </p>
                            <div className="mt-1.5 flex items-center gap-1">
                              {["👍", "❤️", "👏"].map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() =>
                                    toggleThreadReplyReaction(
                                      activeThreadMessage.id,
                                      rep.id,
                                      emoji,
                                    )
                                  }
                                  className="rounded-full px-1.5 py-0.5 text-[11px] hover:bg-muted"
                                >
                                  {emoji}
                                </button>
                              ))}
                              {rep.reactions.map((r) => (
                                <span
                                  key={r.emoji}
                                  className="rounded-full bg-[var(--fy-soft)] px-1.5 py-0.5 text-[10.5px] font-semibold text-[var(--fy-text)]"
                                >
                                  {r.emoji} {r.userIds.length}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-2 border-t border-border pt-3">
                    <TextInput
                      value={threadReplyDraft}
                      onChange={(e) => setThreadReplyDraft(e.target.value)}
                      placeholder="Reply in thread..."
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && threadReplyDraft.trim()) {
                          e.preventDefault();
                          addThreadReply(activeThreadMessage.id, threadReplyDraft);
                          setThreadReplyDraft("");
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (threadReplyDraft.trim()) {
                          addThreadReply(activeThreadMessage.id, threadReplyDraft);
                          setThreadReplyDraft("");
                        }
                      }}
                      className="fy-primary fy-focus grid h-11 w-11 flex-none place-items-center rounded-xl"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon={MessageSquare}
                  title="No thread selected"
                  description="Click 'Reply in thread' on any message to start or view a thread."
                />
              )
            ) : null}

            {/* SEARCH TAB */}
            {sidebarTab === "search" ? (
              <div className="space-y-3">
                <TextInput
                  value={inChatSearch}
                  onChange={(e) => setInChatSearch(e.target.value)}
                  placeholder="Search in this conversation..."
                  autoFocus
                />
                <div className="space-y-2">
                  {channelMessages
                    .filter(
                      (m) =>
                        inChatSearch.trim() &&
                        m.text.toLowerCase().includes(inChatSearch.trim().toLowerCase()),
                    )
                    .map((m) => (
                      <div
                        key={m.id}
                        className="rounded-xl border border-border bg-muted/40 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">{m.senderName}</span>
                          <span className="text-[10.5px] text-muted-foreground">
                            {m.createdAt}
                          </span>
                        </div>
                        <p className="mt-1 text-muted-foreground">
                          <FormattedChatText text={m.text} />
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            ) : null}

            {/* MODERATION TAB */}
            {sidebarTab === "moderation" ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                  <ShieldCheck className="h-4 w-4 text-[var(--fy-700)]" />
                  Channel Moderation
                </div>

                <FieldShell label="Slow Mode Cooldown">
                  <SelectInput
                    value={String(channel.moderation.slowModeSeconds)}
                    onChange={(e) => {
                      updateChannel(channel.id, {
                        moderation: { slowModeSeconds: Number(e.target.value) },
                      });
                      notifyToast("Slow mode updated", "info");
                    }}
                    className="h-9 text-xs"
                  >
                    <option value="0">Off</option>
                    <option value="5">5 seconds</option>
                    <option value="10">10 seconds</option>
                    <option value="30">30 seconds</option>
                  </SelectInput>
                </FieldShell>

                <CheckboxField
                  checked={channel.moderation.allowExternalLinks}
                  onChange={(checked) =>
                    updateChannel(channel.id, {
                      moderation: { allowExternalLinks: checked },
                    })
                  }
                  label="Allow external URLs"
                  description="Permits posting university portal or IRCC reference links."
                />

                <CheckboxField
                  checked={channel.moderation.requireThreadReplies}
                  onChange={(checked) =>
                    updateChannel(channel.id, {
                      moderation: { requireThreadReplies: checked },
                    })
                  }
                  label="Prefer threaded replies"
                  description="Keeps main channel concise by encouraging reply threads."
                />
              </div>
            ) : null}
          </div>
        </aside>
      ) : null}

      {/* Modals */}
      <SimulatedCallOverlay
        open={callState.open}
        title={isDm ? channel.name : `#${channel.name}`}
        audioOnly={callState.audioOnly}
        onLeave={() => setCallState({ open: false, audioOnly: false })}
      />

      <CreateTaskFromChatModal
        open={taskModalState.open}
        onClose={() => setTaskModalState({ open: false, context: "" })}
        initialDescription={taskModalState.context}
        sourceLabel={isDm ? channel.name : `#${channel.name}`}
      />

      <ForwardMessageModal
        open={Boolean(forwardMessageId)}
        onClose={() => setForwardMessageId(null)}
        channels={chatChannels.filter((c) => c.id !== channel.id)}
        onForward={(targetId) => {
          if (forwardMessageId) forwardChatMessage(forwardMessageId, targetId);
        }}
      />

      {/* Edit Channel Dialog */}
      {editChannelOpen ? (
        <div className="fixed inset-0 z-[74] grid place-items-center bg-[rgb(13_24_17/0.45)] p-4 backdrop-blur-[3px]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editName.trim()) return;
              updateChannel(channel.id, {
                name: editName.trim().toLowerCase().replace(/\s+/g, "-"),
                description: editDesc.trim(),
              });
              notifyToast("Channel updated", "success");
              setEditChannelOpen(false);
            }}
            className="w-full max-w-md space-y-4 rounded-[24px] bg-card p-6 shadow-[var(--fy-pop)]"
          >
            <h2 className="text-lg font-semibold">Edit Channel</h2>
            <FieldShell label="Channel Name" required>
              <TextInput value={editName} onChange={(e) => setEditName(e.target.value)} required />
            </FieldShell>
            <FieldShell label="Description">
              <TextInput value={editDesc} onChange={(e) => setEditDesc(e.target.value)} />
            </FieldShell>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditChannelOpen(false)}
                className="fy-ghost h-10 rounded-full px-4 text-xs font-medium"
              >
                Cancel
              </button>
              <MagneticButton type="submit" className="!h-10 !px-5 !text-sm">
                Save Changes
              </MagneticButton>
            </div>
          </form>
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear Conversation?"
        description="This removes all messages currently in this conversation from your local workspace."
        confirmLabel="Clear Chat"
        danger
        onConfirm={() => {
          clearChannelMessages(channel.id);
          setConfirmClearOpen(false);
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />

      <ConfirmDialog
        open={confirmLeaveOpen}
        title="Leave Channel?"
        description={`Remove #${channel.name} from your active channels list?`}
        confirmLabel="Leave Channel"
        danger
        onConfirm={() => {
          setConfirmLeaveOpen(false);
          leaveChannel(channel.id);
          router.push("/chat");
        }}
        onCancel={() => setConfirmLeaveOpen(false)}
      />
    </div>
  );
}

function ConversationActionsMenu({
  channel,
  selectionMode,
  starredOnly,
  onClose,
  onOpenSidebar,
  onToggleSelect,
  onToggleStarredOnly,
  onMute,
  onDisappearing,
  onMarkUnread,
  onCreateTask,
  onExport,
  onClear,
  onLeave,
}: {
  channel: ChatChannel;
  selectionMode: boolean;
  starredOnly: boolean;
  onClose: () => void;
  onOpenSidebar: (tab: SidebarTab) => void;
  onToggleSelect: () => void;
  onToggleStarredOnly: () => void;
  onMute: (dur: ChatChannel["mutedUntil"]) => void;
  onDisappearing: (secs: 86400 | 604800 | null) => void;
  onMarkUnread: () => void;
  onCreateTask: () => void;
  onExport: (fmt: "csv" | "json") => void;
  onClear: () => void;
  onLeave: () => void;
}) {
  return (
    <div className="absolute right-0 top-full z-40 mt-2 w-60 rounded-2xl border border-border bg-card p-1.5 text-xs shadow-[var(--fy-pop)]">
      <button
        type="button"
        onClick={() => {
          onOpenSidebar("details");
          onClose();
        }}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-muted"
      >
        <Info className="h-4 w-4" /> Channel / Profile Info
      </button>
      <button
        type="button"
        onClick={() => {
          onOpenSidebar("search");
          onClose();
        }}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-muted"
      >
        <Search className="h-4 w-4" /> Search Messages
      </button>
      <button
        type="button"
        onClick={() => {
          onOpenSidebar("moderation");
          onClose();
        }}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-muted"
      >
        <ShieldCheck className="h-4 w-4" /> Moderation Settings
      </button>
      <button
        type="button"
        onClick={() => {
          onToggleSelect();
          onClose();
        }}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-muted"
      >
        <CheckSquare className="h-4 w-4" /> {selectionMode ? "Cancel Selection" : "Select Messages"}
      </button>
      <button
        type="button"
        onClick={() => {
          onToggleStarredOnly();
          onClose();
        }}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-muted"
      >
        <Star className="h-4 w-4" /> {starredOnly ? "Show All Messages" : "Starred Messages Only"}
      </button>

      <div className="my-1 border-t border-border" />

      <div className="px-3 py-1.5">
        <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
          Mute &amp; Disappearing
        </p>
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => {
              onMute(channel.mutedUntil ? null : "8h");
              onClose();
            }}
            className="rounded-lg bg-muted px-2 py-1 hover:bg-[var(--fy-soft)]"
          >
            {channel.mutedUntil ? "Unmute" : "Mute 8h"}
          </button>
          <button
            type="button"
            onClick={() => {
              onDisappearing(channel.disappearingTimer === 86400 ? null : 86400);
              onClose();
            }}
            className="rounded-lg bg-muted px-2 py-1 hover:bg-[var(--fy-soft)]"
          >
            {channel.disappearingTimer ? "Timer Off" : "24h Timer"}
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          onMarkUnread();
          onClose();
        }}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-muted"
      >
        <MailOpen className="h-4 w-4" /> Mark as Unread
      </button>

      <div className="my-1 border-t border-border" />

      <button
        type="button"
        onClick={() => {
          onCreateTask();
          onClose();
        }}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left font-semibold text-[var(--fy-text)] hover:bg-[var(--fy-soft)]"
      >
        <ListTodo className="h-4 w-4" /> Create Task from Chat
      </button>
      <button
        type="button"
        onClick={() => {
          onExport("csv");
          onClose();
        }}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-muted"
      >
        <Download className="h-4 w-4" /> Export Transcript (CSV)
      </button>
      <button
        type="button"
        onClick={() => {
          onExport("json");
          onClose();
        }}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-muted"
      >
        <Download className="h-4 w-4" /> Export Transcript (JSON)
      </button>

      <div className="my-1 border-t border-border" />

      <button
        type="button"
        onClick={() => {
          onClear();
          onClose();
        }}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[var(--fy-rose)] hover:bg-[var(--fy-rose-bg)]"
      >
        <Trash2 className="h-4 w-4" /> Clear Chat
      </button>
      {channel.type !== "DM" ? (
        <button
          type="button"
          onClick={() => {
            onLeave();
            onClose();
          }}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[var(--fy-rose)] hover:bg-[var(--fy-rose-bg)]"
        >
          <Trash2 className="h-4 w-4" /> Leave Channel
        </button>
      ) : null}
    </div>
  );
}

function ChatMessageRow({
  msg,
  selectionMode,
  selected,
  onToggleSelect,
  onReact,
  onOpenThread,
  onToggleStar,
  onTogglePin,
  onCreateTask,
  onForward,
  onCopy,
  onDelete,
  onToggleEmbeddedTask,
  onDownloadAttachment,
}: {
  msg: ChatMessage;
  selectionMode: boolean;
  selected: boolean;
  onToggleSelect: () => void;
  onReact: (emoji: string) => void;
  onOpenThread: () => void;
  onToggleStar: () => void;
  onTogglePin: () => void;
  onCreateTask: () => void;
  onForward: () => void;
  onCopy: () => void;
  onDelete: () => void;
  onToggleEmbeddedTask: (etId: string) => void;
  onDownloadAttachment: (att: ChatAttachment) => void;
}) {
  const isStarred = msg.starredByIds.includes(CURRENT_WORKSPACE_USER_ID);
  const [actionsOpen, setActionsOpen] = useState(false);

  return (
    <div className="group relative flex gap-3 rounded-2xl p-2 transition-colors hover:bg-muted/35">
      {selectionMode ? (
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggleSelect}
          className="mt-2 h-4 w-4 accent-[var(--fy-700)]"
        />
      ) : null}

      <Avatar name={msg.senderName} tint={msg.senderTint} size={38} />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">{msg.senderName}</span>
          <span className="text-[11px] text-muted-foreground">{msg.createdAt}</span>
          {msg.pinned ? <StatusBadge tone="warning">Pinned</StatusBadge> : null}
          {isStarred ? (
            <Star className="h-3.5 w-3.5 fill-[var(--fy-amber)] text-[var(--fy-amber)]" />
          ) : null}
          {msg.forwardedFrom ? (
            <span className="text-[11px] text-muted-foreground">
              Forwarded from {msg.forwardedFrom}
            </span>
          ) : null}
        </div>

        <div className="mt-1 text-sm leading-relaxed text-foreground">
          <FormattedChatText text={msg.text} />
        </div>

        {/* Embedded Sprint / Action Checklist */}
        {msg.embeddedTasks && msg.embeddedTasks.length > 0 ? (
          <div className="mt-2.5 max-w-sm space-y-1.5 rounded-2xl border border-border bg-muted/40 p-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
              Checklist Items
            </p>
            {msg.embeddedTasks.map((et) => (
              <button
                key={et.id}
                type="button"
                onClick={() => onToggleEmbeddedTask(et.id)}
                className="flex w-full items-center gap-2 text-left text-xs"
              >
                <span
                  className={cn(
                    "grid h-4 w-4 flex-none place-items-center rounded border",
                    et.done
                      ? "border-[var(--fy-700)] bg-[var(--fy-700)] text-white"
                      : "border-border",
                  )}
                >
                  {et.done ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
                </span>
                <span className={cn(et.done && "line-through text-muted-foreground")}>
                  {et.label}
                </span>
              </button>
            ))}
          </div>
        ) : null}

        {/* Attachments */}
        {msg.attachments.map((att) => (
          <button
            key={att.id}
            type="button"
            onClick={() => onDownloadAttachment(att)}
            className="mt-2 flex w-full max-w-sm items-center justify-between gap-3 rounded-2xl border border-border bg-muted/40 p-3 text-left transition-colors hover:bg-muted"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <FileText className="h-5 w-5 flex-none text-[var(--fy-700)]" />
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold">{att.name}</span>
                <span className="block text-[11px] text-muted-foreground">
                  {att.sizeLabel} · {att.type}
                </span>
              </span>
            </span>
            <Download className="h-4 w-4 flex-none text-muted-foreground" />
          </button>
        ))}

        {/* Reactions */}
        {msg.reactions.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {msg.reactions.map((r) => {
              const mine = r.userIds.includes(CURRENT_WORKSPACE_USER_ID);
              return (
                <button
                  key={r.emoji}
                  type="button"
                  onClick={() => onReact(r.emoji)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors",
                    mine
                      ? "border-[var(--fy-600)] bg-[var(--fy-soft)] text-[var(--fy-text)]"
                      : "border-border bg-card text-muted-foreground hover:bg-muted",
                  )}
                >
                  <span>{r.emoji}</span>
                  <span>{r.userIds.length}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Thread Replies Link */}
        {msg.replies.length > 0 ? (
          <button
            type="button"
            onClick={onOpenThread}
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--fy-text)] hover:underline"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            {msg.replies.length} {msg.replies.length === 1 ? "reply" : "replies"}
          </button>
        ) : null}
      </div>

      {/* Hover Quick Actions */}
      <div className="absolute right-2 top-1 hidden items-center gap-0.5 rounded-full border border-border bg-card p-1 shadow-sm group-hover:flex">
        {["👍", "❤️", "😂"].map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => onReact(e)}
            className="grid h-7 w-7 place-items-center rounded-full text-xs hover:bg-muted"
          >
            {e}
          </button>
        ))}
        <button
          type="button"
          onClick={onOpenThread}
          title="Reply in thread"
          className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-[var(--fy-text)]"
        >
          <MessageSquare className="h-3.5 w-3.5" />
        </button>
        <div className="relative">
          <button
            type="button"
            onClick={() => setActionsOpen((o) => !o)}
            title="More message actions"
            className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground hover:bg-muted"
          >
            <MoreVertical className="h-3.5 w-3.5" />
          </button>
          {actionsOpen ? (
            <div className="absolute right-0 top-full z-30 mt-1 w-44 rounded-2xl border border-border bg-card p-1.5 text-xs shadow-[var(--fy-pop)]">
              <button
                type="button"
                onClick={() => {
                  onOpenThread();
                  setActionsOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left hover:bg-muted"
              >
                <MessageSquare className="h-3.5 w-3.5" /> Reply in thread
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleStar();
                  setActionsOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left hover:bg-muted"
              >
                <Star className="h-3.5 w-3.5" /> {isStarred ? "Unstar" : "Star"}
              </button>
              <button
                type="button"
                onClick={() => {
                  onTogglePin();
                  setActionsOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left hover:bg-muted"
              >
                <Pin className="h-3.5 w-3.5" /> {msg.pinned ? "Unpin" : "Pin"}
              </button>
              <button
                type="button"
                onClick={() => {
                  onCreateTask();
                  setActionsOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-[var(--fy-text)] hover:bg-[var(--fy-soft)]"
              >
                <ListTodo className="h-3.5 w-3.5" /> Create Task
              </button>
              <button
                type="button"
                onClick={() => {
                  onForward();
                  setActionsOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left hover:bg-muted"
              >
                <Forward className="h-3.5 w-3.5" /> Forward
              </button>
              <button
                type="button"
                onClick={() => {
                  onCopy();
                  setActionsOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left hover:bg-muted"
              >
                <Copy className="h-3.5 w-3.5" /> Copy text
              </button>
              <button
                type="button"
                onClick={() => {
                  onDelete();
                  setActionsOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-[var(--fy-rose)] hover:bg-[var(--fy-rose-bg)]"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
