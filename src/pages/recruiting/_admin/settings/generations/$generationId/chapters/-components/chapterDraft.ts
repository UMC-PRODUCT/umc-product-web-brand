import {
  type ChapterAssignment,
  type ChapterAssignments,
  type ChapterSaveInput,
  type ChapterSchool,
} from "@/api/chapter.types"

export interface DraftChapter {
  key: string
  chapterId: string | null
  chapterName: string
  schoolIds: string[]
}

export interface RemovedChapterSnapshot {
  chapter: DraftChapter
  index: number
  // 삭제할 때의 편집 기준(state.saved). saved 배열은 서버 배정을 반영할 때만 새로 만들어지므로
  // 되돌릴 때 이 값이 다르면 그사이 저장이나 재조회로 기준이 바뀐 것이다
  savedBase: readonly DraftChapter[]
}

export interface ChapterDraftState {
  // 마지막으로 받은 배정의 편집 버전. 저장할 때 그대로 보낸다
  revision: string
  saved: DraftChapter[]
  draft: DraftChapter[]
  nextClientKey: number
}

function cloneDraftChapter(chapter: DraftChapter): DraftChapter {
  return {
    key: chapter.key,
    chapterId: chapter.chapterId,
    chapterName: chapter.chapterName,
    schoolIds: [...chapter.schoolIds],
  }
}

function sameStringArray(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false
  return a.every((item, index) => item === b[index])
}

// 서버에서 받은 지부 목록을 편집용 배열로 바꾼다. 학교 목록에 없는 id나 중복 배정은 걸러낸다
export function toDraftChapters(
  assignments: readonly ChapterAssignment[],
  validSchoolIds?: ReadonlySet<string>,
): DraftChapter[] {
  const claimed = new Set<string>()
  return assignments.map((assignment) => {
    const schoolIds: string[] = []
    for (const schoolId of assignment.schoolIds) {
      if (validSchoolIds && !validSchoolIds.has(schoolId)) continue
      if (claimed.has(schoolId)) continue
      claimed.add(schoolId)
      schoolIds.push(schoolId)
    }
    return {
      key: assignment.chapterId,
      chapterId: assignment.chapterId,
      chapterName: assignment.chapterName,
      schoolIds,
    }
  })
}

type SavedAssignments = Pick<ChapterAssignments, "revision" | "chapters">

export function createChapterDraftState(
  assignments: SavedAssignments,
  validSchoolIds?: ReadonlySet<string>,
): ChapterDraftState {
  const initial = toDraftChapters(assignments.chapters, validSchoolIds)
  return {
    revision: assignments.revision,
    saved: initial.map(cloneDraftChapter),
    draft: initial.map(cloneDraftChapter),
    nextClientKey: 1,
  }
}

// 저장 결과나 다시 받은 최신 배정으로 편집 기준과 화면을 함께 바꾼다
export function syncSavedChapters(
  state: ChapterDraftState,
  assignments: SavedAssignments,
  validSchoolIds?: ReadonlySet<string>,
): ChapterDraftState {
  const next = toDraftChapters(assignments.chapters, validSchoolIds)
  return {
    revision: assignments.revision,
    saved: next.map(cloneDraftChapter),
    draft: next.map(cloneDraftChapter),
    nextClientKey: state.nextClientKey,
  }
}

export function addChapter(state: ChapterDraftState): {
  state: ChapterDraftState
  addedKey: string
} {
  const addedKey = `draft-chapter-${state.nextClientKey}`
  const created: DraftChapter = {
    key: addedKey,
    chapterId: null,
    chapterName: "",
    schoolIds: [],
  }
  return {
    addedKey,
    state: {
      ...state,
      draft: [...state.draft, created],
      nextClientKey: state.nextClientKey + 1,
    },
  }
}

export function renameChapter(
  state: ChapterDraftState,
  key: string,
  chapterName: string,
): ChapterDraftState {
  let changed = false
  const nextDraft = state.draft.map((chapter) => {
    if (chapter.key !== key) return chapter
    if (chapter.chapterName === chapterName) return chapter
    changed = true
    return { ...chapter, chapterName }
  })
  return changed ? { ...state, draft: nextDraft } : state
}

