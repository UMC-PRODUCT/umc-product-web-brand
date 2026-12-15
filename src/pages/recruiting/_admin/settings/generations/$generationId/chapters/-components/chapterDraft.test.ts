import { describe, expect, it } from "vitest"

import {
  type ChapterAssignments,
  type ChapterSchool,
} from "@/api/chapter.types"

import {
  addChapter,
  createChapterDraftState,
  findDuplicateName,
  hasEmptyName,
  isChapterDirty,
  isDirty,
  moveSchool,
  partitionSchools,
  removeChapter,
  renameChapter,
  resetAll,
  resetChapter,
  restoreChapter,
  syncSavedChapters,
  toChapterSaveInput,
} from "./chapterDraft"

const SCHOOLS: readonly ChapterSchool[] = [
  { schoolId: "101", schoolName: "숙명여자대학교" },
  { schoolId: "102", schoolName: "성신여자대학교" },
  { schoolId: "201", schoolName: "가톨릭대학교" },
  { schoolId: "301", schoolName: "가천대학교" },
]

const VALID_IDS = new Set(SCHOOLS.map((school) => school.schoolId))

const INITIAL_CHAPTERS: ChapterAssignments = {
  revision: "rev-1",
  chapters: [
    { chapterId: "1", chapterName: "수달", schoolIds: ["101", "102"] },
    { chapterId: "2", chapterName: "아홀로틀", schoolIds: ["201"] },
  ],
  schools: [...SCHOOLS],
}

