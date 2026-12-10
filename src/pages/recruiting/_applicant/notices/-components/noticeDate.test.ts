import { describe, expect, it } from "vitest"

import {
  formatNoticeCreatedDate,
  formatNoticePeriod,
  formatScheduleDateTime,
} from "./noticeDate"

describe("noticeDate", () => {
  it("작성 일자를 KST 기준 YYYY.MM.DD 형식으로 변환한다", () => {
    expect(formatNoticeCreatedDate("2026-10-10T09:00:00+09:00")).toBe(
      "2026.10.10",
    )
    // UTC 기준 전날 오후여도 KST 날짜로 변환한다
    expect(formatNoticeCreatedDate("2026-10-10T15:30:00Z")).toBe("2026.10.11")
  })

  it("일정 날짜와 시각을 KST 기준 날짜·요일과 HH:mm으로 분리해 변환한다", () => {
    expect(formatScheduleDateTime("2026-10-14T09:00:00+09:00")).toEqual({
      date: "2026. 10. 14 (수)",
      time: "09:00",
    })
    expect(formatScheduleDateTime("2026-10-20T23:59:00+09:00")).toEqual({
      date: "2026. 10. 20 (화)",
      time: "23:59",
    })
    expect(formatScheduleDateTime("2026-10-22T14:00:00+09:00")).toEqual({
      date: "2026. 10. 22 (목)",
      time: "14:00",
    })
    expect(formatScheduleDateTime("2026-10-24T09:00:00+09:00")).toEqual({
      date: "2026. 10. 24 (토)",
      time: "09:00",
    })
  })

  it("자정 시각을 24:00이 아닌 00:00으로 표기하고 UTC를 KST로 변환한다", () => {
    expect(formatScheduleDateTime("2026-10-14T15:00:00Z")).toEqual({
      date: "2026. 10. 15 (목)",
      time: "00:00",
    })
  })

  it("모집 기간을 KST 기준 YYYY-MM-DD HH:mm ~ MM-DD HH:mm 형식으로 변환한다", () => {
    expect(
      formatNoticePeriod(
        "2026-10-14T09:00:00+09:00",
        "2026-10-20T23:59:00+09:00",
      ),
    ).toBe("2026-10-14 09:00 ~ 10-20 23:59")
  })

  it("잘못된 날짜 문자열이면 빈 값을 돌려준다", () => {
    expect(formatNoticeCreatedDate("invalid")).toBe("")
    expect(formatScheduleDateTime("invalid")).toEqual({ date: "", time: "" })
    expect(formatNoticePeriod("invalid", "2026-10-20T23:59:00+09:00")).toBe("")
  })
})
