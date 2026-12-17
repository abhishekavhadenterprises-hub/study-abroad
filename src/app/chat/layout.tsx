import type { ReactNode } from "react";

import { ChatShell } from "@/features/communication/chat-shell";

export default function ChatModuleLayout({ children }: { children: ReactNode }) {
  return <ChatShell>{children}</ChatShell>;
}
