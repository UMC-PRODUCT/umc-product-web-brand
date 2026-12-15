import { afterEach, describe, expect, it } from "vitest"

import {
  getMockPartCurriculum,
  publishMockPartCurriculum,
  replaceMockPartCurriculum,
  resetMockPartCurriculums,
} from "./curriculum.mock"
import { getErrorStatus } from "./errors"

describe("curriculum mock", () => {
  afterEach(() => {
    resetMockPartCurriculums()
  })

  it("저장하면 새 revision과 새 항목 id를 준다", () => {
    const { revision } = getMockPartCurriculum("6", "31")

    const saved = replaceMockPartCurriculum("6", "31", {
      revision,
      curriculums: [
        {
          curriculumId: null,
          title: "새 커리큘럼",
          workbooks: [
            {
              workbookId: null,
              title: "워크북",
              missions: [{ missionId: null, title: "미션" }],
            },
          ],
        },
      ],
    })

    expect(saved.revision).not.toBe(revision)
    expect(saved.curriculums[0]?.curriculumId).toBeTruthy()
    expect(saved.curriculums[0]?.missionCount).toBe(1)
    expect(getMockPartCurriculum("6", "31").curriculums).toHaveLength(1)
  })

  it("오래된 revision으로 저장하면 409로 거절한다", () => {
    expect.assertions(1)
    try {
      replaceMockPartCurriculum("6", "31", { revision: "old", curriculums: [] })
    } catch (error) {
      expect(getErrorStatus(error)).toBe(409)
    }
  })

  it("이름이 빈 항목이 있으면 게시를 거절한다", () => {
    const { revision } = getMockPartCurriculum("6", "31")
    const saved = replaceMockPartCurriculum("6", "31", {
      revision,
      curriculums: [{ curriculumId: null, title: " ", workbooks: [] }],
    })

    expect(() =>
      publishMockPartCurriculum("6", "31", { revision: saved.revision }),
    ).toThrow()
  })

  it("게시하면 다음날 한국 시간 00:00에 반영되는 예약을 만든다", () => {
    const { revision } = getMockPartCurriculum("6", "31")
    const saved = replaceMockPartCurriculum("6", "31", {
      revision,
      curriculums: [{ curriculumId: null, title: "커리큘럼", workbooks: [] }],
    })

    const publication = publishMockPartCurriculum("6", "31", {
      revision: saved.revision,
    })

    expect(new Date(publication.effectiveAt).getUTCHours()).toBe(15)
    expect(getMockPartCurriculum("6", "31").pendingPublication).toEqual(
      publication,
    )
  })
})
