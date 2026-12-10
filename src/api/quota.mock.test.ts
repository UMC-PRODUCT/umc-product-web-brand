import { describe, expect, it } from "vitest"

import {
  createMockQuotaOverview,
  createMockQuotaPreview,
  saveMockQuotas,
} from "./quota.mock"

function findSchool(schoolId: string) {
  return createMockQuotaOverview()
    .chapters.flatMap(({ schools }) => schools)
    .find((school) => school.schoolId === schoolId)
}

describe("quota mock 저장", () => {
  it("저장한 학교의 값과 새 revision을 다음 조회에 돌려주고 다른 학교는 그대로 둔다", () => {
    const before = createMockQuotaOverview()
    const untouchedBefore = findSchool("101")

    saveMockQuotas({
      revision: before.revision,
      schools: [{ schoolId: 103, plan: 1, design: 2, webPe: 3, mobilePe: 4 }],
    })

    expect(findSchool("103")).toMatchObject({
      plan: "1",
      design: "2",
      webPe: "3",
      mobilePe: "4",
      totalCount: "10",
      isSet: true,
    })
    expect(findSchool("103")?.lastModifiedAt).not.toBeNull()
    expect(findSchool("101")).toEqual(untouchedBefore)
    expect(createMockQuotaOverview().revision).not.toBe(before.revision)
  })
})

describe("quota mock 자동 배정안", () => {
  it("지부 id를 주면 그 지부만, null이면 모든 지부를 지원자 수 안에서 계산한다", () => {
    const overview = createMockQuotaOverview()
    const otter = overview.chapters.find(({ chapterId }) => chapterId === "1")

    const single = createMockQuotaPreview({ chapterId: 1 })
    const all = createMockQuotaPreview({ chapterId: null })

    expect(single.chapters.map(({ chapterId }) => chapterId)).toEqual(["1"])
    expect(all.chapters).toHaveLength(overview.chapters.length)
    const assignedPlan = single.chapters[0]?.schools.reduce(
      (sum, school) => sum + Number(school.plan),
      0,
    )
    expect(assignedPlan).toBeLessThanOrEqual(
      Number(otter?.chapterApplicantCount.plan),
    )
  })
})
