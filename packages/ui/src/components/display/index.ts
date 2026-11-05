// Display · badges, avatares…
export { KapiBadge, badgeClasses } from "./KapiBadge";
export type {
  KapiBadgeAppearance,
  KapiBadgeProps,
  KapiBadgeSize,
  KapiBadgeTone,
  KapiBadgeVariant
} from "./KapiBadge";
export { KapiAvatar } from "./KapiAvatar";
export type { KapiAvatarColor, KapiAvatarProps, KapiAvatarSize, KapiAvatarTone } from "./KapiAvatar";
export { colorIndexFrom, initialsFrom } from "./avatarLogic";
export { KapiStat } from "./KapiStat";
export type { KapiStatProps } from "./KapiStat";
export { statClasses } from "./statLogic";
export type { KapiStatTone } from "./statLogic";
export { KapiTimeline } from "./KapiTimeline";
export type { KapiTimelineItem, KapiTimelineProps } from "./KapiTimeline";
export { showConnector, timelineDotClass } from "./timelineLogic";
export type { KapiTimelineTone } from "./timelineLogic";
export { KapiDescriptionList, descriptionListClasses } from "./KapiDescriptionList";
export type { KapiDescriptionItem, KapiDescriptionListProps } from "./KapiDescriptionList";
export { KapiTag, DEFAULT_TAG_LABELS } from "./KapiTag";
export type { KapiTagLabels, KapiTagProps } from "./KapiTag";
export { tagClasses } from "./tagLogic";
export type { KapiTagClassesInput, KapiTagSize, KapiTagTone } from "./tagLogic";
export { KapiIconTile } from "./KapiIconTile";
export type { KapiIconTileProps } from "./KapiIconTile";
export { iconTileClasses, iconTileSizePx, iconTileRadiusPx } from "./iconTileLogic";
export type { KapiIconTileSize, KapiIconTileTone } from "./iconTileLogic";
export { DEFAULT_AVATAR_GROUP_LABELS, KapiAvatarGroup } from "./KapiAvatarGroup";
export type { KapiAvatarGroupItem, KapiAvatarGroupLabels, KapiAvatarGroupProps } from "./KapiAvatarGroup";
export { splitAvatarGroup, overflowLabel, avatarOverlapPx } from "./avatarGroupLogic";
export { KapiAnnotation } from "./KapiAnnotation";
export type { KapiAnnotationProps } from "./KapiAnnotation";
export { annotationClasses, annotationRole } from "./annotationLogic";
export type { KapiAnnotationUnderline, KapiAnnotationTone, KapiAnnotationRole } from "./annotationLogic";
export { KapiFileViewer, DEFAULT_FILE_VIEWER_LABELS } from "./KapiFileViewer";
export type { KapiFileViewerLabels, KapiFileViewerProps } from "./KapiFileViewer";
export { KapiFileItem, KapiFileList } from "./KapiFileItem";
export type { KapiFileItemProps, KapiFileListProps } from "./KapiFileItem";
export { fileItemKind, fileMetaParts } from "./fileItemLogic";
export { KapiComment } from "./KapiComment";
export type { KapiCommentProps } from "./KapiComment";
export { KapiCommentComposer, DEFAULT_COMMENT_COMPOSER_LABELS } from "./KapiCommentComposer";
export type { KapiCommentComposerLabels, KapiCommentComposerProps } from "./KapiCommentComposer";
export { canSubmitComment, isSubmitShortcut } from "./commentLogic";
export type { KapiSubmitShortcut } from "./commentLogic";
export { KapiTruncate } from "./KapiTruncate";
export type { KapiTruncateProps } from "./KapiTruncate";
export { isTruncated } from "./truncateLogic";
