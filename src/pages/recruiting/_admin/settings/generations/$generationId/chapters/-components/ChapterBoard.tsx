import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import { CheckCircleIcon, WarningTriangleIcon } from "@umc-product/icons"
import { Dialog, useToast } from "@umc-product/react"
import { useEffect, useMemo, useRef, useState } from "react"

import { type ChapterSchool } from "@/api/chapter.types"
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion"

import {
  CHAPTER_DROP_PREFIX,
  ChapterCard,
  getAccessibleChapterName,
} from "./ChapterCard"
import { type DraftChapter, type RemovedChapterSnapshot } from "./chapterDraft"
import { SchoolChipOverlay, type SchoolDragData } from "./SchoolChip"
import { POOL_DROP_ID, SchoolPoolPanel } from "./SchoolPoolPanel"

export const LOADING_CHAPTERS_MESSAGE = "지부 정보를 불러오고 있어요."
export const CHAPTERS_ERROR_MESSAGE =
  "지부 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요."
export const CHAPTER_DELETED_MESSAGE = "지부가 삭제되었어요."
export const CHAPTER_DUPLICATE_MESSAGE = "이미 있는 지부 이름이에요."
export const CHAPTER_SAVE_FAILED_MESSAGE =
  "지부를 저장하지 못했어요. 잠시 후 다시 시도해 주세요."
// 편집 버전 충돌(409 ORGANIZATION-0103) 뒤 최신 배정으로 바꿨을 때. 시안에 없는 문구다
export const CHAPTER_CONFLICT_MESSAGE =
  "다른 곳에서 지부 배정이 바뀌어 최신 내용을 불러왔어요. 다시 배정해 주세요."
// Figma Toast Bottom은 폭 400 고정이다
export const CHAPTER_TOAST_WIDTH = 400

const SCREEN_READER_INSTRUCTIONS =
  "학교를 옮기려면 스페이스바를 누른 뒤 방향키로 지부나 참여 학교 목록으로 이동하고, 스페이스바를 다시 눌러 놓으세요. 취소하려면 Esc 키를 누르세요."

function hasFinalConsonant(word: string): boolean {
  const lastCode = word.charCodeAt(word.length - 1)
  if (lastCode < 0xac00 || lastCode > 0xd7a3) return false
  return (lastCode - 0xac00) % 28 !== 0
}

function withObjectParticle(word: string): string {
  return `${word}${hasFinalConsonant(word) ? "을" : "를"}`
}

function formatChapterLabel(chapterName: string): string {
  const name = getAccessibleChapterName(chapterName)
  return name.endsWith("지부") ? name : `${name} 지부`
}

function parseDropTarget(
  overId: string | number,
): { kind: "pool" } | { kind: "chapter"; chapterKey: string } | null {
  const id = String(overId)
  if (id === POOL_DROP_ID) return { kind: "pool" }
  if (id.startsWith(CHAPTER_DROP_PREFIX)) {
    return { kind: "chapter", chapterKey: id.slice(CHAPTER_DROP_PREFIX.length) }
  }
  return null
}

function getSchoolDragData(
  data: Record<string, unknown> | undefined,
): SchoolDragData | null {
  if (!data || typeof data.schoolId !== "string") return null
  return {
    schoolId: data.schoolId,
    schoolName: typeof data.schoolName === "string" ? data.schoolName : "",
    sourceChapterKey:
      typeof data.sourceChapterKey === "string" ? data.sourceChapterKey : null,
  }
}

interface ChapterBoardProps {
  schools: readonly ChapterSchool[]
  chapters: readonly DraftChapter[]
  unassignedSchools: readonly ChapterSchool[]
  assignedSchools: readonly ChapterSchool[]
  canEdit: boolean
  // 저장 응답을 기다리는 동안 편집 입력을 막는다. 읽기 전용과 달리 화면 구성은 그대로 둔다
  disabled?: boolean
  isChapterDirty: (key: string) => boolean
  focusChapterKey: string | null
  onFocusHandled: () => void
  onRenameChapter: (key: string, name: string) => void
  onMoveSchool: (schoolId: string, toKey: string | null) => void
  onResetChapter: (key: string) => void
  onRemoveChapter: (key: string) => RemovedChapterSnapshot | null
  onRestoreChapter: (snapshot: RemovedChapterSnapshot) => void
}

