import { describe, expect, it } from "vitest"

import { getApplicantMenuPath } from "./applicantNavigation"

describe("getApplicantMenuPath", () => {
  it.each([
    "/recruiting/notices/notice-1/apply",
    "/recruiting/notices/notice-1/apply/",
    "/recruiting/notices/notice-1/apply/complete",
  ])("%s에서는 진행 중인 공고를 선택한다", (pathname) => {
    expect(getApplicantMenuPath(pathname)).toBe("/recruiting/notices/open")
  })

  it.each([
    "/recruiting/notices/closed/notice-1",
    "/recruiting/applications/application-1/form",
    "/recruiting/guide",
  ])("%s는 주소를 그대로 쓴다", (pathname) => {
    expect(getApplicantMenuPath(pathname)).toBe(pathname)
  })
})
