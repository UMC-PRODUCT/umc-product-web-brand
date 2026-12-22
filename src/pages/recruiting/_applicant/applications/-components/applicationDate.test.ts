import { describe, expect, it } from "vitest"

import {
  formatInterviewDateTime,
  formatSubmittedAt,
  formatTimestamp,
  getRecruitmentState,
} from "./applicationDate"

describe("applicationDate", () => {
  it("결과 옆 시각을 KST 기준 YY-MM-DD와 HH:mm으로 바꾼다", () => {
    expect(formatTimestamp("2026-07-03T17:48:00Z")).toEqual({
      date: "26-07-04",
      time: "02:48",
    })
    expect(formatTimestamp("")).toEqual({ date: "", time: "" })
  })

  it("제출 시각을 KST 기준 YYYY-MM-DD HH:mm으로 바꾼다", () => {
    expect(formatSubmittedAt("2026-07-03T17:48:00Z")).toBe("2026-07-04 02:48")
    expect(formatSubmittedAt("")).toBe("")
  })

  it("면접 일시를 KST 기준 날짜, 요일, 시작과 끝 시각으로 바꾼다", () => {
    expect(
      formatInterviewDateTime("2027-03-20T05:00:00Z", "2027-03-20T05:30:00Z"),
    ).toEqual({ date: "2027년 03월 20일 토요일", time: "14:00 ~ 14:30" })
  })
})

describe("getRecruitmentState", () => {
  const END = "2026-10-20T23:59:00+09:00"

  it.each([
    ["2026-10-10T12:00:00+09:00", "open", "모집 마감 D-10"],
    // UTC로는 10월 18일이지만 한국 날짜로 센다
    ["2026-10-19T00:30:00+09:00", "open", "모집 마감 D-1"],
    ["2026-10-20T10:00:00+09:00", "open", "모집 마감 D-Day"],
    ["2026-10-21T00:00:00+09:00", "closed", "모집 마감"],
  ])("%s이면 %s, %s", (now, status, label) => {
    expect(getRecruitmentState(END, new Date(now))).toEqual({ status, label })
  })

  it("마감 시각을 읽을 수 없으면 마감으로 본다", () => {
    expect(getRecruitmentState("").status).toBe("closed")
  })
})
