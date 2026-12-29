import { useQueryClient } from "@tanstack/react-query"
import {
  CheckCircleIcon,
  WarningIcon,
  WarningTriangleIcon,
} from "@umc-product/icons"
import { Button, Dialog, useToast } from "@umc-product/react"
import { useEffect, useRef, useState } from "react"

import { curriculumApi } from "@/api/curriculum.api"
import { type ActivityPartCurriculumResponse } from "@/api/curriculum.types"
import { getErrorStatus, getServerErrorMessage } from "@/api/errors"
import { SortableList } from "@/components/recruiting/SortableList"

import { curriculumKeys } from "../-api/curriculum.queries"
import {
  assignServerIds,
  toCurriculumRequests,
  toCurriculums,
} from "../-api/curriculumModel"
import { useAutoSaver } from "../-api/useAutoSaver"
import { AddItemButton } from "./AddItemButton"
import { CurriculumListCard } from "./CurriculumListCard"
import { EmptyCurriculum } from "./CurriculumReadOnlyList"
import {
  createEmptyCurriculum,
  removeById,
  updateById,
} from "./curriculumDraft"
import { type Curriculum, hasBlankTitle } from "./curriculumTypes"
import { PublishDialog } from "./PublishDialog"
import { WorkbookEditor } from "./WorkbookEditor"

const CONFLICT_STATUS = 409
const CURRICULUM_TOAST_WIDTH = 400

export const CURRICULUM_DELETED_MESSAGE = "선택한 커리큘럼이 삭제되었어요."
export const CURRICULUM_INCOMPLETE_MESSAGE = "항목을 모두 입력해 주세요."
export const CURRICULUM_DUPLICATE_MESSAGE = "이미 있는 커리큘럼 이름이에요."
export const CURRICULUM_SAVE_FAILED_MESSAGE =
  "커리큘럼을 저장하지 못했어요. 잠시 후 다시 시도해 주세요."
export const CURRICULUM_PUBLISH_FAILED_MESSAGE =
  "커리큘럼을 게시하지 못했어요. 잠시 후 다시 시도해 주세요."

interface CurriculumEditorProps {
  gisuId: string
  challengerRoleId: string | null
  partId: string
  partLabel: string
  initial: ActivityPartCurriculumResponse
  onConflict: () => void
  onWorkbookEditorChange?: (isOpen: boolean) => void
}

function latestPublishedAt(saved: ActivityPartCurriculumResponse) {
  return (
    (saved.pendingPublication ?? saved.currentPublication)?.requestedAt ?? null
  )
}

