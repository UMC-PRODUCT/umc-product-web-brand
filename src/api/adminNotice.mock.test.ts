import { describe, expect, it } from "vitest"

import {
  createMockAdminNoticeChapters,
  createMockAdminNoticeDetail,
} from "./adminNotice.mock"

describe("admin notice mock", () => {
  it("목록의 모든 공고에 상세가 있다", () => {
    const notices = createMockAdminNoticeChapters().flatMap(
      ({ notices }) => notices,
    )

    for (const { noticeId } of notices) {
      expect(createMockAdminNoticeDetail(noticeId).noticeId).toBe(noticeId)
    }
  })

  it("공고가 없는 지부도 빈 목록으로 담는다", () => {
    expect(
      createMockAdminNoticeChapters().some(
        ({ notices }) => notices.length === 0,
      ),
    ).toBe(true)
  })

  it("없는 공고 id는 거절한다", () => {
    expect(() => createMockAdminNoticeDetail("999")).toThrow()
  })
})
