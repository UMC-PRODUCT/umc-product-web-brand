import { describe, expect, it } from "vitest"

import {
  createEmptyCurriculum,
  createEmptyWorkbook,
  removeById,
  updateById,
} from "./curriculumDraft"

describe("curriculumDraft", () => {
  it("새 커리큘럼과 워크북은 서버 id 없이 만든다", () => {
    expect(createEmptyCurriculum().serverId).toBeNull()
    const workbook = createEmptyWorkbook()
    expect(workbook.serverId).toBeNull()
    expect(workbook.missions).toHaveLength(3)
    expect(workbook.missions.every(({ serverId }) => serverId === null)).toBe(
      true,
    )
  })

  it("id로 항목을 바꾸고 지운다", () => {
    const items = [
      { id: "a", title: "A" },
      { id: "b", title: "B" },
    ]

    expect(
      updateById(items, "b", (item) => ({ ...item, title: "BB" })),
    ).toEqual([
      { id: "a", title: "A" },
      { id: "b", title: "BB" },
    ])
    expect(removeById(items, "a")).toEqual([{ id: "b", title: "B" }])
  })
})
