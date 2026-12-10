import { useState } from "react"

import {
  type AutoAssignedChapter,
  type ChapterQuota,
  type QuotaCellKey,
  type QuotaSnapshot,
} from "./headcountTypes"
import {
  findChangedRows,
  hasOverAssignedPart,
  isPartOverAssigned,
  withCellQuota,
} from "./quotaCalculation"

function toEditedCellId(chapterId: string, { schoolId, partId }: QuotaCellKey) {
  return `${chapterId}/${schoolId}/${partId}`
}

function isSameSnapshot(left: QuotaSnapshot, right: QuotaSnapshot) {
  return left.chapters === right.chapters && left.revision === right.revision
}

function hasSameQuotas(
  chapters: readonly ChapterQuota[],
  otherChapters: readonly ChapterQuota[],
) {
  return (
    findChangedRows(chapters, otherChapters).length === 0 &&
    findChangedRows(otherChapters, chapters).length === 0
  )
}

export function useQuotaDraft(server: QuotaSnapshot) {
  const [chapters, setChapters] = useState(server.chapters)
  const [base, setBase] = useState(server)
  const [received, setReceived] = useState(server)
  const [editedCellIds, setEditedCellIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  )
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [chaptersAwaitingResponse, setChaptersAwaitingResponse] = useState<
    readonly ChapterQuota[] | null
  >(null)

  if (!isSameSnapshot(received, server)) {
    const isResponseToSave =
      chaptersAwaitingResponse !== null &&
      hasSameQuotas(server.chapters, chaptersAwaitingResponse)
    setReceived(server)
    setChaptersAwaitingResponse(null)
    if (!hasUnsavedChanges) setChapters(server.chapters)
    if (!hasUnsavedChanges || isResponseToSave) setBase(server)
  }

  const changeQuota = (
    chapterId: string,
    cell: QuotaCellKey,
    quota: number,
  ) => {
    setChapters((current) =>
      current.map(
        (chapter): ChapterQuota =>
          chapter.chapterId === chapterId
            ? { ...withCellQuota(chapter, cell, quota), status: "manual" }
            : chapter,
      ),
    )
    setEditedCellIds((current) =>
      new Set(current).add(toEditedCellId(chapterId, cell)),
    )
    setHasUnsavedChanges(true)
  }

  const applyAutoAssignment = (
    assignedChapters: readonly AutoAssignedChapter[],
  ) => {
    const quotaByChapterId = new Map(
      assignedChapters.map(({ chapterId, quotaBySchoolId }) => [
        chapterId,
        quotaBySchoolId,
      ]),
    )
    setChapters((current) =>
      current.map((chapter): ChapterQuota => {
        const quotaBySchoolId = quotaByChapterId.get(chapter.chapterId)
        if (!quotaBySchoolId) return chapter
        return {
          ...chapter,
          status: "auto",
          rows: chapter.rows.map((row) => {
            const quotaByPart = quotaBySchoolId.get(row.schoolId)
            return quotaByPart ? { ...row, quotaByPart } : row
          }),
        }
      }),
    )
    setHasUnsavedChanges(true)
  }

  const markSaved = (savedChapters: readonly ChapterQuota[]) => {
    setChaptersAwaitingResponse(savedChapters)
    setBase({ chapters: savedChapters, revision: base.revision })
    const isEditedWhileSaving = chapters !== savedChapters
    if (isEditedWhileSaving) return
    setEditedCellIds(new Set())
    setHasUnsavedChanges(false)
  }

  const isCellInvalid = (chapterId: string, cell: QuotaCellKey) => {
    if (!editedCellIds.has(toEditedCellId(chapterId, cell))) return false
    const chapter = chapters.find((item) => item.chapterId === chapterId)
    return chapter !== undefined && isPartOverAssigned(chapter, cell.partId)
  }

  const hasQuotaChanges = findChangedRows(chapters, base.chapters).length > 0
  const canSave =
    hasUnsavedChanges && hasQuotaChanges && !chapters.some(hasOverAssignedPart)

  return {
    chapters,
    base,
    canSave,
    changeQuota,
    applyAutoAssignment,
    markSaved,
    isCellInvalid,
  }
}
