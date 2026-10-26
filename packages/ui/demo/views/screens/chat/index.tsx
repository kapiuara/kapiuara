import type { ReactNode } from "react";
import type { ScreenCtx } from "../screenCtx";
import { ChatPanel } from "./ChatPanel";
import { ChatView } from "./ChatView";

/** Sección del grupo "Pantallas" que es la app de Chat. */
export const CHAT_SECTION = "chat";

/** Pantalla de Chat, o `null` si la sección no es suya. */
export const renderChat = (
  section: string,
  ctx: ScreenCtx
): { panel: ReactNode; content: ReactNode } | null =>
  section === CHAT_SECTION ? { panel: <ChatPanel ctx={ctx} />, content: <ChatView /> } : null;
