import { describe, expect, it } from "vitest"

import { type AdminNoticeSummary } from "@/api/adminNotice.types"

import { sortNotices } from "./sortNotices"

function notice(
  noticeId: string,
  schoolName: string,
  status: AdminNoticeSummary["status"],
): AdminNoticeSummary {
  return {
    noticeId,
    schoolId: noticeId,
    schoolName,
    title: `${schoolName} UMC 12기 정규 모집`,
    round: null,
    status,
    startAt: "2027-02-28T15:00:00Z",
    endAt: "2027-03-19T15:00:00Z",
  }
}

describe("sortNotices", () => {
  it("모집 중인 공고를 먼저 두고 같은 상태 안에서는 학교 이름 가나다순으로 둔다", () => {
    const sorted = sortNotices([
      notice("1", "세종대학교", "CLOSED"),
      notice("2", "홍익대학교", "OPEN"),
      notice("3", "가톨릭대학교", "OPEN"),
      notice("4", "안양대학교", "CLOSED"),
      notice("5", "덕성여자대학교", "OPEN"),
    ])

    expect(sorted.map(({ noticeId }) => noticeId)).toEqual([
      "3",
      "5",
      "2",
      "1",
      "4",
    ])
  })

  it("받은 목록은 바꾸지 않는다", () => {
    const notices = [
      notice("1", "홍익대학교", "OPEN"),
      notice("2", "가톨릭대학교", "OPEN"),
    ]

    sortNotices(notices)

    expect(notices.map(({ noticeId }) => noticeId)).toEqual(["1", "2"])
  })
})