export function ChapterBoard({
  schools,
  chapters,
  unassignedSchools,
  assignedSchools,
  canEdit,
  disabled = false,
  isChapterDirty,
  focusChapterKey,
  onFocusHandled,
  onRenameChapter,
  onMoveSchool,
  onResetChapter,
  onRemoveChapter,
  onRestoreChapter,
}: ChapterBoardProps) {
  const toast = useToast()
  const prefersReducedMotion = usePrefersReducedMotion()
  const [activeDrag, setActiveDrag] = useState<SchoolDragData | null>(null)
  const [deletingChapterKey, setDeletingChapterKey] = useState<string | null>(
    null,
  )
  const inputRefs = useRef(new Map<string, HTMLInputElement>())

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor),
  )

  useEffect(() => {
    if (!focusChapterKey) return
    const input = inputRefs.current.get(focusChapterKey)
    if (input) {
      input.focus()
      onFocusHandled()
    }
  }, [focusChapterKey, onFocusHandled])

  const schoolById = useMemo(
    () => new Map(schools.map((school) => [school.schoolId, school])),
    [schools],
  )

  const chapterByKey = useMemo(
    () => new Map(chapters.map((chapter) => [chapter.key, chapter])),
    [chapters],
  )

  const assignedChapterKeyBySchoolId = useMemo(() => {
    const map = new Map<string, string>()
    for (const chapter of chapters) {
      for (const schoolId of chapter.schoolIds) {
        map.set(schoolId, chapter.key)
      }
    }
    return map
  }, [chapters])

  const handleDragStart = ({ active }: DragStartEvent) => {
    setActiveDrag(getSchoolDragData(active.data.current))
  }

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveDrag(null)
    if (!over) return
    const drag = getSchoolDragData(active.data.current)
    const target = parseDropTarget(over.id)
    if (!drag || !target) return

    const nextKey = target.kind === "pool" ? null : target.chapterKey
    if (nextKey === drag.sourceChapterKey) return
    onMoveSchool(drag.schoolId, nextKey)
  }

  const handleDragCancel = () => {
    setActiveDrag(null)
  }

  const handleConfirmDelete = () => {
    if (!deletingChapterKey) return
    const snapshot = onRemoveChapter(deletingChapterKey)
    setDeletingChapterKey(null)
    if (!snapshot) return

    // Figma 1714:354829 지부 삭제 토스트: Type=Error, 채운 체크 아이콘, "되돌리기" 버튼
    toast.show({
      message: CHAPTER_DELETED_MESSAGE,
      color: "error",
      icon: <CheckCircleIcon weight="fill" />,
      width: CHAPTER_TOAST_WIDTH,
      action: {
        label: "되돌리기",
        onClick: () => onRestoreChapter(snapshot),
      },
    })
  }

  const boardContent = (
    /* Figma 1705:348288 참여 학교 패널(280) + 간격 16 + 지부 카드 목록 */
    <div className="flex items-start gap-(--umc-spacing-gap-16)">
      <SchoolPoolPanel
        assignedChapterKeyBySchoolId={assignedChapterKeyBySchoolId}
        assignedSchools={assignedSchools}
        canEdit={canEdit}
        disabled={disabled}
        unassignedSchools={unassignedSchools}
      />

      {/* Figma 1714:353809 지부 카드 세로 목록: 간격 16 */}
      <div className="flex min-w-0 flex-1 flex-col gap-(--umc-spacing-gap-16)">
        {chapters.map((chapter) => {
          const chapterSchools = chapter.schoolIds
            .map((schoolId) => schoolById.get(schoolId))
            .filter((school): school is ChapterSchool => school !== undefined)

          return (
            <ChapterCard
              canEdit={canEdit}
              chapter={chapter}
              disabled={disabled}
              inputRef={(node) => {
                if (node) {
                  inputRefs.current.set(chapter.key, node)
                } else {
                  inputRefs.current.delete(chapter.key)
                }
              }}
              isDirty={isChapterDirty(chapter.key)}
              key={chapter.key}
              onDeleteRequest={() => setDeletingChapterKey(chapter.key)}
              onRename={(name) => onRenameChapter(chapter.key, name)}
              onReset={() => onResetChapter(chapter.key)}
              schools={chapterSchools}
            />
          )
        })}
      </div>
    </div>
  )

  if (!canEdit) {
    return boardContent
  }

  const getChapterLabelByKey = (chapterKey: string) =>
    formatChapterLabel(chapterByKey.get(chapterKey)?.chapterName ?? "")

  return (
    <>
      <DndContext
        accessibility={{
          screenReaderInstructions: { draggable: SCREEN_READER_INSTRUCTIONS },
          announcements: {
            onDragStart: ({ active }) => {
              const drag = getSchoolDragData(active.data.current)
              return drag
                ? `${withObjectParticle(drag.schoolName)} 들었어요.`
                : undefined
            },
            onDragOver: ({ over }) => {
              if (!over) return undefined
              const target = parseDropTarget(over.id)
              if (!target) return undefined
              return target.kind === "pool"
                ? "배정 대기 영역 위에 있어요."
                : `${getChapterLabelByKey(target.chapterKey)} 위에 있어요.`
            },
            onDragEnd: ({ active, over }) => {
              if (!over) return "옮기기를 취소했어요."
              const drag = getSchoolDragData(active.data.current)
              const target = parseDropTarget(over.id)
              if (!drag || !target) return "옮기기를 취소했어요."
              const nextKey = target.kind === "pool" ? null : target.chapterKey
              if (nextKey === drag.sourceChapterKey) {
                return "옮기기를 취소했어요."
              }
              return target.kind === "pool"
                ? "배정 대기로 옮겼어요."
                : `${getChapterLabelByKey(target.chapterKey)}에 배정했어요.`
            },
            onDragCancel: () => "옮기기를 취소했어요.",
          },
        }}
        onDragCancel={handleDragCancel}
        onDragEnd={handleDragEnd}
        onDragStart={handleDragStart}
        sensors={sensors}
      >
        {boardContent}
        <DragOverlay dropAnimation={prefersReducedMotion ? null : undefined}>
          {activeDrag ? (
            <SchoolChipOverlay schoolName={activeDrag.schoolName} />
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Figma 1714:353749 지부 삭제 확인 모달 */}
      <Dialog
        cancelLabel="취소"
        color="error"
        confirmLabel="삭제하기"
        description={
          <>
            이 지부에 속한 학교 목록도 함께 사라져요.
            <br />
            삭제한 지부는 되돌릴 수 없어요.
          </>
        }
        icon={<WarningTriangleIcon weight="fill" />}
        onConfirm={handleConfirmDelete}
        onOpenChange={(open) => {
          if (!open) setDeletingChapterKey(null)
        }}
        open={deletingChapterKey !== null}
        title="지부를 삭제하시겠어요?"
      />
    </>
  )
}