describe("chapterDraft", () => {
  it("초기화할 때 학교 목록에 없는 schoolId는 무시한다", () => {
    const state = createChapterDraftState(
      {
        revision: "rev-1",
        chapters: [
          {
            chapterId: "1",
            chapterName: "수달",
            schoolIds: ["101", "missing-school", "101"],
          },
        ],
      },
      VALID_IDS,
    )

    expect(state.draft[0]?.schoolIds).toEqual(["101"])
    expect(isDirty(state)).toBe(false)
  })

  it("지부를 추가하면 맨 아래에 빈 지부가 생기고 dirty 상태가 된다", () => {
    const initial = createChapterDraftState(INITIAL_CHAPTERS, VALID_IDS)
    const { state, addedKey } = addChapter(initial)

    expect(state.draft).toHaveLength(3)
    expect(state.draft[2]).toEqual({
      key: addedKey,
      chapterId: null,
      chapterName: "",
      schoolIds: [],
    })
    expect(isDirty(state)).toBe(true)
    expect(hasEmptyName(state.draft)).toBe(true)
    // 아직 이름도 학교도 입력하지 않은 새 카드는 카드별 초기화 대상이 아니다
    expect(isChapterDirty(state, addedKey)).toBe(false)
  })

  it("지부명을 변경하고 빈 이름·공백 이름·중복 이름을 판별한다", () => {
    let state = createChapterDraftState(INITIAL_CHAPTERS, VALID_IDS)
    const added = addChapter(state)
    state = added.state

    // 공백만 있는 이름도 빈 이름으로 본다
    state = renameChapter(state, added.addedKey, "   ")
    expect(hasEmptyName(state.draft)).toBe(true)
    expect(findDuplicateName(state.draft)).toBeNull()
    expect(isChapterDirty(state, added.addedKey)).toBe(true)

    // 앞뒤 공백을 제거했을 때 기존 지부와 같으면 중복이다
    state = renameChapter(state, added.addedKey, "  수달  ")
    expect(hasEmptyName(state.draft)).toBe(false)
    expect(findDuplicateName(state.draft)).toBe("수달")

    // 다른 이름으로 바꾸면 중복이 해소된다
    state = renameChapter(state, added.addedKey, "쿼카")
    expect(findDuplicateName(state.draft)).toBeNull()
    expect(toChapterSaveInput(state, VALID_IDS).chapters[2]).toEqual({
      key: added.addedKey,
      chapterId: null,
      chapterName: "쿼카",
      schoolIds: [],
    })
  })

  it("학교를 다른 지부나 배정 대기로 옮기면 한 지부에만 속하고, 같은 지부나 없는 학교는 무시한다", () => {
    const initial = createChapterDraftState(INITIAL_CHAPTERS, VALID_IDS)

    // 없는 학교 id는 무시
    expect(moveSchool(initial, "unknown", "1", VALID_IDS)).toBe(initial)
    // 같은 지부로 옮기면 변화 없음
    expect(moveSchool(initial, "101", "1", VALID_IDS)).toBe(initial)
    // 이미 미배정인 학교를 배정 대기로 옮기면 변화 없음
    expect(moveSchool(initial, "301", null, VALID_IDS)).toBe(initial)
    // 없는 지부 key로 옮기면 변화 없음
    expect(moveSchool(initial, "301", "missing-chapter", VALID_IDS)).toBe(
      initial,
    )

    // 미배정 학교를 지부 1로 배정
    const assigned = moveSchool(initial, "301", "1", VALID_IDS)
    expect(assigned.draft[0]?.schoolIds).toEqual(["101", "102", "301"])
    expect(isChapterDirty(assigned, "1")).toBe(true)

    // 지부 1의 학교를 지부 2로 이동 (한 지부에만 존재)
    const transferred = moveSchool(assigned, "101", "2", VALID_IDS)
    expect(transferred.draft[0]?.schoolIds).toEqual(["102", "301"])
    expect(transferred.draft[1]?.schoolIds).toEqual(["201", "101"])

    // 지부 2에서 배정 대기로 해제
    const unassigned = moveSchool(transferred, "101", null, VALID_IDS)
    expect(unassigned.draft[1]?.schoolIds).toEqual(["201"])
    expect(
      partitionSchools(SCHOOLS, unassigned.draft).unassigned.map(
        (school) => school.schoolId,
      ),
    ).toEqual(["101"])
  })

  it("학교 목록과 편집 상태를 합쳐 배정 대기/배정된 학교를 나눈다", () => {
    const state = createChapterDraftState(INITIAL_CHAPTERS, VALID_IDS)
    const { unassigned, assigned } = partitionSchools(SCHOOLS, state.draft)

    expect(unassigned.map((school) => school.schoolId)).toEqual(["301"])
    expect(assigned.map((school) => school.schoolId)).toEqual([
      "101",
      "102",
      "201",
    ])
  })

  it("카드별 초기화: 다른 카드로 옮겨진 원래 학교도 이 카드로 돌아온다", () => {
    let state = createChapterDraftState(INITIAL_CHAPTERS, VALID_IDS)
    state = renameChapter(state, "1", "수달 수정")
    // 101을 지부 2로 옮기고, 미배정 301을 지부 1에 넣는다
    state = moveSchool(state, "101", "2", VALID_IDS)
    state = moveSchool(state, "301", "1", VALID_IDS)

    expect(state.draft[0]?.schoolIds).toEqual(["102", "301"])
    expect(state.draft[1]?.schoolIds).toEqual(["201", "101"])

    // 지부 1을 초기화하면 101이 지부 2에서 빠지고 지부 1로 복원되며, 301은 배정 대기로 돌아간다
    state = resetChapter(state, "1")
    expect(state.draft[0]).toEqual({
      key: "1",
      chapterId: "1",
      chapterName: "수달",
      schoolIds: ["101", "102"],
    })
    expect(state.draft[1]?.schoolIds).toEqual(["201"])
    expect(isChapterDirty(state, "1")).toBe(false)
    expect(isDirty(state)).toBe(false)
  })

  it("카드별 초기화: 저장된 적 없는 새 카드는 이름을 비우고 학교를 배정 대기로 돌린다", () => {
    const initial = createChapterDraftState(INITIAL_CHAPTERS, VALID_IDS)
    const added = addChapter(initial)
    let state = renameChapter(added.state, added.addedKey, "새 지부")
    state = moveSchool(state, "301", added.addedKey, VALID_IDS)

    state = resetChapter(state, added.addedKey)
    expect(state.draft[2]).toEqual({
      key: added.addedKey,
      chapterId: null,
      chapterName: "",
      schoolIds: [],
    })
    expect(
      partitionSchools(SCHOOLS, state.draft).unassigned.map(
        (school) => school.schoolId,
      ),
    ).toEqual(["301"])
  })

  it("지부를 삭제하면 소속 학교가 배정 대기로 돌아가고, 되돌리기하면 원래 위치와 학교가 복원된다", () => {
    const initial = createChapterDraftState(INITIAL_CHAPTERS, VALID_IDS)
    const { state: afterRemove, removed } = removeChapter(initial, "1")

    expect(removed).not.toBeNull()
    expect(afterRemove.draft.map((chapter) => chapter.key)).toEqual(["2"])
    expect(
      partitionSchools(SCHOOLS, afterRemove.draft).unassigned.map(
        (school) => school.schoolId,
      ),
    ).toEqual(["101", "102", "301"])

    // 삭제 후 101을 지부 2로 옮겼다가 삭제한 지부 1을 되돌려도 중복 배정 없이 지부 1이 원래 위치(0번)로 복원된다
    const movedBeforeRestore = moveSchool(afterRemove, "101", "2", VALID_IDS)
    const restored = removed
      ? restoreChapter(movedBeforeRestore, removed)
      : movedBeforeRestore

    expect(restored.draft.map((chapter) => chapter.key)).toEqual(["1", "2"])
    expect(restored.draft[0]?.schoolIds).toEqual(["101", "102"])
    expect(restored.draft[1]?.schoolIds).toEqual(["201"])

    // 같은 스냅샷을 두 번 되돌려도 중복 카드가 생기지 않는다
    const restoredTwice = removed ? restoreChapter(restored, removed) : restored
    expect(restoredTwice.draft).toHaveLength(2)
  })

  it("전체 초기화와 저장 기준 갱신이 올바르게 동작한다", () => {
    const initial = createChapterDraftState(INITIAL_CHAPTERS, VALID_IDS)
    const added = addChapter(initial)
    const edited = renameChapter(added.state, added.addedKey, "티라노")

    const reset = resetAll(edited)
    expect(isDirty(reset)).toBe(false)
    expect(reset.draft).toEqual(initial.saved)

    const synced = syncSavedChapters(
      edited,
      {
        revision: "rev-2",
        chapters: [
          ...INITIAL_CHAPTERS.chapters,
          { chapterId: "6", chapterName: "티라노", schoolIds: [] },
        ],
      },
      VALID_IDS,
    )
    expect(isDirty(synced)).toBe(false)
    expect(synced.draft).toHaveLength(3)
    expect(synced.revision).toBe("rev-2")
  })

  it("저장 요청에 편집 버전, 새 지부의 임시 키, 지운 지부 ID를 담는다", () => {
    let state = createChapterDraftState(INITIAL_CHAPTERS, VALID_IDS)
    state = removeChapter(state, "2").state
    const added = addChapter(state)
    state = renameChapter(added.state, added.addedKey, "  티라노 ")
    state = moveSchool(state, "201", added.addedKey, VALID_IDS)

    expect(toChapterSaveInput(state, VALID_IDS)).toEqual({
      revision: "rev-1",
      chapters: [
        {
          key: "1",
          chapterId: "1",
          chapterName: "수달",
          schoolIds: ["101", "102"],
        },
        {
          key: added.addedKey,
          chapterId: null,
          chapterName: "티라노",
          schoolIds: ["201"],
        },
      ],
      deletedChapterIds: ["2"],
    })
  })

  it("저장으로 편집 기준이 바뀐 뒤 되돌리면 지운 지부를 새 지부로 복원해 삭제된 ID를 다시 보내지 않는다", () => {
    const initial = createChapterDraftState(INITIAL_CHAPTERS, VALID_IDS)
    const { state: afterRemove, removed } = removeChapter(initial, "2")
    if (!removed) throw new Error("삭제 스냅샷이 없습니다")
    // 지부 2를 지운 저장 결과
    const saved = syncSavedChapters(
      afterRemove,
      {
        revision: "rev-2",
        chapters: [
          { chapterId: "1", chapterName: "수달", schoolIds: ["101", "102"] },
        ],
      },
      VALID_IDS,
    )

    const restored = restoreChapter(saved, removed)

    expect(restored.draft).toHaveLength(2)
    const restoredChapter = restored.draft[1]
    expect(restoredChapter).toMatchObject({
      chapterId: null,
      chapterName: "아홀로틀",
      schoolIds: ["201"],
    })
    expect(restoredChapter?.key).not.toBe("2")
    expect(isDirty(restored)).toBe(true)
    const input = toChapterSaveInput(restored, VALID_IDS)
    expect(input.chapters.map((chapter) => chapter.chapterId)).toEqual([
      "1",
      null,
    ])
    expect(input.deletedChapterIds).toEqual([])

    // 같은 스냅샷을 두 번 되돌려도 새 지부가 두 번 생기지 않는다
    expect(restoreChapter(restored, removed).draft).toHaveLength(2)
  })
})
