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
  generationId: string,
  initialChapters: readonly ChapterAssignment[] | undefined,
  schools: readonly SchoolSummary[] | undefined,
) {
  const schoolList = schools ?? []
  const validSchoolIds = useMemo(
    () => new Set(schoolList.map((school) => school.schoolId)),
    [schoolList],
  )
  const validSchoolIdsRef = useRef(validSchoolIds)
  validSchoolIdsRef.current = validSchoolIds

  const isDataReady = initialChapters !== undefined && schools !== undefined
  const [syncedKey, setSyncedKey] = useState<{
    generationId: string
    initialized: boolean
  }>({
    generationId,
    initialized: isDataReady,
  })

  const [state, setState] = useState<ChapterDraftState>(() =>
    createChapterDraftState(initialChapters ?? [], validSchoolIds),
  )
  // React 19에서 setState updater는 렌더 시점으로 지연될 수 있으므로, 동기 반환값(addedKey, removed snapshot) 계산에 최신 상태를 참조한다
  const stateRef = useRef(state)
  stateRef.current = state

  // 기수가 바뀌거나 최초 서버 데이터가 도착하면 편집 기준을 맞춘다. 편집 중 백그라운드 재조회에는 덮어쓰지 않는다
  if (
    syncedKey.generationId !== generationId ||
    (!syncedKey.initialized && isDataReady)
  ) {
    setSyncedKey({ generationId, initialized: isDataReady })
    const next = createChapterDraftState(initialChapters ?? [], validSchoolIds)
    stateRef.current = next
    setState(next)
  }

  const handleAddChapter = useCallback((): string => {
    const result = addChapter(stateRef.current)
    stateRef.current = result.state
    setState(result.state)
    return result.addedKey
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
      const result = removeChapter(stateRef.current, key)
      stateRef.current = result.state
      setState(result.state)
      return result.removed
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
    () => partitionSchools(schoolList, state.draft),
    [schoolList, state.draft],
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
