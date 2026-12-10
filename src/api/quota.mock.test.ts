import { describe, expect, it } from "vitest"

import { createMockQuotaOverview, saveMockQuotas } from "./quota.mock"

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
