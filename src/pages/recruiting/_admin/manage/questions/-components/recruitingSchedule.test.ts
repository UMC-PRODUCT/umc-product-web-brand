import { describe, expect, it } from "vitest"

import {
  EMPTY_SCHEDULE,
  exceedsTotalDays,
  findMissingFields,
  findScheduleIssues,
  getCalendarRanges,
  getDisabledDateReason,
  getFirstEmptyDateField,
  getNextDateField,
  getScheduleCards,
  type RecruitingPeriod,
  SCHEDULE_MESSAGE,
  type ScheduleValues,
} from "./recruitingSchedule"

const PERIOD: RecruitingPeriod = {
  startDate: "2026-10-03",
  startTime: "09:00",
  endDate: "2026-10-30",
  endTime: "23:59",
}

const LIMITS = { period: PERIOD, today: "2026-10-01" }

const FILLED: ScheduleValues = {
  documentStartDate: "2026-10-14",
  documentStartTime: "09:00",
  documentEndDate: "2026-10-20",
  documentEndTime: "23:59",
  documentResultDate: "2026-10-22",
  documentResultTime: "14:00",
  interviewStartDate: "2026-10-24",
  interviewEndDate: "2026-10-28",
  interviewResultDate: "2026-10-30",
  interviewResultTime: "14:00",
}

describe("findScheduleIssues", () => {
  it("시안 예시 일정은 오류가 없다", () => {
    expect(findScheduleIssues(FILLED, LIMITS)).toEqual({})
  })

  it("빈 일정과 입력 중인 칸은 오류로 보지 않는다", () => {
    expect(findScheduleIssues(EMPTY_SCHEDULE, LIMITS)).toEqual({})
    expect(
      findScheduleIssues(
        { ...EMPTY_SCHEDULE, documentStartDate: "2026-1" },
        LIMITS,
      ),
    ).toEqual({})
  })

  it("직접 입력한 지난 날짜는 날짜 칸 오류다", () => {
    const limits = { period: PERIOD, today: "2026-10-15" }
    const issues = findScheduleIssues(FILLED, limits)
    expect(issues.documentPeriod).toEqual({
      message: SCHEDULE_MESSAGE.pastDate,
      fields: ["documentStartDate"],
    })
    expect(
      findScheduleIssues(FILLED, { period: null, today: "2026-10-15" }),
    ).toMatchObject({
      documentPeriod: { message: SCHEDULE_MESSAGE.pastDate },
    })
    expect(
      findScheduleIssues(FILLED, { period: PERIOD, today: "2026-10-14" }),
    ).toEqual({})
  })

  it("공식 리크루팅 기간 밖 날짜는 날짜 칸 오류다", () => {
    const issues = findScheduleIssues(
      { ...EMPTY_SCHEDULE, documentStartDate: "2026-09-30" },
      LIMITS,
    )
    expect(issues.documentPeriod).toEqual({
      message: SCHEDULE_MESSAGE.outsideDate,
      fields: ["documentStartDate"],
    })
  })

  it("기간 시작일의 시작 시각보다 이른 시간은 시간 칸 오류다", () => {
    const issues = findScheduleIssues(
      {
        ...EMPTY_SCHEDULE,
        documentStartDate: "2026-10-03",
        documentStartTime: "07:00",
      },
      LIMITS,
    )
    expect(issues.documentPeriod).toEqual({
      message: SCHEDULE_MESSAGE.outsideTime,
      fields: ["documentStartTime"],
    })
  })

  it("없는 날짜와 시간은 형식 오류다", () => {
    expect(
      findScheduleIssues(
        { ...FILLED, documentResultDate: "2026-02-30" },
        LIMITS,
      ).documentResult?.message,
    ).toBe(SCHEDULE_MESSAGE.invalidDate)
    expect(
      findScheduleIssues({ ...FILLED, documentResultTime: "25:00" }, LIMITS)
        .documentResult?.message,
    ).toBe(SCHEDULE_MESSAGE.invalidTime)
  })

  it("서류 접수는 시작일과 종료일을 포함해 3~17일이다", () => {
    const tooShort = findScheduleIssues(
      {
        ...FILLED,
        documentStartDate: "2026-10-03",
        documentEndDate: "2026-10-04",
      },
      LIMITS,
    )
    expect(tooShort.documentPeriod?.message).toBe(SCHEDULE_MESSAGE.documentDays)
    expect(tooShort.documentPeriod?.fields).toHaveLength(4)

    const threeDays = findScheduleIssues(
      { ...FILLED, documentStartDate: "2026-10-18" },
      LIMITS,
    )
    expect(threeDays.documentPeriod).toBeUndefined()
  })

  it("서류 결과 발표가 서류 마감보다 이르면 겹친다", () => {
    const issues = findScheduleIssues(
      {
        ...FILLED,
        documentResultDate: "2026-10-20",
        documentResultTime: "12:00",
      },
      LIMITS,
    )
    expect(issues.documentResult?.message).toBe(SCHEDULE_MESSAGE.overlap)
  })

  it("면접은 서류 결과 발표 다음 날부터 시작한다", () => {
    const issues = findScheduleIssues(
      {
        ...FILLED,
        interviewStartDate: "2026-10-22",
        interviewEndDate: "2026-10-24",
      },
      LIMITS,
    )
    expect(issues.interviewPeriod).toEqual({
      message: SCHEDULE_MESSAGE.overlap,
      fields: ["interviewStartDate"],
    })
  })

  it("면접 기간은 2~6일이다", () => {
    const oneDay = findScheduleIssues(
      { ...FILLED, interviewEndDate: "2026-10-24" },
      LIMITS,
    )
    expect(oneDay.interviewPeriod?.message).toBe(SCHEDULE_MESSAGE.interviewDays)

    const sixDays = findScheduleIssues(
      {
        ...FILLED,
        interviewEndDate: "2026-10-29",
        interviewResultDate: "2026-10-30",
      },
      LIMITS,
    )
    expect(sixDays.interviewPeriod).toBeUndefined()
  })

  it("면접 결과 발표는 면접 종료 다음 날부터 6일 안이다", () => {
    const sameDay = findScheduleIssues(
      { ...FILLED, interviewResultDate: "2026-10-28" },
      LIMITS,
    )
    expect(sameDay.interviewResult).toEqual({
      message: SCHEDULE_MESSAGE.interviewResult,
      fields: ["interviewResultDate"],
    })
  })

  it("공식 리크루팅 기간이 없으면 기간 밖 검사를 하지 않는다", () => {
    const issues = findScheduleIssues(
      { ...EMPTY_SCHEDULE, documentStartDate: "2026-01-01" },
      { period: null, today: "2025-12-01" },
    )
    expect(issues).toEqual({})
  })
})

