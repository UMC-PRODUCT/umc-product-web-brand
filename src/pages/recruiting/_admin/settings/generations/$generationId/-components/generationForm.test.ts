import { describe, expect, it } from "vitest"

import {
  clearFieldError,
  DATE_MASK,
  formatDateInput,
  formatGenerationInput,
  formatMaskedInput,
  formatTimeInput,
  GENERATION_ERROR,
  type GenerationFormValues,
  getActivityYear,
  isSameForm,
  isValidDate,
  isValidTime,
  TIME_MASK,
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

describe("중간 고치기", () => {
  // 커서 자리를 |로 적은 값을 친 뒤의 입력값으로 바꿔 formatMaskedInput에 넘긴다
  const edit = (withCaret: string, mask = DATE_MASK) => {
    const caret = withCaret.indexOf("|")
    const result = formatMaskedInput(withCaret.replace("|", ""), caret, mask)
    return `${result.value.slice(0, result.caret)}|${result.value.slice(result.caret)}`
  }

  it("다 찬 날짜의 중간에서 치면 그 자리 숫자를 덮어쓴다", () => {
    // 2026-|03-01에서 1, 1을 친다
    expect(edit("2026-1|03-01")).toBe("2026-1|3-01")
    expect(edit("2026-11|3-01")).toBe("2026-11-|01")
    // 연도 끝(구분자 앞)에서 치면 월 첫 자리를 덮어쓴다
    expect(edit("20271|-03-01")).toBe("2027-1|3-01")
  })

  it("중간 숫자를 지우면 뒤 숫자가 당겨지고, 커서는 지운 자리에 남는다", () => {
    // 2026-03|-01에서 백스페이스 두 번: 일이 당겨지고 커서는 월 자리에 남는다
    expect(edit("2026-0|-01")).toBe("2026-0|0-1")
    expect(edit("2026-|0-01")).toBe("2026|-00-1")
    // 이어서 0, 5를 치면 월만 05로 바뀐다
    expect(edit("20260|-00-1")).toBe("2026-0|0-01")
    expect(edit("2026-05|0-01")).toBe("2026-05-|01")
  })

  it("시간도 같은 방식으로 고친다", () => {
    expect(edit("1|09:30", TIME_MASK)).toBe("1|9:30")
    expect(edit("09:4|30", TIME_MASK)).toBe("09:4|0")
  })

  it("구분자를 백스페이스로 지우면 커서가 구분자 앞으로 간다", () => {
    // 09:|30에서 콜론을 지우면 입력값은 0930, 커서는 2
    expect(formatMaskedInput("0930", 2, TIME_MASK, { deleting: true })).toEqual(
      { value: "09:30", caret: 2 },
    )
    // 2026-|03-01에서 하이픈을 지운 경우
    expect(
      formatMaskedInput("202603-01", 4, DATE_MASK, { deleting: true }),
    ).toEqual({ value: "2026-03-01", caret: 4 })
  })

  it("다 찬 칸 끝에서 치면 값이 그대로다", () => {
    expect(edit("2026-03-019|")).toBe("2026-03-01|")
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

  it("빈칸은 필수 오류, 채운 칸은 형식 오류로 칸마다 알려 준다", () => {
    expect(
      validateGenerationForm({
        generation: "",
        startDate: "2026-02-30",
        startTime: "",
        endDate: "2026-08-31",
        endTime: "25:00",
      }),
    ).toEqual({
      generation: GENERATION_ERROR.required,
      startDate: GENERATION_ERROR.date,
      startTime: GENERATION_ERROR.required,
      endTime: GENERATION_ERROR.time,
    })
    expect(validateGenerationForm({ ...VALID, generation: "0" })).toEqual({
      generation: GENERATION_ERROR.generation,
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

it("고치기 시작한 칸의 오류만 지우고, 활동 기간 칸이면 기간 오류도 지운다", () => {
  const errors = {
    generation: GENERATION_ERROR.required,
    startDate: GENERATION_ERROR.date,
    period: GENERATION_ERROR.period,
  }
  expect(clearFieldError(errors, "generation")).toEqual({
    startDate: GENERATION_ERROR.date,
    period: GENERATION_ERROR.period,
  })
  expect(clearFieldError(errors, "endTime")).toEqual({
    generation: GENERATION_ERROR.required,
    startDate: GENERATION_ERROR.date,
  })
})

it("isSameForm은 모든 칸이 같을 때만 참이다", () => {
  expect(isSameForm(VALID, { ...VALID })).toBe(true)
  expect(isSameForm(VALID, { ...VALID, endTime: "23:58" })).toBe(false)
})
