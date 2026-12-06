import { describe, expect, it } from "vitest"

import {
  formatDateInput,
  formatGenerationInput,
  formatTimeInput,
  GENERATION_ERROR,
  type GenerationFormValues,
  getActivityYear,
  isSameForm,
  isValidDate,
  isValidTime,
  validateGenerationForm,
} from "./generationForm"

const VALID: GenerationFormValues = {
  generation: "11",
  startDate: "2026-03-01",
  startTime: "00:00",
  endDate: "2026-08-31",
  endTime: "23:59",
}

describe("자동 형식", () => {
  it("날짜는 숫자만 남기고 하이픈을 넣는다", () => {
    expect(formatDateInput("2026")).toBe("2026")
    expect(formatDateInput("20260")).toBe("2026-0")
    expect(formatDateInput("202603")).toBe("2026-03")
    expect(formatDateInput("20260301")).toBe("2026-03-01")
    expect(formatDateInput("2026-03-01a9")).toBe("2026-03-01")
  })

  it("시간은 숫자만 남기고 콜론을 넣는다", () => {
    expect(formatTimeInput("09")).toBe("09")
    expect(formatTimeInput("093")).toBe("09:3")
    expect(formatTimeInput("09:300")).toBe("09:30")
  })

  it("기수는 숫자만 남긴다", () => {
    expect(formatGenerationInput("12기")).toBe("12")
  })
})

describe("날짜와 시간 검사", () => {
  it("달력에 없는 날짜는 틀렸다", () => {
    expect(isValidDate("2026-02-28")).toBe(true)
    expect(isValidDate("2026-02-30")).toBe(false)
    expect(isValidDate("2026-13-01")).toBe(false)
    expect(isValidDate("2026-03")).toBe(false)
  })

  it("24시 이후나 60분 이상은 틀렸다", () => {
    expect(isValidTime("23:59")).toBe(true)
    expect(isValidTime("24:00")).toBe(false)
    expect(isValidTime("09:60")).toBe(false)
    expect(isValidTime("9:00")).toBe(false)
  })

  it("활동 년도는 시작일의 연도다", () => {
    expect(getActivityYear("2027-03-01")).toBe("2027")
    expect(getActivityYear("2027-0")).toBe("")
  })
})

describe("validateGenerationForm", () => {
  it("올바른 값이면 오류가 없다", () => {
    expect(validateGenerationForm(VALID)).toEqual({})
  })

  it("빈칸과 형식 오류를 칸마다 알려 준다", () => {
    expect(
      validateGenerationForm({
        generation: "",
        startDate: "2026-02-30",
        startTime: "",
        endDate: "2026-08-31",
        endTime: "25:00",
      }),
    ).toEqual({
      generation: GENERATION_ERROR.generation,
      startDate: GENERATION_ERROR.date,
      startTime: GENERATION_ERROR.time,
      endTime: GENERATION_ERROR.time,
    })
  })

  it("종료가 시작과 같거나 앞이면 기간 오류다", () => {
    expect(validateGenerationForm({ ...VALID, endDate: "2026-02-28" })).toEqual(
      { period: GENERATION_ERROR.period },
    )
    expect(
      validateGenerationForm({
        ...VALID,
        endDate: "2026-03-01",
        endTime: "00:00",
      }),
    ).toEqual({ period: GENERATION_ERROR.period })
  })
})

it("isSameForm은 모든 칸이 같을 때만 참이다", () => {
  expect(isSameForm(VALID, { ...VALID })).toBe(true)
  expect(isSameForm(VALID, { ...VALID, endTime: "23:58" })).toBe(false)
})
