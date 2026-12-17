"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ExternalLink, Minimize2, Maximize2, Send, Smile, X } from "lucide-react";
import { Avatar, E_OUT } from "@/components/shared/ui-kit";
import { cn } from "@/lib/utils";
import { useCIPStore } from "@/store/cip-store";
import { EmojiPickerPopover, FormattedChatText } from "./chat-helpers";

export function QuickChatDrawer() {
  const {
    quickChatOpen,
    setQuickChatOpen,
    chatChannels,
    chatMessages,
    sendChatMessage,
  } = useCIPStore();

  const [selectedId, setSelectedId] = useState("dm-ashwini");
  const [minimized, setMinimized] = useState(false);
  const [draft, setDraft] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);

  const quickTabs = chatChannels.slice(0, 4);
  const activeChannel =
    chatChannels.find((c) => c.id === selectedId) ?? chatChannels[0] ?? null;
  const messages = chatMessages.filter((m) => m.channelId === activeChannel?.id);

  const handleSend = () => {
    if (!draft.trim() || !activeChannel) return;
    sendChatMessage(activeChannel.id, { text: draft });
    setDraft("");
  };

  return (
    <AnimatePresence>
      {quickChatOpen && activeChannel ? (
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.96 }}
          transition={{ duration: 0.22, ease: E_OUT }}
          className={cn(
            "fy-no-print fixed bottom-4 right-4 z-[70] flex w-[380px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[26px] border border-border bg-card shadow-[var(--fy-pop)]",
            minimized ? "h-16" : "h-[480px]",
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border bg-muted/50 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--fy-700)]" />
              <span className="text-sm font-semibold">Quick Chat</span>
            </div>
            <div className="flex items-center gap-1">
              <Link
                href={
                  activeChannel.type === "DM"
                    ? `/chat/dm/${activeChannel.id}`
                    : `/chat/channels/${activeChannel.id}`
                }
                onClick={() => setQuickChatOpen(false)}
                title="Open full chat"
                className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setMinimized((m) => !m)}
                aria-label={minimized ? "Expand Quick Chat" : "Minimize Quick Chat"}
                className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground"
              >
                {minimized ? (
                  <Maximize2 className="h-3.5 w-3.5" />
                ) : (
                  <Minimize2 className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setQuickChatOpen(false)}
                aria-label="Close Quick Chat"
                className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {!minimized ? (
            <>
              {/* Quick Channel / DM Tabs */}
              <div className="fy-noscroll flex gap-1.5 overflow-x-auto border-b border-border px-3 py-2">
                {quickTabs.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedId(ch.id)}
                    className={cn(
                      "flex-none rounded-full px-3 py-1 text-xs font-medium transition-colors",
                      activeChannel.id === ch.id
                        ? "fy-primary text-white"
                        : "bg-muted text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {ch.type === "DM" ? ch.name.split(" ")[0] : `#${ch.name}`}
                  </button>
                ))}
              </div>

              {/* Messages */}
              <div className="fy-scroll flex-1 space-y-3 overflow-y-auto p-3.5">
                {messages.map((m) => (
                  <div key={m.id} className="flex gap-2.5">
                    <Avatar name={m.senderName} tint={m.senderTint} size={28} />
                    <div className="min-w-0 flex-1 rounded-2xl bg-muted/50 px-3 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold">{m.senderName}</span>
                        <span className="text-[10px] text-muted-foreground">{m.createdAt}</span>
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed">
                        <FormattedChatText text={m.text} />
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Composer */}
              <div className="relative flex items-center gap-1.5 border-t border-border p-3">
                {emojiOpen ? (
                  <div className="absolute bottom-full left-2 mb-2">
                    <EmojiPickerPopover
                      onSelect={(e) => setDraft((prev) => prev + e)}
                      onClose={() => setEmojiOpen(false)}
                    />
                  </div>
                ) : null}
                <button
                  type="button"
                  onClick={() => setEmojiOpen((o) => !o)}
                  className="grid h-9 w-9 flex-none place-items-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
                >
                  <Smile className="h-4 w-4" />
                </button>
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSend();
                  }}
                  placeholder={`Message ${activeChannel.type === "DM" ? activeChannel.name : `#${activeChannel.name}`}...`}
                  className="h-9 min-w-0 flex-1 rounded-full border border-border bg-muted px-3.5 text-xs outline-none focus-visible:border-[var(--fy-600)]"
                />
                <button
                  type="button"
                  onClick={handleSend}
                  aria-label="Send quick message"
                  className="fy-primary grid h-9 w-9 flex-none place-items-center rounded-full"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </>
          ) : null}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
