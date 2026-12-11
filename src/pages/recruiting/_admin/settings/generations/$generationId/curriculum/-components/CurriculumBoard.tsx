import { AddIcon, EditIcon, WarningTriangleIcon } from "@umc-product/icons"
import { Button, Dialog, useToast } from "@umc-product/react"
import { useEffect, useRef, useState } from "react"

import { CurriculumCard, CurriculumCardSkeleton } from "./CurriculumCard"
import { CurriculumEditCard } from "./CurriculumEditCard"
import {
  createEmptyCurriculum,
  insertAt,
  removeById,
  updateById,
} from "./curriculumDraft"
import { type Curriculum } from "./curriculumTypes"
import { SortableList } from "./SortableList"
import { WorkbookEditor } from "./WorkbookEditor"

const SKELETON_KEYS = ["first", "second", "third", "fourth"] as const

export const EMPTY_CURRICULUM_MESSAGE = "현재 등록된 커리큘럼이 없어요."
export const CURRICULUM_DELETED_MESSAGE = "선택한 커리큘럼이 삭제되었어요."
export const WORKBOOK_SAVED_MESSAGE = "워크북 내용이 저장되었어요."

interface CurriculumBoardProps {
  partLabel: string
  curriculums: readonly Curriculum[]
  isLoading?: boolean
  canEdit: boolean
  onSave: (curriculums: Curriculum[]) => void
  onWorkbookEditorChange?: (isOpen: boolean) => void
}

