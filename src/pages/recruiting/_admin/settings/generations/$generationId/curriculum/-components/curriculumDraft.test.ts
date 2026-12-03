import { describe, expect, it } from "vitest"

import {
  createEmptyWorkbook,
  insertAt,
  removeById,
  updateById,
} from "./curriculumDraft"

const ITEMS = [
  { id: "a", title: "A" },
  { id: "b", title: "B" },
]

describe("curriculumDraft", () => {
  it("새 워크북은 빈 미션 세 개로 시작한다", () => {
    const workbook = createEmptyWorkbook()

    expect(workbook.title).toBe("")
    expect(workbook.missions).toHaveLength(3)
    expect(new Set(workbook.missions.map(({ id }) => id)).size).toBe(3)
  })

  it("id로 항목 하나만 바꾸거나 지운다", () => {
    expect(updateById(ITEMS, "b", (item) => ({ ...item, title: "C" }))).toEqual(
      [
        { id: "a", title: "A" },
        { id: "b", title: "C" },
      ],
    )
    expect(removeById(ITEMS, "a")).toEqual([{ id: "b", title: "B" }])
  })

  it("지웠던 자리에 다시 넣는다", () => {
    const removed = ITEMS[0]
    expect(insertAt(removeById(ITEMS, "a"), 0, removed)).toEqual(ITEMS)
  })
})
