import { useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { AddIcon, ResetIcon, WarningIcon } from "@umc-product/icons"
import { Button, useToast } from "@umc-product/react"
import { useCallback, useState } from "react"

import { ChapterNameDuplicateError, chapterApi } from "@/api/chapter.api"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"
import { getSettingsAccess } from "@/pages/recruiting/-permission/permission"
import { cn } from "@/utils/cn"

import { schoolKeys } from "../schools/-api/schools.queries"
import { useSchoolList } from "../schools/-api/useSchools"
import { chapterKeys, chaptersQuery } from "./-api/chapters.queries"
import {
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
  const queryClient = useQueryClient()
  const canEdit = getSettingsAccess(viewer, "chapters") === "edit"

  const schoolsResult = useSchoolList(generationId)
  const chaptersResult = useQuery(chaptersQuery(generationId))

  const isPending = schoolsResult.isPending || chaptersResult.isPending
  const isError = schoolsResult.isError || chaptersResult.isError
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
    getChapterInputs,
    addChapter,
    renameChapter,
    moveSchool,
    removeChapter,
    restoreChapter,
    resetChapter,
    resetAll,
    commitSaved,
  } = useChapterDraft(generationId, chaptersResult.data, schoolsResult.data)

  const handleFocusHandled = useCallback(() => {
    setFocusChapterKey(null)
  }, [])

  const handleAddChapter = () => {
    if (!isReady) return
    const addedKey = addChapter()
    setFocusChapterKey(addedKey)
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

    setIsSaving(true)
    try {
      const saved = await chapterApi.save(generationId, getChapterInputs())
      commitSaved(saved)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: chapterKeys.all }),
        queryClient.invalidateQueries({ queryKey: schoolKeys.all }),
      ])
    } catch (error) {
      toast.show({
        message:
          error instanceof ChapterNameDuplicateError
            ? CHAPTER_DUPLICATE_MESSAGE
            : CHAPTER_SAVE_FAILED_MESSAGE,
        color: "error",
        icon: <WarningIcon weight="fill" />,
        width: CHAPTER_TOAST_WIDTH,
      })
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
          focusChapterKey={focusChapterKey}
          isChapterDirty={isChapterDirty}
          onFocusHandled={handleFocusHandled}
          onMoveSchool={moveSchool}
          onRemoveChapter={removeChapter}
          onRenameChapter={renameChapter}
          onResetChapter={resetChapter}
          onRestoreChapter={restoreChapter}
          schools={schoolsResult.data ?? []}
          unassignedSchools={unassignedSchools}
        />
      )}
    </div>
  )
}
