import { describe, expect, it } from "vitest"

import { getNotice, getPublicNotices, NoticeNotFoundError } from "./notice.api"

describe("getPublicNotices (mock)", () => {
  it("6개씩 나눠 주고 마지막 페이지에는 남은 공고만 담는다", async () => {
    const first = await getPublicNotices("open", 1)
    const last = await getPublicNotices("open", first.totalPages)

    expect(first.notices).toHaveLength(6)
    expect(last.notices.length).toBeLessThanOrEqual(6)
    expect(last.notices[0]?.noticeId).not.toBe(first.notices[0]?.noticeId)
  })

  it("범위를 넘는 페이지는 마지막 페이지로 맞춘다", async () => {
    const { page, totalPages } = await getPublicNotices("closed", 999)
    expect(page).toBe(totalPages)
  })
})

describe("getNotice (mock)", () => {
  it("없는 공고면 NoticeNotFoundError를 던진다", async () => {
    await expect(getNotice("unknown")).rejects.toBeInstanceOf(
      NoticeNotFoundError,
    )
  })
})
