import { describe, expect, it } from "vitest"

import { type RecruitingQuotaPreviewV2Response } from "@/api/quota.types"

import { toAutoAssignedChapters } from "./autoAssignment"

const PREVIEW: RecruitingQuotaPreviewV2Response = {
  chapters: [
    {
      chapterId: "42",
      chapterName: "수달",
      schools: [
        {
          schoolId: "29",
          schoolName: "중앙대",
          plan: "3",
          design: "3",
          webPe: "10",
          mobilePe: "9",
        },
        {
          schoolId: "30",
          schoolName: "숭실대",
          plan: "2",
          design: "2",
          webPe: "8",
          mobilePe: "7",
        },
      ],
    },
  ],
}

describe("toAutoAssignedChapters", () => {
  it("지부별로 학교 id마다 문자열 숫자를 트랙 열 값으로 바꾼다", () => {
    const [otter] = toAutoAssignedChapters(PREVIEW)

    expect(otter?.chapterId).toBe("42")
    expect(otter?.quotaBySchoolId.get("29")).toEqual({
      plan: 3,
      design: 3,
      webPe: 10,
      mobilePe: 9,
    })
    expect(otter?.quotaBySchoolId.get("30")).toEqual({
      plan: 2,
      design: 2,
      webPe: 8,
      mobilePe: 7,
    })
  })

  it("배정안이 없는 응답은 빈 목록이다", () => {
    expect(toAutoAssignedChapters({ chapters: [] })).toEqual([])
  })
})
