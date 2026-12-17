"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FileText, Hash, Search, UserRound } from "lucide-react";
import { Avatar, EmptyState, SegmentedPills, StatusBadge } from "@/components/shared/ui-kit";
import { useCIPStore } from "@/store/cip-store";
import { FormattedChatText } from "./chat-helpers";

type SearchTab = "All" | "Messages" | "Files" | "People";

export function MessageSearchView() {
  const { chatMessages, chatChannels, teamMembers } = useCIPStore();
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<SearchTab>("All");

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    const msgEntries = chatMessages.map((m) => {
      const ch = chatChannels.find((c) => c.id === m.channelId);
      const href = ch?.type === "DM" ? `/chat/dm/${m.channelId}` : `/chat/channels/${m.channelId}`;
      const channelLabel = ch ? (ch.type === "DM" ? `DM · ${ch.name}` : `#${ch.name}`) : "Channel";
      return {
        id: `m-${m.id}`,
        kind: "Messages" as const,
        title: m.senderName,
        tint: m.senderTint,
        channelLabel,
        text: m.text,
        time: m.createdAt,
        href,
      };
    });

    const fileEntries = chatMessages.flatMap((m) => {
      const ch = chatChannels.find((c) => c.id === m.channelId);
      const href = ch?.type === "DM" ? `/chat/dm/${m.channelId}` : `/chat/channels/${m.channelId}`;
      const channelLabel = ch ? (ch.type === "DM" ? `DM · ${ch.name}` : `#${ch.name}`) : "Channel";
      return m.attachments.map((att) => ({
        id: `f-${att.id}`,
        kind: "Files" as const,
        title: m.senderName,
        tint: m.senderTint,
        channelLabel,
        text: `${att.name} (${att.sizeLabel})`,
        time: att.uploadedAt,
        href,
      }));
    });

    const peopleEntries = teamMembers.map((tm) => {
      const dm = chatChannels.find((c) => c.type === "DM" && c.memberIds.includes(tm.id));
      return {
        id: `p-${tm.id}`,
        kind: "People" as const,
        title: tm.name,
        tint: tm.tint,
        channelLabel: tm.department,
        text: `${tm.role} · ${tm.email}`,
        time: tm.online ? "Online" : "Offline",
        href: dm ? `/chat/dm/${dm.id}` : "/chat/channels/ch-general",
      };
    });

    const combined = [...msgEntries, ...fileEntries, ...peopleEntries];
    return combined.filter((item) => {
      if (activeTab !== "All" && item.kind !== activeTab) return false;
      if (!q) return true;
      return `${item.title} ${item.channelLabel} ${item.text}`.toLowerCase().includes(q);
    });
  }, [activeTab, chatChannels, chatMessages, query, teamMembers]);

  return (
    <div className="flex h-full flex-col bg-card">
      <div className="border-b border-border p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search messages, files, channels, or counsellors..."
              className="h-11 w-full rounded-full border border-border bg-muted pl-10 pr-4 text-sm outline-none focus-visible:border-[var(--fy-600)]"
            />
          </div>

          <SegmentedPills<SearchTab>
            id="chat-search-tab"
            label="Filter search results"
            value={activeTab}
            onChange={setActiveTab}
            options={[
              { id: "All", label: "All" },
              { id: "Messages", label: "Messages" },
              { id: "Files", label: "Files" },
              { id: "People", label: "People" },
            ]}
          />
        </div>
      </div>

      <div className="fy-scroll flex-1 space-y-3 overflow-y-auto p-5">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {entries.length} {activeTab === "All" ? "results" : activeTab.toLowerCase()}
            {query.trim() ? ` matching "${query.trim()}"` : ""}
          </span>
          <Link
            href="/chat/channels/ch-general"
            className="inline-flex items-center gap-1 font-semibold text-[var(--fy-text)] hover:underline"
          >
            <Hash className="h-3.5 w-3.5" />
            Open #general
          </Link>
        </div>

        {entries.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No matches found"
            description="Try searching a different keyword, filename, or counsellor name."
          />
        ) : (
          <div className="grid gap-2.5">
            {entries.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="flex items-start gap-3 rounded-2xl border border-border bg-muted/35 p-4 transition-colors hover:border-[var(--fy-600)] hover:bg-[var(--fy-soft)]/45"
              >
                <Avatar name={item.title} tint={item.tint} size={36} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold">{item.title}</span>
                    <StatusBadge tone="neutral">{item.channelLabel}</StatusBadge>
                    <span className="text-[11px] text-muted-foreground">{item.time}</span>
                    {item.kind === "Files" ? (
                      <FileText className="h-3.5 w-3.5 text-[var(--fy-700)]" />
                    ) : item.kind === "People" ? (
                      <UserRound className="h-3.5 w-3.5 text-[var(--fy-700)]" />
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    <FormattedChatText text={item.text} />
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
