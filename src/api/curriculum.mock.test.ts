import { describe, expect, it } from "vitest"

import {
  createMockCurriculumDetail,
  createMockCurriculumList,
} from "./curriculum.mock"

describe("curriculum mock", () => {
  it("목록의 개수는 상세의 워크북과 미션 수와 같다", () => {
    for (const summary of createMockCurriculumList()) {
      const detail = createMockCurriculumDetail(summary.curriculumId)
      const workbooks = detail.weeks.flatMap((item) => item.workbooks)
      const missions = workbooks.flatMap((item) => item.missions)

      expect(summary.part).toBe(detail.part)
      expect(summary.workbookCount).toBe(String(workbooks.length))
      expect(summary.missionCount).toBe(String(missions.length))
      expect(summary.weeks.map((item) => item.weekId)).toEqual(
        detail.weeks.map((item) => item.weekId),
      )
    }
  })

  it("없는 커리큘럼 id는 거절한다", () => {
    expect(() => createMockCurriculumDetail("999")).toThrow()
  })
})
