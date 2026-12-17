"use client";

import { useParams } from "next/navigation";

import { ConversationView } from "@/features/communication/conversation-view";

export default function ChatChannelPage() {
  const params = useParams<{ id: string }>();
  const channelId = typeof params?.id === "string" ? params.id : "";

  return <ConversationView channelId={channelId} />;
}
