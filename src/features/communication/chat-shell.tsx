"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Hash, Lock, Megaphone, Plus, Search, X } from "lucide-react";
import {
  Avatar,
  Card,
  E_OUT,
  FieldShell,
  MagneticButton,
  PageHeader,
  SelectInput,
  TextInput,
} from "@/components/shared/ui-kit";
import { CURRENT_WORKSPACE_USER_ID } from "@/mock-data/oms-modules";
import { cn } from "@/lib/utils";
import { useCIPStore } from "@/store/cip-store";
import type { ChatChannelType } from "@/types/cip";

export function ChatShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { chatChannels, teamMembers, createChannel, startOrOpenDm } = useCIPStore();

  const [sidebarFilter, setSidebarFilter] = useState("");
  const [channelPopoverOpen, setChannelPopoverOpen] = useState(false);
  const [dmPopoverOpen, setDmPopoverOpen] = useState(false);
  const [createChannelOpen, setCreateChannelOpen] = useState(false);
  const [newChannelName, setNewChannelName] = useState("");
  const [newChannelDesc, setNewChannelDesc] = useState("");
  const [newChannelType, setNewChannelType] = useState<ChatChannelType>("PUBLIC");

  const channels = chatChannels.filter(
    (c) =>
      c.type !== "DM" &&
      (!sidebarFilter.trim() ||
        c.name.toLowerCase().includes(sidebarFilter.trim().toLowerCase())),
  );
  const dms = chatChannels.filter(
    (c) =>
      c.type === "DM" &&
      (!sidebarFilter.trim() ||
        c.name.toLowerCase().includes(sidebarFilter.trim().toLowerCase())),
  );

  const isHubPage = pathname === "/chat";

  const handleCreateChannel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannelName.trim()) return;
    const created = createChannel({
      name: newChannelName,
      description: newChannelDesc,
      type: newChannelType,
    });
    setNewChannelName("");
    setNewChannelDesc("");
    setCreateChannelOpen(false);
    router.push(`/chat/channels/${created.id}`);
  };

  return (
    <div className="min-w-0">
      <PageHeader
        title="Communication Hub"
        subtitle="Real-time cohort channels, counsellor direct messages, threaded discussions, and search."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Communication", href: "/chat" },
          { label: "Messages & Channels" },
        ]}
        actions={
          <>
            <Link
              href="/announcements"
              className="fy-chip fy-focus inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium"
            >
              <Megaphone className="h-4 w-4 text-[var(--fy-700)]" />
              Announcements
            </Link>
            <MagneticButton onClick={() => setCreateChannelOpen(true)}>
              <Plus className="h-4 w-4" />
              New Channel
            </MagneticButton>
          </>
        }
      />

      <Card className="flex min-h-[70dvh] flex-col overflow-hidden p-0 lg:h-[calc(100dvh-235px)] lg:flex-row">
        {/* Left Conversations Sidebar */}
        <aside
          className={cn(
            "flex-none flex-col border-b border-border bg-muted/35 lg:w-[275px] lg:border-b-0 lg:border-r",
            isHubPage ? "flex" : "hidden lg:flex",
          )}
        >
          <div className="border-b border-border p-3.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={sidebarFilter}
                onChange={(e) => setSidebarFilter(e.target.value)}
                placeholder="Filter channels & DMs..."
                className="h-9 w-full rounded-full border border-border bg-card pl-8 pr-3 text-xs outline-none focus-visible:border-[var(--fy-600)]"
              />
            </div>

            <Link
              href="/chat"
              className={cn(
                "mt-2.5 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors",
                isHubPage
                  ? "bg-[var(--fy-soft)] text-[var(--fy-text)]"
                  : "text-muted-foreground hover:bg-card hover:text-foreground",
              )}
            >
              <Search className="h-3.5 w-3.5" />
              Message &amp; File Search
            </Link>
          </div>

          <div className="fy-scroll flex-1 space-y-5 overflow-y-auto p-3.5">
            {/* Channels */}
            <div>
              <div className="relative mb-1.5 flex items-center justify-between px-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                  Channels
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setChannelPopoverOpen((o) => !o);
                    setDmPopoverOpen(false);
                  }}
                  aria-label="Create or browse channels"
                  className="rounded-lg p-1 text-muted-foreground hover:bg-card hover:text-[var(--fy-text)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                {channelPopoverOpen ? (
                  <div className="absolute right-0 top-7 z-30 w-56 rounded-2xl border border-border bg-card p-2 shadow-[var(--fy-pop)]">
                    <button
                      type="button"
                      onClick={() => {
                        setChannelPopoverOpen(false);
                        setCreateChannelOpen(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[var(--fy-text)] hover:bg-[var(--fy-soft)]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Create New Channel
                    </button>
                  </div>
                ) : null}
              </div>

              <div className="space-y-0.5">
                {channels.map((ch) => {
                  const active = pathname === `/chat/channels/${ch.id}`;
                  return (
                    <Link
                      key={ch.id}
                      href={`/chat/channels/${ch.id}`}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-[13.5px] transition-colors",
                        active
                          ? "bg-[var(--fy-soft)] font-semibold text-foreground"
                          : "text-muted-foreground hover:bg-card hover:text-foreground",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {ch.type === "PRIVATE" ? (
                          <Lock className="h-3.5 w-3.5 flex-none text-[var(--fy-faint)]" />
                        ) : (
                          <Hash className="h-3.5 w-3.5 flex-none text-[var(--fy-faint)]" />
                        )}
                        <span className="truncate">{ch.name}</span>
                      </span>
                      {ch.unreadCount > 0 ? (
                        <span className="rounded-full bg-[var(--fy-700)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {ch.unreadCount}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Direct Messages */}
            <div>
              <div className="relative mb-1.5 flex items-center justify-between px-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                  Direct Messages
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDmPopoverOpen((o) => !o);
                    setChannelPopoverOpen(false);
                  }}
                  aria-label="Start new direct message"
                  className="rounded-lg p-1 text-muted-foreground hover:bg-card hover:text-[var(--fy-text)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                {dmPopoverOpen ? (
                  <div className="absolute right-0 top-7 z-30 w-60 rounded-2xl border border-border bg-card p-2 shadow-[var(--fy-pop)]">
                    <p className="px-2 py-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                      Start DM With
                    </p>
                    {teamMembers
                      .filter((m) => m.id !== CURRENT_WORKSPACE_USER_ID)
                      .map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            const dm = startOrOpenDm(m.id);
                            setDmPopoverOpen(false);
                            if (dm) router.push(`/chat/dm/${dm.id}`);
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-medium hover:bg-muted"
                        >
                          <Avatar name={m.name} tint={m.tint} size={22} />
                          <span className="truncate">{m.name}</span>
                        </button>
                      ))}
                  </div>
                ) : null}
              </div>

              <div className="space-y-0.5">
                {dms.map((dm) => {
                  const active = pathname === `/chat/dm/${dm.id}`;
                  const otherId = dm.memberIds.find((id) => id !== CURRENT_WORKSPACE_USER_ID);
                  const member = teamMembers.find((m) => m.id === otherId);
                  return (
                    <Link
                      key={dm.id}
                      href={`/chat/dm/${dm.id}`}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-[13.5px] transition-colors",
                        active
                          ? "bg-[var(--fy-soft)] font-semibold text-foreground"
                          : "text-muted-foreground hover:bg-card hover:text-foreground",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="relative flex-none">
                          <Avatar
                            name={dm.name}
                            tint={member?.tint ?? "#cdeedb"}
                            size={24}
                          />
                          {member?.online ? (
                            <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-[var(--fy-700)] ring-2 ring-card" />
                          ) : null}
                        </span>
                        <span className="truncate">{dm.name}</span>
                      </span>
                      {dm.unreadCount > 0 ? (
                        <span className="rounded-full bg-[var(--fy-700)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {dm.unreadCount}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>

        {/* Conversation / Hub Area */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">{children}</div>
      </Card>

      {/* Create Channel Modal */}
      <AnimatePresence>
        {createChannelOpen ? (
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
              onClick={() => setCreateChannelOpen(false)}
            />
            <motion.form
              onSubmit={handleCreateChannel}
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22, ease: E_OUT }}
              className="relative z-10 w-full max-w-md space-y-4 rounded-[24px] bg-card p-6 shadow-[var(--fy-pop)]"
            >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="text-lg font-semibold">Create New Channel</h2>
                <button
                  type="button"
                  onClick={() => setCreateChannelOpen(false)}
                  className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <FieldShell label="Channel Name" required>
                <TextInput
                  value={newChannelName}
                  onChange={(e) => setNewChannelName(e.target.value)}
                  placeholder="e.g. scholarship-essays"
                  required
                  autoFocus
                />
              </FieldShell>
              <FieldShell label="Visibility">
                <SelectInput
                  value={newChannelType}
                  onChange={(e) => setNewChannelType(e.target.value as ChatChannelType)}
                >
                  <option value="PUBLIC">Public (all workspace members)</option>
                  <option value="PRIVATE">Private (invite-only)</option>
                </SelectInput>
              </FieldShell>
              <FieldShell label="Description">
                <TextInput
                  value={newChannelDesc}
                  onChange={(e) => setNewChannelDesc(e.target.value)}
                  placeholder="What is this channel used for?"
                />
              </FieldShell>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateChannelOpen(false)}
                  className="fy-ghost h-10 rounded-full px-4 text-xs font-medium"
                >
                  Cancel
                </button>
                <MagneticButton type="submit" className="!h-10 !px-5 !text-sm">
                  Create Channel
                </MagneticButton>
              </div>
            </motion.form>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