// 학교를 다른 지부(toKey) 또는 배정 대기(null)로 옮긴다. 한 학교는 동시에 한 지부에만 속한다
export function moveSchool(
  state: ChapterDraftState,
  schoolId: string,
  toKey: string | null,
  validSchoolIds: ReadonlySet<string>,
): ChapterDraftState {
  if (!validSchoolIds.has(schoolId)) return state
  if (toKey !== null && !state.draft.some((chapter) => chapter.key === toKey)) {
    return state
  }

  const currentChapter = state.draft.find((chapter) =>
    chapter.schoolIds.includes(schoolId),
  )
  const currentKey = currentChapter?.key ?? null
  if (currentKey === toKey) return state

  const nextDraft = state.draft.map((chapter) => {
    const withoutSchool = chapter.schoolIds.filter((id) => id !== schoolId)
    if (chapter.key === toKey) {
      return { ...chapter, schoolIds: [...withoutSchool, schoolId] }
    }
    if (withoutSchool.length === chapter.schoolIds.length) return chapter
    return { ...chapter, schoolIds: withoutSchool }
  })

  return { ...state, draft: nextDraft }
}

export function removeChapter(
  state: ChapterDraftState,
  key: string,
): { state: ChapterDraftState; removed: RemovedChapterSnapshot | null } {
  const index = state.draft.findIndex((chapter) => chapter.key === key)
  if (index === -1) return { state, removed: null }

  const target = state.draft[index]
  if (!target) return { state, removed: null }

  const nextDraft = state.draft.filter((chapter) => chapter.key !== key)
  return {
    state: { ...state, draft: nextDraft },
    removed: {
      chapter: cloneDraftChapter(target),
      index,
      savedBase: state.saved,
    },
  }
}

// 편집 기준이 바뀐 뒤 되돌린 지부에 붙이는 key. 같은 스냅샷을 다시 되돌려도 같은 key라 중복되지 않는다
function toRestoredChapterKey(key: string): string {
  return `restored-chapter-${key}`
}

export function restoreChapter(
  state: ChapterDraftState,
  snapshot: RemovedChapterSnapshot,
): ChapterDraftState {
  // 저장 전에 되돌리면 서버 지부 ID를 그대로 살린다. 삭제를 저장했거나 최신 배정을 다시 받은 뒤라면
  // 그 ID는 서버에서 이미 지워졌을 수 있어 이름과 학교만 가진 새 지부로 되돌린다
  const isSameBase = snapshot.savedBase === state.saved
  const restoredChapter: DraftChapter = isSameBase
    ? cloneDraftChapter(snapshot.chapter)
    : {
        ...cloneDraftChapter(snapshot.chapter),
        key: toRestoredChapterKey(snapshot.chapter.key),
        chapterId: null,
      }

  // 이미 같은 key가 있으면(같은 스냅샷을 다시 되돌렸거나 재조회한 배정에 그 지부가 남아 있으면) 넣지 않는다
  if (
    state.draft.some(
      (chapter) =>
        chapter.key === snapshot.chapter.key ||
        chapter.key === restoredChapter.key,
    )
  ) {
    return state
  }

  const restoredSchoolIds = new Set(snapshot.chapter.schoolIds)
  // 삭제 뒤 다른 지부로 옮겨진 학교가 있다면 원래 지부 복원 시 중복 배정이 생기지 않게 뺀다
  const cleanedDraft = state.draft.map((chapter) => {
    const filtered = chapter.schoolIds.filter(
      (id) => !restoredSchoolIds.has(id),
    )
    return filtered.length === chapter.schoolIds.length
      ? chapter
      : { ...chapter, schoolIds: filtered }
  })

  const insertIndex = Math.min(Math.max(0, snapshot.index), cleanedDraft.length)
  const nextDraft = [
    ...cleanedDraft.slice(0, insertIndex),
    restoredChapter,
    ...cleanedDraft.slice(insertIndex),
  ]

  return { ...state, draft: nextDraft }
}

