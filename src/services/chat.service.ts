import type { ChatChannel, ChatMessage } from "@/types/cip";
import { triggerDownload } from "@/services/tasks.service";

export function exportChannelTranscript(
  channel: ChatChannel,
  messages: ChatMessage[],
  format: "csv" | "json",
): void {
  const safeName = channel.name.toLowerCase().replace(/[^a-z0-9-_]+/g, "-");
  if (format === "json") {
    triggerDownload(
      JSON.stringify({ channel: channel.name, type: channel.type, messages }, null, 2),
      "application/json",
      `cip-chat-${safeName}-${Date.now()}.json`,
    );
    return;
  }

  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const headers = ["Time", "Sender", "Message", "Pinned", "Attachments", "Replies"];
  const rows = messages.map((m) =>
    [
      escapeCsv(m.createdAt),
      escapeCsv(m.senderName),
      escapeCsv(m.text),
      m.pinned ? "Yes" : "No",
      escapeCsv(m.attachments.map((a) => a.name).join("; ")),
      String(m.replies.length),
    ].join(","),
  );
  triggerDownload(
    [headers.join(","), ...rows].join("\n"),
    "text/csv;charset=utf-8;",
    `cip-chat-${safeName}-${Date.now()}.csv`,
  );
}
