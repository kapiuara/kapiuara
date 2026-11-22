// Display · badges, avatares…
export {
  KapiBadge,
  /** @deprecated Interno; usa `KapiNavBadge` en su lugar. Se quita en 1.0. */
  badgeClasses
} from "./KapiBadge";
export type {
  KapiBadgeAppearance,
  KapiBadgeProps,
  KapiBadgeSize,
  KapiBadgeTone,
  KapiBadgeVariant
} from "./KapiBadge";
export { KapiAvatar } from "./KapiAvatar";
export type { KapiAvatarColor, KapiAvatarProps, KapiAvatarSize, KapiAvatarTone } from "./KapiAvatar";
export {
  /** @deprecated Interno; usa `KapiAvatar` en su lugar. Se quita en 1.0. */
  colorIndexFrom,
  /** @deprecated Interno; usa `KapiAvatar` o `KapiAccountMenu` o `KapiRailAccount` en su lugar. Se quita en 1.0. */
  initialsFrom
} from "./avatarLogic";
export { KapiStat } from "./KapiStat";
export type { KapiStatProps } from "./KapiStat";
export {
  /** @deprecated Interno; usa `KapiStat` en su lugar. Se quita en 1.0. */
  statClasses
} from "./statLogic";
export type { KapiStatTone } from "./statLogic";
export { KapiTimeline } from "./KapiTimeline";
export type { KapiTimelineItem, KapiTimelineProps } from "./KapiTimeline";
export {
  /** @deprecated Interno; usa `KapiTimeline` en su lugar. Se quita en 1.0. */
  showConnector,
  /** @deprecated Interno; usa `KapiTimeline` en su lugar. Se quita en 1.0. */
  timelineDotClass
} from "./timelineLogic";
export type { KapiTimelineTone } from "./timelineLogic";
export {
  KapiDescriptionList,
  /** @deprecated Interno, se quita en 1.0. */
  descriptionListClasses
} from "./KapiDescriptionList";
export type { KapiDescriptionItem, KapiDescriptionListProps } from "./KapiDescriptionList";
export { KapiTag, DEFAULT_TAG_LABELS } from "./KapiTag";
export type { KapiTagLabels, KapiTagProps } from "./KapiTag";
export {
  /** @deprecated Interno; usa `KapiTag` en su lugar. Se quita en 1.0. */
  tagClasses
} from "./tagLogic";
export type { KapiTagClassesInput, KapiTagSize, KapiTagTone } from "./tagLogic";
export { KapiIconTile } from "./KapiIconTile";
export type { KapiIconTileProps } from "./KapiIconTile";
export {
  /** @deprecated Interno; usa `KapiIconTile` en su lugar. Se quita en 1.0. */
  iconTileClasses,
  /** @deprecated Interno; usa `KapiIconTile` en su lugar. Se quita en 1.0. */
  iconTileSizePx,
  /** @deprecated Interno; usa `KapiIconTile` en su lugar. Se quita en 1.0. */
  iconTileRadiusPx
} from "./iconTileLogic";
export type { KapiIconTileSize, KapiIconTileTone } from "./iconTileLogic";
export { DEFAULT_AVATAR_GROUP_LABELS, KapiAvatarGroup } from "./KapiAvatarGroup";
export type {
  KapiAvatarGroupClassNames,
  KapiAvatarGroupItem,
  KapiAvatarGroupLabels,
  KapiAvatarGroupProps
} from "./KapiAvatarGroup";
export {
  /** @deprecated Interno; usa `KapiAvatarGroup` en su lugar. Se quita en 1.0. */
  splitAvatarGroup,
  /** @deprecated Interno; usa `KapiAvatarGroup` en su lugar. Se quita en 1.0. */
  overflowLabel,
  /** @deprecated Interno; usa `KapiAvatarGroup` en su lugar. Se quita en 1.0. */
  avatarOverlapPx
} from "./avatarGroupLogic";
export { KapiAnnotation } from "./KapiAnnotation";
export type { KapiAnnotationProps } from "./KapiAnnotation";
export {
  /** @deprecated Interno; usa `KapiAnnotation` en su lugar. Se quita en 1.0. */
  annotationClasses,
  /** @deprecated Interno; usa `KapiAnnotation` en su lugar. Se quita en 1.0. */
  annotationRole
} from "./annotationLogic";
export type { KapiAnnotationUnderline, KapiAnnotationTone, KapiAnnotationRole } from "./annotationLogic";
export { KapiFileViewer, DEFAULT_FILE_VIEWER_LABELS } from "./KapiFileViewer";
export type { KapiFileViewerLabels, KapiFileViewerProps } from "./KapiFileViewer";
export { KapiFileItem, KapiFileList } from "./KapiFileItem";
export type { KapiFileItemProps, KapiFileListProps } from "./KapiFileItem";
export {
  /** @deprecated Interno; usa `KapiFileItem` en su lugar. Se quita en 1.0. */
  fileItemKind,
  /** @deprecated Interno; usa `KapiFileItem` en su lugar. Se quita en 1.0. */
  fileMetaParts
} from "./fileItemLogic";
export { KapiComment } from "./KapiComment";
export type { KapiCommentProps } from "./KapiComment";
export { KapiCommentComposer, DEFAULT_COMMENT_COMPOSER_LABELS } from "./KapiCommentComposer";
export type { KapiCommentComposerLabels, KapiCommentComposerProps } from "./KapiCommentComposer";
export {
  /** @deprecated Interno; usa `KapiCommentComposer` o `KapiComposer` en su lugar. Se quita en 1.0. */
  canSubmitComment,
  /** @deprecated Interno; usa `KapiComposer` o `KapiCommentComposer` en su lugar. Se quita en 1.0. */
  isSubmitShortcut
} from "./commentLogic";
export type { KapiSubmitShortcut } from "./commentLogic";
export { KapiTruncate } from "./KapiTruncate";
export type { KapiTruncateProps } from "./KapiTruncate";
export {
  /** @deprecated Interno; usa `KapiTruncate` en su lugar. Se quita en 1.0. */
  isTruncated
} from "./truncateLogic";
export { KapiText } from "./KapiText";
export type { KapiTextElement, KapiTextProps } from "./KapiText";
export { KapiTitle } from "./KapiTitle";
export type { KapiTitleProps } from "./KapiTitle";
export { KapiAnchor } from "./KapiAnchor";
export type { KapiAnchorProps, KapiAnchorUnderline } from "./KapiAnchor";
export type { KapiTextAlign, KapiTextSize, KapiTextTone, KapiTextWeight, KapiTitleLevel } from "./textLogic";
export { KapiHighlight } from "./KapiHighlight";
export type { KapiHighlightProps, KapiHighlightSegment } from "./KapiHighlight";
export { splitByQuery } from "./highlightLogic";
export { KapiCodeBlock, DEFAULT_CODE_BLOCK_LABELS } from "./KapiCodeBlock";
export type { KapiCodeBlockLabels, KapiCodeBlockProps } from "./KapiCodeBlock";
export { KapiDiff, DEFAULT_DIFF_LABELS } from "./KapiDiff";
export type {
  KapiDiffHunk,
  KapiDiffKind,
  KapiDiffLabels,
  KapiDiffLine,
  KapiDiffProps,
  KapiDiffRow,
  KapiDiffView
} from "./KapiDiff";
export { diffHunks, diffLines, diffRows } from "./diffLogic";