describe("findMissingFields", () => {
  it("다 쓰지 않은 칸을 모두 돌려준다", () => {
    expect(findMissingFields(FILLED)).toEqual([])
    expect(
      findMissingFields({
        ...FILLED,
        documentEndTime: "23:",
        interviewEndDate: "",
      }),
    ).toEqual(["documentEndTime", "interviewEndDate"])
  })
})

describe("exceedsTotalDays", () => {
  it("서류 모집 시작부터 면접 결과 발표까지 25일을 넘으면 true다", () => {
    expect(exceedsTotalDays(FILLED)).toBe(false)
    expect(
      exceedsTotalDays({
        ...FILLED,
        documentStartDate: "2026-10-03",
        interviewResultDate: "2026-10-28",
      }),
    ).toBe(true)
    expect(
      exceedsTotalDays({
        ...FILLED,
        documentStartDate: "2026-10-04",
        interviewResultDate: "2026-10-28",
      }),
    ).toBe(false)
  })
})

describe("getDisabledDateReason", () => {
  it("기간 밖이면 outside, 기간 안의 지난 날짜면 past다", () => {
    expect(getDisabledDateReason("2026-10-02", PERIOD, "2026-10-01")).toBe(
      "outside",
    )
    expect(getDisabledDateReason("2026-10-05", PERIOD, "2026-10-10")).toBe(
      "past",
    )
    expect(getDisabledDateReason("2026-10-10", PERIOD, "2026-10-10")).toBeNull()
  })
})

describe("캘린더로 고를 칸", () => {
  it("처음에는 비어 있는 첫 날짜 칸을 고른다", () => {
    expect(getFirstEmptyDateField(EMPTY_SCHEDULE)).toBe("documentStartDate")
    expect(
      getFirstEmptyDateField({
        ...EMPTY_SCHEDULE,
        documentStartDate: "2026-10-14",
      }),
    ).toBe("documentEndDate")
  })

  it("날짜를 고르면 뒤쪽의 비어 있는 날짜 칸으로 넘어간다", () => {
    const values = {
      ...EMPTY_SCHEDULE,
      documentStartDate: "2026-10-14",
      documentEndDate: "2026-10-20",
    }
    expect(getNextDateField(values, "documentStartDate")).toBe(
      "documentResultDate",
    )
    expect(getNextDateField(FILLED, "interviewStartDate")).toBe(
      "interviewStartDate",
    )
  })
})

describe("getCalendarRanges", () => {
  it("기간은 범위로, 발표일과 한쪽만 고른 기간은 하루로 그린다", () => {
    const ranges = getCalendarRanges({
      ...EMPTY_SCHEDULE,
      documentStartDate: "2026-10-14",
      documentEndDate: "2026-10-20",
      interviewStartDate: "2026-10-24",
    })
    expect(ranges).toEqual([
      { start: new Date(2026, 9, 14), end: new Date(2026, 9, 20) },
      { start: new Date(2026, 9, 24), end: new Date(2026, 9, 24) },
    ])
  })
})

describe("getScheduleCards", () => {
  it("다 채운 일정만 카드로 만든다", () => {
    expect(getScheduleCards(FILLED)).toEqual([
      {
        row: "documentPeriod",
        title: "서류 모집",
        start: "10월 14일 09:00",
        end: "10월 20일 23:59",
      },
      {
        row: "documentResult",
        title: "서류 결과 발표",
        start: "10월 22일 14:00",
      },
      {
        row: "interviewPeriod",
        title: "면접 진행",
        start: "10월 24일",
        end: "10월 28일",
      },
      {
        row: "interviewResult",
        title: "면접 결과 발표",
        start: "10월 30일 14:00",
      },
    ])
    expect(
      getScheduleCards({ ...FILLED, documentResultTime: "" }).map(
        (card) => card.row,
      ),
    ).toEqual(["documentPeriod", "interviewPeriod", "interviewResult"])
  })
})
