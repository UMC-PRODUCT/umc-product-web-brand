import { createFileRoute, redirect } from "@tanstack/react-router"
import { AddIcon, ResetIcon, WarningIcon } from "@umc-product/icons"
import { Button, useToast } from "@umc-product/react"
import { useCallback, useState } from "react"

import {
  ChapterAssignmentsConflictError,
  ChapterNameDuplicateError,
} from "@/api/chapter.api"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"
import { getSettingsAccess } from "@/pages/recruiting/-permission/permission"
import { cn } from "@/utils/cn"

import {
  useChapterAssignmentActions,
  useChapterAssignments,
} from "./-api/useChapterAssignments"
import {
  CHAPTER_CONFLICT_MESSAGE,
  CHAPTER_DUPLICATE_MESSAGE,
  CHAPTER_SAVE_FAILED_MESSAGE,
  CHAPTER_TOAST_WIDTH,
  CHAPTERS_ERROR_MESSAGE,
  ChapterBoard,
  LOADING_CHAPTERS_MESSAGE,
} from "./-components/ChapterBoard"
import { useChapterDraft } from "./-components/useChapterDraft"

const PAGE_DESCRIPTION =
  "지부를 생성하고 원하는 학교를 끌어다 소속 학교로 배정해요."

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/$generationId/chapters/",
)({
  // 사이드바에서 탭을 숨겨도 URL로 들어올 수 있다. 지부 관리 권한이 없으면 기수 관리로 보낸다
  beforeLoad: ({ context, params }) => {
    if (getSettingsAccess(context.viewer, "chapters") === "none") {
      throw redirect({
        to: "/recruiting/settings/generations/$generationId",
        params,
        replace: true,
      })
    }
  },
  component: ChaptersPage,
})

function ChaptersPage() {
  const { viewer } = Route.useRouteContext()
  const { generationId } = Route.useParams()
  const toast = useToast()
  const canEdit = getSettingsAccess(viewer, "chapters") === "edit"

  const assignmentsResult = useChapterAssignments(generationId)
  const actions = useChapterAssignmentActions(generationId)

  const { isPending, isError } = assignmentsResult
  const isReady = !isPending && !isError

  const [isSaving, setIsSaving] = useState(false)
  const [focusChapterKey, setFocusChapterKey] = useState<string | null>(null)

  const {
    chapters,
    unassignedSchools,
    assignedSchools,
    isDirty,
    hasEmptyName,
    duplicateName,
    isChapterDirty,
    getSaveInput,
    addChapter,
    renameChapter,
    moveSchool,
    removeChapter,
    restoreChapter,
    resetChapter,
    resetAll,
    commitSaved,
  } = useChapterDraft(generationId, assignmentsResult.data, {
    locked: isSaving,
  })

  const handleFocusHandled = useCallback(() => {
    setFocusChapterKey(null)
  }, [])

  const handleAddChapter = () => {
    if (!isReady) return
    const addedKey = addChapter()
    if (addedKey !== null) setFocusChapterKey(addedKey)
  }

  const handleSave = async () => {
    if (!canEdit || !isReady || isSaving || !isDirty || hasEmptyName) return

    if (duplicateName !== null) {
      // Figma 1714:354295 중복 지부명 오류 토스트
      toast.show({
        message: CHAPTER_DUPLICATE_MESSAGE,
        color: "error",
        icon: <WarningIcon weight="fill" />,
        width: CHAPTER_TOAST_WIDTH,
      })
      return
    }

    const showError = (message: string) =>
      toast.show({
        message,
        color: "error",
        icon: <WarningIcon weight="fill" />,
        width: CHAPTER_TOAST_WIDTH,
      })

    setIsSaving(true)
    try {
      commitSaved(await actions.save(getSaveInput()))
    } catch (error) {
      if (error instanceof ChapterAssignmentsConflictError) {
        // 다른 운영진이 먼저 저장했거나 학교 참여가 바뀌었다. 편집 기준을 최신 배정으로 바꿔야 다시 저장할 수 있다
        try {
          commitSaved(await actions.reload())
          showError(CHAPTER_CONFLICT_MESSAGE)
        } catch {
          showError(CHAPTER_SAVE_FAILED_MESSAGE)
        }
      } else {
        showError(
          error instanceof ChapterNameDuplicateError
            ? CHAPTER_DUPLICATE_MESSAGE
            : CHAPTER_SAVE_FAILED_MESSAGE,
        )
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-(--umc-spacing-gap-32)",
        // Figma 설정 - 지부 관리 Contents Area: 48 60 80 32
        "pt-(--umc-spacing-padding-48) pr-[60px] pb-[80px] pl-(--umc-spacing-padding-32)",
      )}
    >
      <RecruitingPageHeader
        actions={
          canEdit ? (
            <>
              {/* Figma 1766:283873 Button XS White Fill + AddIcon */}
              <Button
                color="white"
                disabled={!isReady || isSaving}
                leadingIcon={<AddIcon />}
                onClick={handleAddChapter}
                size="xs"
                variant="fill"
              >
                지부 생성
              </Button>
              {/* Figma 1766:283874 Button XS White Fill + ResetIcon */}
              <Button
                color="white"
                disabled={!isReady || !isDirty || isSaving}
                leadingIcon={<ResetIcon />}
                onClick={resetAll}
                size="xs"
                variant="fill"
              >
                초기화
              </Button>
              {/* Figma 1766:283875 Button XS Brand Fill */}
              <Button
                color="brand"
                disabled={!isReady || !isDirty || hasEmptyName || isSaving}
                isLoading={isSaving}
                onClick={handleSave}
                size="xs"
                variant="fill"
              >
                저장하기
              </Button>
            </>
          ) : undefined
        }
        description={PAGE_DESCRIPTION}
        title="지부 관리"
      />

      {isPending ? (
        <p
          className="py-16 text-center text-body-1-medium text-neutral-weak-500"
          role="status"
        >
          {LOADING_CHAPTERS_MESSAGE}
        </p>
      ) : isError ? (
        <p
          className="py-16 text-center text-body-1-medium text-neutral-weak-500"
          role="alert"
        >
          {CHAPTERS_ERROR_MESSAGE}
        </p>
      ) : (
        <ChapterBoard
          assignedSchools={assignedSchools}
          canEdit={canEdit}
          chapters={chapters}
          disabled={isSaving}
          focusChapterKey={focusChapterKey}
          isChapterDirty={isChapterDirty}
          onFocusHandled={handleFocusHandled}
          onMoveSchool={moveSchool}
          onRemoveChapter={removeChapter}
          onRenameChapter={renameChapter}
          onResetChapter={resetChapter}
          onRestoreChapter={restoreChapter}
          schools={assignmentsResult.data?.schools ?? []}
          unassignedSchools={unassignedSchools}
        />
      )}
    </div>
  )
}
