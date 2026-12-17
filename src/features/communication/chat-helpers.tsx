"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Forward,
  ListTodo,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  Avatar,
  E_OUT,
  FieldShell,
  MagneticButton,
  SelectInput,
  TextInput,
} from "@/components/shared/ui-kit";
import { TASK_PROJECTS } from "@/mock-data/oms-modules";
import { cn } from "@/lib/utils";
import { useCIPStore } from "@/store/cip-store";
import type { ChatChannel, TaskPriority } from "@/types/cip";

export function FormattedChatText({ text }: { text: string }) {
  if (!text) return null;
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|@[a-zA-Z0-9._-]+)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
          return (
            <strong key={i} className="font-semibold text-foreground">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
          return (
            <em key={i} className="italic">
              {part.slice(1, -1)}
            </em>
          );
        }
        if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
          return (
            <code
              key={i}
              className="rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[12.5px] text-[var(--fy-text)]"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        if (part.startsWith("@")) {
          return (
            <span
              key={i}
              className="rounded-md bg-[var(--fy-soft)] px-1 py-0.5 font-semibold text-[var(--fy-text)]"
            >
              {part}
            </span>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

const EMOJI_GROUPS = [
  {
    label: "Quick Reactions",
    emojis: ["👍", "❤️", "😂", "🔥", "🎉", "🙌", "🚀", "👀", "👏", "✅", "💯", "🤔"],
  },
  {
    label: "Smileys & Study",
    emojis: ["😊", "😅", "😍", "🥳", "🤝", "💡", "📄", "🎓", "✈️", "🛂", "🏦", "📅"],
  },
];

export function EmojiPickerPopover({
  onSelect,
  onClose,
}: {
  onSelect: (emoji: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="w-64 rounded-2xl border border-border bg-card p-3 shadow-[var(--fy-pop)]">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
          Pick Emoji
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full p-1 text-muted-foreground hover:bg-muted"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="space-y-2.5">
        {EMOJI_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-1 text-[10.5px] font-medium text-muted-foreground">{group.label}</p>
            <div className="grid grid-cols-6 gap-1">
              {group.emojis.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    onSelect(emoji);
                    onClose();
                  }}
                  className="grid h-8 w-8 place-items-center rounded-lg text-base hover:bg-muted"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SimulatedCallRoom({
  title,
  audioOnly,
  onLeave,
}: {
  title: string;
  audioOnly: boolean;
  onLeave: () => void;
}) {
  const [connected, setConnected] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(audioOnly);
  const [speakerOff, setSpeakerOff] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setConnected(true), 1600);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!connected) return;
    const iv = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(iv);
  }, [connected]);

  const formattedTime = `${String(Math.floor(elapsedSec / 60)).padStart(2, "0")}:${String(
    elapsedSec % 60,
  ).padStart(2, "0")}`;

  return (
    <motion.div
      className="fixed inset-0 z-[75] grid place-items-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="absolute inset-0 bg-[rgb(13_24_17/0.65)] backdrop-blur-sm" />
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.24, ease: E_OUT }}
        className="fy-swirl relative z-10 flex w-full max-w-lg flex-col items-center rounded-[28px] p-8 text-center shadow-[var(--fy-pop)]"
      >
        <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em]">
          {audioOnly ? "Voice Call (Frontend Demo)" : "Video Call (Frontend Demo)"}
        </span>
        <div className="mt-6">
          <Avatar name={title} tint="#cdeedb" size={84} ring="rgba(255,255,255,0.35)" />
        </div>
        <h2 className="mt-4 text-2xl font-semibold tracking-tight">{title}</h2>
        <p className="mt-1 text-sm text-white/80">
          {connected ? `Connected · ${formattedTime}` : "Ringing..."}
        </p>
        {!audioOnly && !camOff ? (
          <div className="mt-5 w-full rounded-2xl border border-white/15 bg-black/25 p-4 text-xs text-white/80">
            Local camera &amp; screen preview active in simulated call room.
          </div>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setMicMuted((m) => !m)}
            aria-label={micMuted ? "Unmute microphone" : "Mute microphone"}
            className={cn(
              "grid h-12 w-12 place-items-center rounded-full transition-colors",
              micMuted ? "bg-[var(--fy-rose)] text-white" : "bg-white/15 hover:bg-white/25",
            )}
          >
            {micMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </button>

          {!audioOnly ? (
            <button
              type="button"
              onClick={() => setCamOff((c) => !c)}
              aria-label={camOff ? "Turn camera on" : "Turn camera off"}
              className={cn(
                "grid h-12 w-12 place-items-center rounded-full transition-colors",
                camOff ? "bg-[var(--fy-rose)] text-white" : "bg-white/15 hover:bg-white/25",
              )}
            >
              {camOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => setSpeakerOff((s) => !s)}
            aria-label={speakerOff ? "Unmute speaker" : "Mute speaker"}
            className={cn(
              "grid h-12 w-12 place-items-center rounded-full transition-colors",
              speakerOff ? "bg-white/30" : "bg-white/15 hover:bg-white/25",
            )}
          >
            {speakerOff ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={onLeave}
            aria-label="End call"
            className="inline-flex h-12 items-center gap-2 rounded-full bg-[var(--fy-rose)] px-6 text-sm font-semibold text-white hover:opacity-90"
          >
            <PhoneOff className="h-4 w-4" />
            End Call
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function SimulatedCallOverlay({
  open,
  title,
  audioOnly,
  onLeave,
}: {
  open: boolean;
  title: string;
  audioOnly: boolean;
  onLeave: () => void;
}) {
  return (
    <AnimatePresence>
      {open ? (
        <SimulatedCallRoom
          key={`${title}-${audioOnly ? "audio" : "video"}`}
          title={title}
          audioOnly={audioOnly}
          onLeave={onLeave}
        />
      ) : null}
    </AnimatePresence>
  );
}

function CreateTaskFromChatForm({
  onClose,
  initialDescription,
  sourceLabel,
}: {
  onClose: () => void;
  initialDescription?: string;
  sourceLabel: string;
}) {
  const { createTask, teamMembers } = useCIPStore();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState(initialDescription || "");
  const [project, setProject] = useState(TASK_PROJECTS[0]);
  const [priority, setPriority] = useState<TaskPriority>("Medium");
  const [assigneeId, setAssigneeId] = useState("tm-self");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createTask({
      title: title.trim(),
      subtitle: `Created from ${sourceLabel}`,
      description: description.trim() || `Action item captured in ${sourceLabel}`,
      project,
      priority,
      assigneeId,
    });
    setTitle("");
    setDescription("");
    onClose();
  };

  return (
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
        onClick={onClose}
      />
      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.22, ease: E_OUT }}
        className="relative z-10 w-full max-w-lg space-y-4 rounded-[24px] bg-card p-6 shadow-[var(--fy-pop)]"
      >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--fy-soft)] text-[var(--fy-700)]">
                  <ListTodo className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-semibold">Create Task from Chat</h2>
                  <p className="text-xs text-muted-foreground">Source: {sourceLabel}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <FieldShell label="Task Title" required>
              <TextInput
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Upload revised SOP draft before Friday"
                required
                autoFocus
              />
            </FieldShell>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FieldShell label="Project">
                <SelectInput value={project} onChange={(e) => setProject(e.target.value)}>
                  {TASK_PROJECTS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>
              <FieldShell label="Priority">
                <SelectInput
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </SelectInput>
              </FieldShell>
              <FieldShell label="Assignee">
                <SelectInput value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
                  {teamMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </SelectInput>
              </FieldShell>
            </div>

            <FieldShell label="Description">
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Context from chat..."
                className="w-full rounded-xl border-[1.5px] border-border bg-muted p-3 text-sm outline-none focus-visible:border-[var(--fy-600)]"
              />
            </FieldShell>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="fy-ghost h-10 rounded-full px-4 text-xs font-medium"
              >
                Cancel
              </button>
              <MagneticButton type="submit" className="!h-10 !px-5 !text-sm">
                Create Task
              </MagneticButton>
            </div>
          </motion.form>
        </motion.div>
  );
}

export function CreateTaskFromChatModal({
  open,
  onClose,
  initialDescription,
  sourceLabel,
}: {
  open: boolean;
  onClose: () => void;
  initialDescription?: string;
  sourceLabel: string;
}) {
  return (
    <AnimatePresence>
      {open ? (
        <CreateTaskFromChatForm
          key={`${sourceLabel}-${initialDescription ?? ""}`}
          onClose={onClose}
          initialDescription={initialDescription}
          sourceLabel={sourceLabel}
        />
      ) : null}
    </AnimatePresence>
  );
}

export function ForwardMessageModal({
  open,
  onClose,
  channels,
  onForward,
}: {
  open: boolean;
  onClose: () => void;
  channels: ChatChannel[];
  onForward: (targetChannelId: string) => void;
}) {
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[74] grid place-items-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            aria-label="Close forward modal"
            className="absolute inset-0 bg-[rgb(13_24_17/0.45)] backdrop-blur-[3px]"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.2, ease: E_OUT }}
            className="relative z-10 w-full max-w-md rounded-[24px] bg-card p-6 shadow-[var(--fy-pop)]"
          >
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Forward className="h-4 w-4 text-[var(--fy-700)]" />
                <h2 className="text-lg font-semibold">Forward Message</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="fy-scroll max-h-72 space-y-1.5 overflow-y-auto">
              {channels.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onForward(c.id);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm hover:bg-muted"
                >
                  <span className="font-medium">
                    {c.type === "DM" ? c.name : `#${c.name}`}
                  </span>
                  <Send className="h-3.5 w-3.5 text-[var(--fy-700)]" />
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
