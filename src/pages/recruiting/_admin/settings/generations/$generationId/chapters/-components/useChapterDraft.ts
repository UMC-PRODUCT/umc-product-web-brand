import { useCallback, useMemo, useRef, useState } from "react"

import { type ChapterAssignments } from "@/api/chapter.types"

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
  toChapterSaveInput,
} from "./chapterDraft"

const EMPTY_ASSIGNMENTS: ChapterAssignments = {
  revision: "",
  chapters: [],
  schools: [],
}

interface UseChapterDraftOptions {
  // 저장 응답을 기다리는 동안 true. 응답이 편집 상태를 통째로 바꾸므로 그사이 편집은 받지 않는다
  locked?: boolean
}

// 배정 응답의 학교(참여 학교 전체)만 편집 대상으로 삼는다
export function useChapterDraft(
  generationId: string,
  assignments: ChapterAssignments | undefined,
  { locked = false }: UseChapterDraftOptions = {},
) {
  const lockedRef = useRef(locked)
  lockedRef.current = locked

  const schoolList = assignments?.schools ?? EMPTY_ASSIGNMENTS.schools
  const validSchoolIds = useMemo(
    () => new Set(schoolList.map((school) => school.schoolId)),
    [schoolList],
  )
  const validSchoolIdsRef = useRef(validSchoolIds)
  validSchoolIdsRef.current = validSchoolIds

  // 마지막으로 편집 기준에 반영한 기수와 배정 응답
  const [synced, setSynced] = useState<{
    generationId: string
    assignments: ChapterAssignments | undefined
  }>({ generationId, assignments })

  const [state, setState] = useState<ChapterDraftState>(() =>
    createChapterDraftState(assignments ?? EMPTY_ASSIGNMENTS, validSchoolIds),
  )
  // React 19에서 setState updater는 렌더 시점으로 지연될 수 있으므로, 동기 반환값(addedKey, removed snapshot) 계산에 최신 상태를 참조한다
  const stateRef = useRef(state)
  stateRef.current = state

  // 기수가 바뀌거나 첫 배정이 도착하면 편집 상태를 새로 만든다.
  // 그 뒤 새 배정이 오면(화면에 다시 들어와 캐시 뒤에 받은 최신 배정 등) 편집 전일 때만 편집 기준과 화면을 바꾼다.
  // 편집 중이거나 저장 중이면 덮어쓰지 않고, 초기화해 편집 전 상태가 되면 그때 반영한다
  const isNewGeneration = synced.generationId !== generationId
  const isFirstData = synced.assignments === undefined
  const hasNewAssignments =
    assignments !== undefined && assignments !== synced.assignments
  if (
    isNewGeneration ||
    (hasNewAssignments && (isFirstData || (!locked && !isDirty(state))))
  ) {
    setSynced({ generationId, assignments })
    const next =
      isNewGeneration || isFirstData
        ? createChapterDraftState(
            assignments ?? EMPTY_ASSIGNMENTS,
            validSchoolIds,
          )
        : syncSavedChapters(
            state,
            assignments ?? EMPTY_ASSIGNMENTS,
            validSchoolIds,
          )
    stateRef.current = next
    setState(next)
  }

  // 잠긴 동안에는 편집 함수가 상태를 바꾸지 않는다. 저장 결과 반영(commitSaved)은 잠금과 관계없다
  const updateDraft = useCallback(
    (update: (current: ChapterDraftState) => ChapterDraftState) => {
      if (lockedRef.current) return
      setState(update)
    },
    [],
  )

  const handleAddChapter = useCallback((): string | null => {
    if (lockedRef.current) return null
    const result = addChapter(stateRef.current)
    stateRef.current = result.state
    setState(result.state)
    return result.addedKey
  }, [])

  const handleRenameChapter = useCallback(
    (key: string, name: string) => {
      updateDraft((current) => renameChapter(current, key, name))
    },
    [updateDraft],
  )

  const handleMoveSchool = useCallback(
    (schoolId: string, toKey: string | null) => {
      updateDraft((current) =>
        moveSchool(current, schoolId, toKey, validSchoolIdsRef.current),
      )
    },
    [updateDraft],
  )

  const handleRemoveChapter = useCallback(
    (key: string): RemovedChapterSnapshot | null => {
      if (lockedRef.current) return null
      const result = removeChapter(stateRef.current, key)
      stateRef.current = result.state
      setState(result.state)
      return result.removed
    },
    [],
  )

  const handleRestoreChapter = useCallback(
    (snapshot: RemovedChapterSnapshot) => {
      updateDraft((current) => restoreChapter(current, snapshot))
    },
    [updateDraft],
  )

  const handleResetChapter = useCallback(
    (key: string) => {
      updateDraft((current) => resetChapter(current, key))
    },
    [updateDraft],
  )

  const handleResetAll = useCallback(() => {
    updateDraft((current) => resetAll(current))
  }, [updateDraft])

  // 저장 결과나 다시 받은 최신 배정으로 편집 기준을 바꾼다. 학교 목록도 바뀔 수 있어 그 응답의 학교로 거른다
  const commitSaved = useCallback(
    (next: ChapterAssignments) => {
      const nextSchoolIds = new Set(
        next.schools.map((school) => school.schoolId),
      )
      setState((current) => syncSavedChapters(current, next, nextSchoolIds))
      // 반영한 응답으로 기록한다. 캐시가 구조 공유로 다른 객체를 돌려주면 같은 내용으로 한 번 더 맞출 뿐 결과는 같다
      setSynced({ generationId, assignments: next })
    },
    [generationId],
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

  const getSaveInput = useCallback(
    () => toChapterSaveInput(state, validSchoolIdsRef.current),
    [state],
  )

  return {
    chapters: state.draft,
    unassignedSchools: unassigned,
    assignedSchools: assigned,
    isDirty: dirty,
    hasEmptyName: emptyName,
    duplicateName,
    isChapterDirty: checkChapterDirty,
    getSaveInput,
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
