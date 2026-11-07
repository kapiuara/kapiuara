// Chat · lógica pura del hilo, burbujas y composer.
export {
  groupChatMessages,
  /** @deprecated Interno; usa `KapiChatThread` en su lugar. Se quita en 1.0. */
  shouldFollowBottom,
  /** @deprecated Interno; usa `KapiTypingIndicator` en su lugar. Se quita en 1.0. */
  typingText
} from "./chatLogic";
export { KapiChatDivider } from "./KapiChatDivider";
export { DEFAULT_CHAT_LIST_LABELS, KapiChatList } from "./KapiChatList";
export { DEFAULT_COMPOSER_LABELS, KapiComposer } from "./KapiComposer";
export { DEFAULT_CHAT_THREAD_LABELS, KapiChatThread } from "./KapiChatThread";
export { DEFAULT_MESSAGE_BUBBLE_LABELS, KapiMessageBubble } from "./KapiMessageBubble";
export { DEFAULT_TYPING_INDICATOR_LABELS, KapiTypingIndicator } from "./KapiTypingIndicator";
export type {
  KapiChatEntry,
  KapiChatGroupOptions,
  KapiChatGrouping,
  KapiChatMessage,
  KapiChatStatus
} from "./chatLogic";
export type { KapiChatDividerProps, KapiChatDividerVariant, KapiChatDividerTone } from "./KapiChatDivider";
export type { KapiChatConversation, KapiChatListLabels, KapiChatListProps } from "./KapiChatList";
export type { KapiChatThreadLabels, KapiChatThreadProps } from "./KapiChatThread";
export type { KapiComposerLabels, KapiComposerProps } from "./KapiComposer";
export type { KapiMessageBubbleLabels, KapiMessageBubbleProps } from "./KapiMessageBubble";
export type { KapiTypingIndicatorLabels, KapiTypingIndicatorProps } from "./KapiTypingIndicator";
