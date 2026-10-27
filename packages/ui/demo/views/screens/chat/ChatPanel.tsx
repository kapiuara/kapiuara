import { KapiChatList, KapiContextSlot } from "@kapiuara/ui";
import type { ScreenCtx } from "../screenCtx";
import { conversationItems, openConversation, useChatStore } from "./store";
import "./chat.css";

/** Panel de contexto del Chat: la lista de conversaciones. */
export const ChatPanel = ({ ctx }: { ctx: ScreenCtx }) => {
  const state = useChatStore();
  return (
    <KapiContextSlot title="Chat">
      <KapiChatList items={conversationItems(state)} activeId={state.activeId} onSelect={openConversation} />
      <div className="scr-ctx__toggle">{ctx.demoChrome}</div>
    </KapiContextSlot>
  );
};
