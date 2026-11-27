// Chat · lógica pura del hilo, burbujas y composer.
export { groupChatMessages } from "./chatLogic";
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
export type {
  KapiChatDividerClassNames,
  KapiChatDividerProps,
  KapiChatDividerVariant
} from "./KapiChatDivider";
export type {
  KapiChatConversation,
  KapiChatListClassNames,
  KapiChatListLabels,
  KapiChatListProps
} from "./KapiChatList";
export type { KapiChatThreadClassNames, KapiChatThreadLabels, KapiChatThreadProps } from "./KapiChatThread";
export type { KapiComposerClassNames, KapiComposerLabels, KapiComposerProps } from "./KapiComposer";
export type {
  KapiMessageBubbleClassNames,
  KapiMessageBubbleLabels,
  KapiMessageBubbleProps
} from "./KapiMessageBubble";
export type {
  KapiTypingIndicatorClassNames,
  KapiTypingIndicatorLabels,
  KapiTypingIndicatorProps
} from "./KapiTypingIndicator";