export function CurriculumBoard({
  partLabel,
  curriculums,
  isLoading = false,
  canEdit,
  onSave,
  onWorkbookEditorChange,
}: CurriculumBoardProps) {
  const toast = useToast()
  const [draft, setDraft] = useState<Curriculum[] | null>(null)
  const [workbookTargetId, setWorkbookTargetId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Curriculum | null>(null)
  const boardRef = useRef<HTMLDivElement>(null)
  const addButtonRef = useRef<HTMLButtonElement>(null)
  const deleteToastIdRef = useRef<string | null>(null)
  const returnFocusIdRef = useRef<string | null>(null)

  useEffect(() => {
    const returnFocusId = returnFocusIdRef.current
    if (workbookTargetId !== null || returnFocusId === null) return
    returnFocusIdRef.current = null
    boardRef.current
      ?.querySelector<HTMLElement>(`[data-workbook-trigger="${returnFocusId}"]`)
      ?.focus()
  }, [workbookTargetId])

  const workbookTarget = draft?.find(({ id }) => id === workbookTargetId)
  const isWorkbookEditorOpen = workbookTarget !== undefined

  useEffect(() => {
    if (!isWorkbookEditorOpen) return
    onWorkbookEditorChange?.(true)
    return () => onWorkbookEditorChange?.(false)
  }, [isWorkbookEditorOpen, onWorkbookEditorChange])

  const closeWorkbookEditor = () => {
    returnFocusIdRef.current = workbookTargetId
    setWorkbookTargetId(null)
  }

  const saveWorkbooks = (next: Curriculum) => {
    const isSavedCurriculum = curriculums.some(({ id }) => id === next.id)
    onSave(
      isSavedCurriculum
        ? updateById(curriculums, next.id, () => next)
        : [...curriculums, next],
    )
    setDraft((current) => current && updateById(current, next.id, () => next))
    closeWorkbookEditor()
    toast.show({ message: WORKBOOK_SAVED_MESSAGE })
  }

  if (draft && workbookTarget) {
    return (
      <WorkbookEditor
        curriculum={workbookTarget}
        onCancel={closeWorkbookEditor}
        onSave={saveWorkbooks}
        partLabel={partLabel}
      />
    )
  }

  const finishEditing = () => {
    if (deleteToastIdRef.current) toast.close(deleteToastIdRef.current)
    deleteToastIdRef.current = null
    setDraft(null)
  }

  const saveDraft = () => {
    if (!draft) return
    onSave(draft)
    finishEditing()
  }

  const deleteCurriculum = () => {
    if (!draft || !deleteTarget) return
    const removed = deleteTarget
    const index = draft.findIndex(({ id }) => id === removed.id)
    setDraft(removeById(draft, removed.id))
    deleteToastIdRef.current = toast.show({
      message: CURRICULUM_DELETED_MESSAGE,
      action: {
        label: "되돌리기",
        onClick: () =>
          setDraft((current) =>
            current && !current.some(({ id }) => id === removed.id)
              ? insertAt(current, index, removed)
              : current,
          ),
      },
    })
    requestAnimationFrame(() => addButtonRef.current?.focus())
  }

  return (
    <div className="flex flex-col gap-4" ref={boardRef}>
      {canEdit && (
        <div className="flex justify-end gap-2">
          {draft ? (
            <>
              <Button
                color="white"
                leadingIcon={<AddIcon />}
                onClick={() =>
                  setDraft((current) =>
                    current ? [...current, createEmptyCurriculum()] : current,
                  )
                }
                ref={addButtonRef}
                size="sm"
              >
                추가하기
              </Button>
              <Button color="white" onClick={finishEditing} size="sm">
                취소
              </Button>
              <Button onClick={saveDraft} size="sm">
                저장하기
              </Button>
            </>
          ) : (
            <>
              <Button
                color="white"
                disabled={isLoading}
                leadingIcon={<EditIcon />}
                onClick={() => setDraft([...curriculums])}
                size="sm"
              >
                편집
              </Button>
              <Button disabled size="sm">
                저장하기
              </Button>
            </>
          )}
        </div>
      )}
      {isLoading && (
        <div className="flex flex-col gap-4">
          {SKELETON_KEYS.map((key) => (
            <CurriculumCardSkeleton key={key} />
          ))}
        </div>
      )}
      {!isLoading && draft && (
        <CurriculumEditList
          curriculums={draft}
          onDelete={setDeleteTarget}
          onOpenWorkbooks={setWorkbookTargetId}
          onReorder={setDraft}
          onTitleChange={(id, title) =>
            setDraft(
              (current) =>
                current &&
                updateById(current, id, (curriculum) => ({
                  ...curriculum,
                  title,
                })),
            )
          }
        />
      )}
      {!isLoading && !draft && <CurriculumViewList curriculums={curriculums} />}
      <Dialog
        cancelLabel="취소"
        color="error"
        confirmLabel="삭제하기"
        description="해당 커리큘럼의 워크북과 미션들까지 삭제되며, 삭제 후 복구 할 수 없어요."
        icon={<WarningTriangleIcon />}
        onConfirm={deleteCurriculum}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        open={deleteTarget !== null}
        title="커리큘럼을 삭제하시겠어요?"
      />
    </div>
  )
}

function EmptyCurriculum() {
  return (
    <p className="flex min-h-[402px] items-center justify-center text-body-3-medium text-teal-grey-400">
      {EMPTY_CURRICULUM_MESSAGE}
    </p>
  )
}

function CurriculumViewList({
  curriculums,
}: {
  curriculums: readonly Curriculum[]
}) {
  if (curriculums.length === 0) return <EmptyCurriculum />

  return (
    <ol className="flex flex-col gap-4">
      {curriculums.map((curriculum, index) => (
        <li key={curriculum.id}>
          <CurriculumCard curriculum={curriculum} order={index + 1} />
        </li>
      ))}
    </ol>
  )
}

interface CurriculumEditListProps {
  curriculums: readonly Curriculum[]
  onReorder: (curriculums: Curriculum[]) => void
  onTitleChange: (id: string, title: string) => void
  onDelete: (curriculum: Curriculum) => void
  onOpenWorkbooks: (id: string) => void
}

function CurriculumEditList({
  curriculums,
  onReorder,
  onTitleChange,
  onDelete,
  onOpenWorkbooks,
}: CurriculumEditListProps) {
  if (curriculums.length === 0) return <EmptyCurriculum />

  return (
    <SortableList
      className="flex flex-col gap-4"
      items={curriculums}
      onReorder={onReorder}
      renderItem={(curriculum, index, handle) => (
        <CurriculumEditCard
          curriculum={curriculum}
          handle={handle}
          onDelete={() => onDelete(curriculum)}
          onOpenWorkbooks={() => onOpenWorkbooks(curriculum.id)}
          onTitleChange={(title) => onTitleChange(curriculum.id, title)}
          order={index + 1}
        />
      )}
    />
  )
}
