import { useState } from "react"

import { type ChapterQuota, type QuotaCellKey } from "./headcountTypes"
import {
  hasOverAssignedPart,
  isPartOverAssigned,
  withCellQuota,
} from "./quotaCalculation"

function toEditedCellId(chapterId: string, { schoolId, partId }: QuotaCellKey) {
  return `${chapterId}/${schoolId}/${partId}`
}

export function useQuotaDraft(serverChapters: readonly ChapterQuota[]) {
  const [chapters, setChapters] = useState(serverChapters)
  const [receivedChapters, setReceivedChapters] = useState(serverChapters)
  const [editedCellIds, setEditedCellIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  )
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)

  if (receivedChapters !== serverChapters) {
    setReceivedChapters(serverChapters)
    if (!hasUnsavedChanges) setChapters(serverChapters)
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

  const markAutoAssigned = (chapterIds: readonly string[]) => {
    setChapters((current) =>
      current.map(
        (chapter): ChapterQuota =>
          chapterIds.includes(chapter.chapterId)
            ? { ...chapter, status: "auto" }
            : chapter,
      ),
    )
    setHasUnsavedChanges(true)
  }

  const markSaved = () => {
    setEditedCellIds(new Set())
    setHasUnsavedChanges(false)
  }

  const isCellInvalid = (chapterId: string, cell: QuotaCellKey) => {
    if (!editedCellIds.has(toEditedCellId(chapterId, cell))) return false
    const chapter = chapters.find((item) => item.chapterId === chapterId)
    return chapter !== undefined && isPartOverAssigned(chapter, cell.partId)
  }

  const canSave = hasUnsavedChanges && !chapters.some(hasOverAssignedPart)

  return {
    chapters,
    canSave,
    changeQuota,
    markAutoAssigned,
    markSaved,
    isCellInvalid,
  }
}