export function CurriculumEditor({
  gisuId,
  challengerRoleId,
  partId,
  partLabel,
  initial,
  onConflict,
  onWorkbookEditorChange,
}: CurriculumEditorProps) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [draft, setDraft] = useState(() => toCurriculums(initial.curriculums))
  const [saved, setSaved] = useState(initial)
  const [showErrors, setShowErrors] = useState(false)
  const [workbookTargetId, setWorkbookTargetId] = useState<string | null>(null)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [isPublishOpen, setIsPublishOpen] = useState(false)
  const [isPreparingPublish, setIsPreparingPublish] = useState(false)
  const draftRef = useRef(draft)
  const revisionRef = useRef(initial.revision)
  const boardRef = useRef<HTMLDivElement>(null)
  const returnFocusIdRef = useRef<string | null>(null)

  const showError = (message: string) =>
    toast.show({
      message,
      color: "error",
      icon: <WarningIcon weight="fill" />,
      width: CURRICULUM_TOAST_WIDTH,
    })

  const autoSaver = useAutoSaver({
    save: async () => {
      const sent = draftRef.current
      const response = await curriculumApi.replacePartCurriculum(
        gisuId,
        challengerRoleId,
        partId,
        {
          revision: revisionRef.current,
          curriculums: toCurriculumRequests(sent),
        },
      )
      revisionRef.current = response.revision
      const next = assignServerIds(draftRef.current, sent, response.curriculums)
      draftRef.current = next
      setDraft(next)
      setSaved(response)
      queryClient.setQueryData(
        curriculumKeys.part(gisuId, challengerRoleId, partId),
        response,
      )
    },
    onFailed: (error) => {
      if (getErrorStatus(error) === CONFLICT_STATUS) {
        autoSaver.discard()
        showError(
          getServerErrorMessage(error) ?? CURRICULUM_SAVE_FAILED_MESSAGE,
        )
        onConflict()
        return
      }
      showError(getServerErrorMessage(error) ?? CURRICULUM_SAVE_FAILED_MESSAGE)
    },
  })

  const commitDraft = (next: Curriculum[]) => {
    draftRef.current = next
    setDraft(next)
    autoSaver.schedule()
  }

  const workbookTarget = draft.find(({ id }) => id === workbookTargetId)
  const isWorkbookEditorOpen = workbookTarget !== undefined

  useEffect(() => {
    if (!isWorkbookEditorOpen) return
    onWorkbookEditorChange?.(true)
    return () => onWorkbookEditorChange?.(false)
  }, [isWorkbookEditorOpen, onWorkbookEditorChange])

  useEffect(() => {
    const returnFocusId = returnFocusIdRef.current
    if (workbookTargetId !== null || returnFocusId === null) return
    returnFocusIdRef.current = null
    boardRef.current
      ?.querySelector<HTMLElement>(`[data-workbook-trigger="${returnFocusId}"]`)
      ?.focus()
  }, [workbookTargetId])

  const closeWorkbookEditor = () => {
    returnFocusIdRef.current = workbookTargetId
    setWorkbookTargetId(null)
  }

  const warnDuplicateTitle = (target: Curriculum) => {
    const title = target.title.trim()
    if (title === "") return
    const isDuplicate = draftRef.current.some(
      (item) => item.id !== target.id && item.title.trim() === title,
    )
    if (isDuplicate) showError(CURRICULUM_DUPLICATE_MESSAGE)
  }

  const deleteCurriculum = () => {
    if (!workbookTarget) return
    commitDraft(removeById(draftRef.current, workbookTarget.id))
    setWorkbookTargetId(null)
    toast.show({
      message: CURRICULUM_DELETED_MESSAGE,
      color: "error",
      icon: <CheckCircleIcon weight="fill" />,
      width: CURRICULUM_TOAST_WIDTH,
    })
  }

  const rejectIncompleteDraft = () => {
    if (!draftRef.current.some(hasBlankTitle)) return false
    setShowErrors(true)
    showError(CURRICULUM_INCOMPLETE_MESSAGE)
    return true
  }

  const requestPublish = async () => {
    if (rejectIncompleteDraft()) return
    setIsPreparingPublish(true)
    const isSaved = await autoSaver.flush()
    setIsPreparingPublish(false)
    if (!isSaved || rejectIncompleteDraft()) return
    setIsPublishOpen(true)
  }

  const publish = async () => {
    try {
      const publication = await curriculumApi.publishPartCurriculum(
        gisuId,
        challengerRoleId,
        partId,
        { revision: revisionRef.current },
      )
      setSaved((current) => ({ ...current, pendingPublication: publication }))
      await queryClient.invalidateQueries({
        queryKey: curriculumKeys.part(gisuId, challengerRoleId, partId),
      })
    } catch (error) {
      showError(
        getServerErrorMessage(error) ?? CURRICULUM_PUBLISH_FAILED_MESSAGE,
      )
      if (getErrorStatus(error) === CONFLICT_STATUS) {
        autoSaver.discard()
        onConflict()
      }
    }
  }

  const deleteDialog = (
    <Dialog
      cancelLabel="취소"
      color="error"
      confirmLabel="삭제하기"
      description="해당 커리큘럼의 워크북과 미션들까지 삭제되며, 삭제 후 복구 할 수 없어요."
      icon={<WarningTriangleIcon />}
      onConfirm={deleteCurriculum}
      onOpenChange={setIsDeleteOpen}
      open={isDeleteOpen}
      title="커리큘럼을 삭제하시겠어요?"
    />
  )

  if (workbookTarget) {
    return (
      <>
        <WorkbookEditor
          curriculum={workbookTarget}
          onBack={closeWorkbookEditor}
          onChange={(next) =>
            commitDraft(updateById(draftRef.current, next.id, () => next))
          }
          onDelete={() => setIsDeleteOpen(true)}
          onTitleBlur={() => warnDuplicateTitle(workbookTarget)}
          partLabel={partLabel}
          showErrors={showErrors}
          updatedAt={saved.updatedAt}
        />
        {deleteDialog}
      </>
    )
  }

  return (
    <div className="flex flex-col gap-4" ref={boardRef}>
      <div className="flex flex-col gap-4">
        {draft.length === 0 ? (
          <EmptyCurriculum />
        ) : (
          <SortableList
            className="flex flex-col gap-4"
            items={draft}
            onReorder={commitDraft}
            renderItem={(curriculum, index, handle) => (
              <CurriculumListCard
                curriculum={curriculum}
                handle={handle}
                invalid={showErrors && hasBlankTitle(curriculum)}
                onOpen={() => setWorkbookTargetId(curriculum.id)}
                order={index + 1}
              />
            )}
          />
        )}
        <AddItemButton
          label="커리큘럼 추가하기"
          onClick={() =>
            commitDraft([...draftRef.current, createEmptyCurriculum()])
          }
        />
      </div>
      <div className="flex justify-end px-4">
        <Button
          isLoading={isPreparingPublish}
          onClick={() => void requestPublish()}
          size="md"
        >
          게시하기
        </Button>
      </div>
      <PublishDialog
        lastPublishedAt={latestPublishedAt(saved)}
        onConfirm={() => void publish()}
        onOpenChange={setIsPublishOpen}
        open={isPublishOpen}
        updatedAt={saved.updatedAt}
      />
    </div>
  )
}
