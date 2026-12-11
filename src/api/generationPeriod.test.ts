import { describe, expect, it } from "vitest"

import {
  fromIsoToKst,
  toCreateGenerationRequest,
  toGeneration,
  toKstIsoString,
} from "./generationPeriod"

describe("generationPeriod", () => {
  it("한국 자정(00:00)을 전날 15:00Z로 바꾸고 되돌린다", () => {
    const iso = toKstIsoString("2026-03-01", "00:00")

    expect(iso).toBe("2026-02-28T15:00:00Z")
    expect(fromIsoToKst(iso)).toEqual({ date: "2026-03-01", time: "00:00" })
  })

  it("23:59와 오전 09:00을 정확히 변환한다", () => {
    expect(toKstIsoString("2026-03-01", "09:00")).toBe("2026-03-01T00:00:00Z")
    expect(toKstIsoString("2026-08-31", "23:59")).toBe("2026-08-31T14:59:00Z")
    expect(fromIsoToKst("2026-08-31T14:59:00Z")).toEqual({
      date: "2026-08-31",
      time: "23:59",
    })
  })

  it("월말과 연말을 넘어가는 경계에서도 날짜와 시간이 어긋나지 않는다", () => {
    // 연초 자정 → 전년도 12월 31일 15:00Z
    expect(toKstIsoString("2026-01-01", "00:00")).toBe("2025-12-31T15:00:00Z")
    expect(fromIsoToKst("2025-12-31T15:00:00Z")).toEqual({
      date: "2026-01-01",
      time: "00:00",
    })

    // UTC 기준 연말 밤 → 한국 다음 해 1월 1일 새벽
    expect(fromIsoToKst("2026-12-31T23:59:00Z")).toEqual({
      date: "2027-01-01",
      time: "08:59",
    })

    // 윤년 2월 29일 → 3월 1일 경계
    expect(toKstIsoString("2028-03-01", "08:30")).toBe("2028-02-29T23:30:00Z")
    expect(fromIsoToKst("2028-02-29T23:30:00Z")).toEqual({
      date: "2028-03-01",
      time: "08:30",
    })
  })

  it.each([
    ["2026-03-01", "00:00"],
    ["2026-03-01", "09:00"],
    ["2026-08-31", "23:59"],
    ["2026-12-31", "23:59"],
    ["2027-01-01", "00:00"],
    ["2028-02-29", "12:34"],
  ])("왕복 변환(%s %s)이 원래 값과 같다", (date, time) => {
    const iso = toKstIsoString(date, time)
    expect(fromIsoToKst(iso)).toEqual({ date, time })
  })

  it("오프셋이 붙은 ISO 문자열도 한국 시간으로 변환한다", () => {
    expect(fromIsoToKst("2026-03-01T09:00:00+09:00")).toEqual({
      date: "2026-03-01",
      time: "09:00",
    })
  })

  it("화면 입력을 생성 요청 본문으로 바꾼다", () => {
    expect(
      toCreateGenerationRequest({
        generation: "12",
        startDate: "2026-09-01",
        startTime: "00:00",
        endDate: "2027-02-28",
        endTime: "23:59",
      }),
    ).toEqual({
      generation: 12,
      startAt: "2026-08-31T15:00:00Z",
      endAt: "2027-02-28T14:59:00Z",
    })
  })

  it("서버 기수 응답을 화면 Generation 객체로 바꾼다", () => {
    expect(
      toGeneration({
        gisuId: "12",
        generation: "12",
        startAt: "2026-08-31T15:00:00Z",
        endAt: "2027-02-28T14:59:00Z",
        active: true,
      }),
    ).toEqual({
      id: "12",
      generation: "12",
      startDate: "2026-09-01",
      startTime: "00:00",
      endDate: "2027-02-28",
      endTime: "23:59",
    })
  })
})
