import { useCallback, useMemo, useRef, useState } from "react"

import { type ChapterAssignment } from "@/api/chapter.types"
import { type SchoolSummary } from "@/api/school.types"

import {
  addChapter,
  type ChapterDraftState,
  createChapterDraftState,
  findDuplicateName,
  hasEmptyName,
  isChapterDirty,
  isDirty,
  moveSchool,
  partitionSchools,
  type RemovedChapterSnapshot,
  removeChapter,
  renameChapter,
  resetAll,
  resetChapter,
  restoreChapter,
  syncSavedChapters,
  toChapterInputs,
} from "./chapterDraft"

export function useChapterDraft(
  initialChapters: readonly ChapterAssignment[],
  schools: readonly SchoolSummary[],
) {
  const validSchoolIds = useMemo(
    () => new Set(schools.map((school) => school.schoolId)),
    [schools],
  )
  const validSchoolIdsRef = useRef(validSchoolIds)
  validSchoolIdsRef.current = validSchoolIds

  const [state, setState] = useState<ChapterDraftState>(() =>
    createChapterDraftState(initialChapters, validSchoolIds),
  )

  const handleAddChapter = useCallback((): string => {
    let addedKey = ""
    setState((current) => {
      const result = addChapter(current)
      addedKey = result.addedKey
      return result.state
    })
    return addedKey
  }, [])

  const handleRenameChapter = useCallback((key: string, name: string) => {
    setState((current) => renameChapter(current, key, name))
  }, [])

  const handleMoveSchool = useCallback(
    (schoolId: string, toKey: string | null) => {
      setState((current) =>
        moveSchool(current, schoolId, toKey, validSchoolIdsRef.current),
      )
    },
    [],
  )

  const handleRemoveChapter = useCallback(
    (key: string): RemovedChapterSnapshot | null => {
      let snapshot: RemovedChapterSnapshot | null = null
      setState((current) => {
        const result = removeChapter(current, key)
        snapshot = result.removed
        return result.state
      })
      return snapshot
    },
    [],
  )

  const handleRestoreChapter = useCallback(
    (snapshot: RemovedChapterSnapshot) => {
      setState((current) => restoreChapter(current, snapshot))
    },
    [],
  )

  const handleResetChapter = useCallback((key: string) => {
    setState((current) => resetChapter(current, key))
  }, [])

  const handleResetAll = useCallback(() => {
    setState((current) => resetAll(current))
  }, [])

  const commitSaved = useCallback(
    (assignments: readonly ChapterAssignment[]) => {
      setState((current) =>
        syncSavedChapters(current, assignments, validSchoolIdsRef.current),
      )
    },
    [],
  )

  const dirty = useMemo(() => isDirty(state), [state])
  const emptyName = useMemo(() => hasEmptyName(state.draft), [state.draft])
  const duplicateName = useMemo(
    () => findDuplicateName(state.draft),
    [state.draft],
  )
  const { unassigned, assigned } = useMemo(
    () => partitionSchools(schools, state.draft),
    [schools, state.draft],
  )

  const checkChapterDirty = useCallback(
    (key: string) => isChapterDirty(state, key),
    [state],
  )

  const getChapterInputs = useCallback(
    () => toChapterInputs(state.draft, validSchoolIdsRef.current),
    [state.draft],
  )

  return {
    chapters: state.draft,
    unassignedSchools: unassigned,
    assignedSchools: assigned,
    isDirty: dirty,
    hasEmptyName: emptyName,
    duplicateName,
    isChapterDirty: checkChapterDirty,
    getChapterInputs,
    addChapter: handleAddChapter,
    renameChapter: handleRenameChapter,
    moveSchool: handleMoveSchool,
    removeChapter: handleRemoveChapter,
    restoreChapter: handleRestoreChapter,
    resetChapter: handleResetChapter,
    resetAll: handleResetAll,
    commitSaved,
  }
}
