import { useDroppable } from "@dnd-kit/core"
import { MenuIcon, ResetIcon, TrashIcon } from "@umc-product/icons"
import { IconButton, TextButton } from "@umc-product/react"
import { type RefCallback } from "react"

import { type ChapterSchool } from "@/api/chapter.types"
import { cn } from "@/utils/cn"

import { type DraftChapter } from "./chapterDraft"
import { SchoolChip } from "./SchoolChip"

export const CHAPTER_DROP_PREFIX = "chapter-drop:"

export function toChapterDropId(chapterKey: string): string {
  return `${CHAPTER_DROP_PREFIX}${chapterKey}`
}

export function getAccessibleChapterName(chapterName: string): string {
  const trimmed = chapterName.trim()
  return trimmed.length > 0 ? trimmed : "이름 없는 지부"
}

interface ChapterCardProps {
  chapter: DraftChapter
  schools: readonly ChapterSchool[]
  canEdit: boolean
  // 저장 중: 입력은 읽기 전용, 버튼은 비활성, 학교는 옮길 수 없다
  disabled?: boolean
  isDirty: boolean
  inputRef?: RefCallback<HTMLInputElement>
  onRename: (name: string) => void
  onReset: () => void
  onDeleteRequest: () => void
}

// Figma 1705:349685 Recruiting / Branch Card, 헤더 1705:348110
export function ChapterCard({
  chapter,
  schools,
  canEdit,
  disabled = false,
  isDirty,
  inputRef,
  onRename,
  onReset,
  onDeleteRequest,
}: ChapterCardProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: toChapterDropId(chapter.key),
    disabled: !canEdit || disabled,
  })

  const accessibleName = getAccessibleChapterName(chapter.chapterName)
  // 편집 모드에서는 변경된 카드만, 읽기 전용(Figma 2029:156471)에서는 비활성 상태로 표시
  const showResetButton = !canEdit || isDirty

  return (
    <article
      className={cn(
        // Figma 1705:349685: 흰 배경, 1px 안쪽 테두리 #eff0f0, 모서리 12, 최소 높이 196, 내부 간격 10, Shadow/Drop/Neutral_3
        "flex min-h-[196px] flex-col gap-(--umc-spacing-gap-10) rounded-(--umc-radius-12) border border-neutral-weaker-100 bg-white shadow-drop-neutral-3 motion-safe:transition-colors",
        // Figma 여백 28 32 30 32에서 안쪽 테두리 1px 차감
        "pt-[27px] pr-[31px] pb-[29px] pl-[31px]",
        isOver && canEdit && "border-primary-strong-500 bg-surface-brand-weak",
      )}
      ref={canEdit ? setNodeRef : undefined}
    >
      {/* Figma 1705:348110 Branch Header: 1줄과 2줄 간격 6 */}
      <div className="flex flex-col gap-(--umc-spacing-gap-6)">
        <div className="flex items-center justify-between gap-[13px]">
          <div className="flex min-w-0 flex-1 items-center gap-(--umc-spacing-gap-8)">
            {/* 카드 순서 변경은 이번 범위가 아니므로 핸들 모양만 장식으로 둔다 */}
            <MenuIcon
              aria-hidden="true"
              className="shrink-0 text-icon-neutral-strong-600"
              size={24}
            />
            <input
              aria-label="지부명"
              className={cn(
                // Figma Title/3-Semibold (18px, 600, 1.4, 0em) — 디자인 토큰에 title-3-semibold가 없어 임의 값 사용
                "min-w-0 flex-1 border-0 bg-transparent font-semibold text-[18px] text-neutral-strong-800 leading-[1.4] caret-teal-500 outline-none placeholder:text-placeholder",
                canEdit ? "hover:placeholder:underline" : "cursor-default",
              )}
              onChange={(event) => onRename(event.target.value)}
              placeholder="지부명을 입력해 주세요"
              readOnly={!canEdit || disabled}
              ref={inputRef}
              type="text"
              value={chapter.chapterName}
            />
          </div>

          <div className="flex shrink-0 items-center gap-(--umc-spacing-gap-8)">
            {showResetButton && (
              <TextButton
                aria-label={`${accessibleName} 초기화`}
                className={cn(
                  // Figma 1705:348257 Text Button Size=2xs: 14px medium, 아이콘 14, 간격 2
                  "gap-[2px]! [--umc-text-button-font-size:var(--umc-typography-label-5-medium-font-size)] [--umc-text-button-font-weight:var(--umc-typography-label-5-medium-font-weight)] [--umc-text-button-icon-size:14px] [--umc-text-button-letter-spacing:var(--umc-typography-label-5-medium-letter-spacing)] [--umc-text-button-line-height:var(--umc-typography-label-5-medium-line-height)]",
                )}
                color="neutral"
                disabled={!canEdit || disabled}
                leadingIcon={<ResetIcon />}
                onClick={onReset}
                size="xs"
              >
                초기화
              </TextButton>
            )}
            {/* Figma 1705:350727 Icon Button: Neutral Weak Sm (24x24, radius 6, icon 20), Figma 랜딩 인스턴스 값: 배경 없음, 아이콘 Icon/Neutral/Weak-400 */}
            <IconButton
              aria-label={`${accessibleName} 삭제`}
              className="[--umc-icon-button-bg:transparent] [--umc-icon-button-fg:var(--umc-color-icon-neutral-weak-400)]"
              color="neutral"
              disabled={!canEdit || disabled}
              icon={<TrashIcon />}
              onClick={onDeleteRequest}
              size="sm"
              variant="weak"
            />
          </div>
        </div>

        <p className="text-body-3-regular text-neutral-weak-500">
          총 {schools.length}개 학교
        </p>
      </div>

      {schools.length === 0 ? (
        /* Figma 1705:349670 소속 학교 없음 영역: 높이 76 가운데 정렬 */
        <div className="flex min-h-[76px] items-center justify-center px-(--umc-spacing-padding-20)">
          <p className="text-body-3-medium text-placeholder">
            소속된 학교가 없습니다
          </p>
        </div>
      ) : (
        /* Figma 1705:349703 소속 학교 칩 가로 줄바꿈 배치: 간격 8, 줄 간격 8, 최소 높이 76 */
        <ul
          aria-label={`${accessibleName} 소속 학교`}
          className="flex min-h-[76px] flex-wrap content-start items-start gap-(--umc-spacing-gap-8)"
        >
          {schools.map((school) => (
            <li key={school.schoolId}>
              <SchoolChip
                canEdit={canEdit}
                color="neutral"
                disabled={disabled}
                dragId={`chapter:${chapter.key}:${school.schoolId}`}
                school={school}
                sourceChapterKey={chapter.key}
              />
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
