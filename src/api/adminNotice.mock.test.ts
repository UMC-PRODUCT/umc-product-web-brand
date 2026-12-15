import { describe, expect, it } from "vitest"

import {
  createMockAdminNoticeChapters,
  createMockAdminNoticeDetail,
  createMockAdminNoticeStore,
} from "./adminNotice.mock"

function findNotice(
  store: ReturnType<typeof createMockAdminNoticeStore>,
  noticeId: string,
) {
  return store
    .getChapters()
    .flatMap(({ notices }) => notices)
    .find((notice) => notice.noticeId === noticeId)
}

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

  it("마감한 공고는 마감 상태가 된다", () => {
    const store = createMockAdminNoticeStore()

    store.close("101")

    expect(findNotice(store, "101")?.status).toBe("CLOSED")
  })

  it("삭제한 공고는 목록에서 빠지고 나머지 순서는 그대로다", () => {
    const store = createMockAdminNoticeStore()
    const remainingIds = store
      .getChapters()
      .flatMap(({ notices }) => notices)
      .map(({ noticeId }) => noticeId)
      .filter((noticeId) => noticeId !== "102")

    store.remove("102")

    expect(
      store
        .getChapters()
        .flatMap(({ notices }) => notices)
        .map(({ noticeId }) => noticeId),
    ).toEqual(remainingIds)
  })

  it("받은 목록을 바꿔도 저장된 공고는 그대로다", () => {
    const store = createMockAdminNoticeStore()

    store.getChapters()[0]?.notices.splice(0)

    expect(findNotice(store, "101")).toBeDefined()
  })

  it("없는 공고는 마감, 삭제하지 않는다", () => {
    const store = createMockAdminNoticeStore()

    expect(() => store.close("999")).toThrow()
    expect(() => store.remove("999")).toThrow()
  })
})