// 카드별 초기화: 저장된 지부는 마지막 저장 상태로 되돌리고(다른 카드로 간 원래 학교도 회수), 새 카드는 이름과 학교를 비운다
export function resetChapter(
  state: ChapterDraftState,
  key: string,
): ChapterDraftState {
  const targetExists = state.draft.some((chapter) => chapter.key === key)
  if (!targetExists) return state

  const savedChapter = state.saved.find((chapter) => chapter.key === key)
  if (!savedChapter) {
    const nextDraft = state.draft.map((chapter) =>
      chapter.key === key
        ? { ...chapter, chapterName: "", schoolIds: [] }
        : chapter,
    )
    return { ...state, draft: nextDraft }
  }

  const reclaimedSchoolIds = new Set(savedChapter.schoolIds)
  const nextDraft = state.draft.map((chapter) => {
    if (chapter.key === key) {
      return {
        ...chapter,
        chapterName: savedChapter.chapterName,
        schoolIds: [...savedChapter.schoolIds],
      }
    }
    const remaining = chapter.schoolIds.filter(
      (id) => !reclaimedSchoolIds.has(id),
    )
    return remaining.length === chapter.schoolIds.length
      ? chapter
      : { ...chapter, schoolIds: remaining }
  })

  return { ...state, draft: nextDraft }
}

export function resetAll(state: ChapterDraftState): ChapterDraftState {
  return {
    ...state,
    draft: state.saved.map(cloneDraftChapter),
  }
}

export function isChapterDirty(state: ChapterDraftState, key: string): boolean {
  const current = state.draft.find((chapter) => chapter.key === key)
  if (!current) return false

  const saved = state.saved.find((chapter) => chapter.key === key)
  if (!saved) {
    return current.chapterName !== "" || current.schoolIds.length > 0
  }

  return (
    current.chapterName !== saved.chapterName ||
    !sameStringArray(current.schoolIds, saved.schoolIds)
  )
}

export function isDirty(state: ChapterDraftState): boolean {
  if (state.draft.length !== state.saved.length) return true
  return state.draft.some((chapter, index) => {
    const saved = state.saved[index]
    if (!saved) return true
    return (
      chapter.key !== saved.key ||
      chapter.chapterId !== saved.chapterId ||
      chapter.chapterName !== saved.chapterName ||
      !sameStringArray(chapter.schoolIds, saved.schoolIds)
    )
  })
}

export function hasEmptyName(draft: readonly DraftChapter[]): boolean {
  return draft.some((chapter) => chapter.chapterName.trim().length === 0)
}

export function findDuplicateName(
  draft: readonly DraftChapter[],
): string | null {
  const seen = new Set<string>()
  for (const chapter of draft) {
    const normalized = chapter.chapterName.trim()
    if (!normalized) continue
    if (seen.has(normalized)) return normalized
    seen.add(normalized)
  }
  return null
}

export function partitionSchools<School extends ChapterSchool>(
  schools: readonly School[],
  draft: readonly DraftChapter[],
): { unassigned: School[]; assigned: School[] } {
  const assignedIds = new Set<string>()
  for (const chapter of draft) {
    for (const schoolId of chapter.schoolIds) {
      assignedIds.add(schoolId)
    }
  }

  const unassigned: School[] = []
  const assigned: School[] = []
  for (const school of schools) {
    if (assignedIds.has(school.schoolId)) {
      assigned.push(school)
    } else {
      unassigned.push(school)
    }
  }

  return { unassigned, assigned }
}

// 저장 요청. 마지막으로 받은 지부 중 편집 화면에 없는 지부는 삭제할 지부로 보낸다
export function toChapterSaveInput(
  state: ChapterDraftState,
  validSchoolIds?: ReadonlySet<string>,
): ChapterSaveInput {
  const keptIds = new Set(state.draft.map((chapter) => chapter.chapterId))
  return {
    revision: state.revision,
    chapters: state.draft.map((chapter) => ({
      key: chapter.key,
      chapterId: chapter.chapterId,
      chapterName: chapter.chapterName.trim(),
      schoolIds: validSchoolIds
        ? chapter.schoolIds.filter((id) => validSchoolIds.has(id))
        : [...chapter.schoolIds],
    })),
    deletedChapterIds: state.saved.flatMap((chapter) =>
      chapter.chapterId === null || keptIds.has(chapter.chapterId)
        ? []
        : [chapter.chapterId],
    ),
  }
}
