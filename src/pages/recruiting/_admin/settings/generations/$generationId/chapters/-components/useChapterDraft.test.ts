import { act, renderHook } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { type ChapterAssignments } from "@/api/chapter.types"

import { useChapterDraft } from "./useChapterDraft"

const GENERATION_ID = "11"

const ASSIGNMENTS: ChapterAssignments = {
  revision: "rev-1",
  chapters: [
    { chapterId: "1", chapterName: "수달", schoolIds: ["101"] },
    { chapterId: "2", chapterName: "아홀로틀", schoolIds: [] },
  ],
  schools: [
    { schoolId: "101", schoolName: "숙명여자대학교" },
    { schoolId: "102", schoolName: "성신여자대학교" },
  ],
}

function renderDraft(locked: boolean) {
  return renderHook(
    ({ locked }) => useChapterDraft(GENERATION_ID, ASSIGNMENTS, { locked }),
    { initialProps: { locked } },
  )
}

describe("useChapterDraft 저장 중 잠금", () => {
  it("잠긴 동안에는 지부 추가·이름 변경·학교 이동·삭제·초기화가 상태를 바꾸지 않는다", () => {
    const { result, rerender } = renderDraft(false)
    let removed = false
    act(() => {
      removed = result.current.removeChapter("2")
    })
    expect(removed).toBe(true)
    const beforeLock = result.current.chapters

    rerender({ locked: true })
    act(() => {
      expect(result.current.addChapter()).toBeNull()
      result.current.renameChapter("1", "바뀐 이름")
      result.current.moveSchool("102", "1")
      expect(result.current.removeChapter("1")).toBe(false)
      result.current.resetChapter("1")
      result.current.resetAll()
    })

    expect(result.current.chapters).toEqual(beforeLock)
  })

  it("없는 지부를 지우면 false를 돌려주고 상태를 바꾸지 않는다", () => {
    const { result } = renderDraft(false)
    const before = result.current.chapters

    act(() => {
      expect(result.current.removeChapter("없는 지부")).toBe(false)
    })

    expect(result.current.chapters).toBe(before)
  })

  it("잠긴 동안에도 저장 결과는 편집 기준과 화면에 반영한다", () => {
    const { result } = renderDraft(true)
    const saved: ChapterAssignments = {
      ...ASSIGNMENTS,
      revision: "rev-2",
      chapters: [{ chapterId: "1", chapterName: "수달 개편", schoolIds: [] }],
    }

    act(() => result.current.commitSaved(saved))

    expect(
      result.current.chapters.map((chapter) => chapter.chapterName),
    ).toEqual(["수달 개편"])
    expect(result.current.isDirty).toBe(false)
    expect(result.current.getSaveInput().revision).toBe("rev-2")
  })
})

describe("useChapterDraft 재조회한 배정 반영", () => {
  // 다른 화면에 다녀온 사이 서버의 지부명과 편집 버전이 바뀌었다
  const LATEST: ChapterAssignments = {
    ...ASSIGNMENTS,
    revision: "rev-2",
    chapters: [
      { chapterId: "1", chapterName: "수달 개편", schoolIds: ["101"] },
      { chapterId: "2", chapterName: "아홀로틀", schoolIds: ["102"] },
    ],
  }

  function renderWithAssignments() {
    return renderHook(
      ({ assignments }) => useChapterDraft(GENERATION_ID, assignments),
      { initialProps: { assignments: ASSIGNMENTS } },
    )
  }

  const chapterNames = (chapters: readonly { chapterName: string }[]) =>
    chapters.map((chapter) => chapter.chapterName)

  it("편집 전이면 새로 받은 배정으로 편집 기준과 화면을 바꾼다", () => {
    const { result, rerender } = renderWithAssignments()

    rerender({ assignments: LATEST })

    expect(chapterNames(result.current.chapters)).toEqual([
      "수달 개편",
      "아홀로틀",
    ])
    expect(result.current.isDirty).toBe(false)
    expect(result.current.getSaveInput().revision).toBe("rev-2")
  })

  it("편집 중이면 새로 받은 배정으로 덮어쓰지 않고, 초기화하면 최신 배정을 반영한다", () => {
    const { result, rerender } = renderWithAssignments()
    act(() => result.current.renameChapter("2", "아홀로틀 개편"))

    rerender({ assignments: LATEST })

    expect(chapterNames(result.current.chapters)).toEqual([
      "수달",
      "아홀로틀 개편",
    ])
    expect(result.current.getSaveInput().revision).toBe("rev-1")

    act(() => result.current.resetAll())

    expect(chapterNames(result.current.chapters)).toEqual([
      "수달 개편",
      "아홀로틀",
    ])
    expect(result.current.isDirty).toBe(false)
    expect(result.current.getSaveInput().revision).toBe("rev-2")
  })
})
