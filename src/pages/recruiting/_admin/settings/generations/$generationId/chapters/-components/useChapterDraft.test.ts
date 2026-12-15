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
  it("잠긴 동안에는 지부 추가·이름 변경·학교 이동·삭제·되돌리기·초기화가 상태를 바꾸지 않는다", () => {
    const { result, rerender } = renderDraft(false)
    let snapshot: ReturnType<typeof result.current.removeChapter> = null
    act(() => {
      snapshot = result.current.removeChapter("2")
    })
    expect(snapshot).not.toBeNull()
    const beforeLock = result.current.chapters

    rerender({ locked: true })
    act(() => {
      expect(result.current.addChapter()).toBeNull()
      result.current.renameChapter("1", "바뀐 이름")
      result.current.moveSchool("102", "1")
      expect(result.current.removeChapter("1")).toBeNull()
      if (snapshot) result.current.restoreChapter(snapshot)
      result.current.resetChapter("1")
      result.current.resetAll()
    })

    expect(result.current.chapters).toEqual(beforeLock)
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
